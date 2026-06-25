-- 产业链图谱 - PostgreSQL 数据库 Schema
-- 注意：生产环境请考虑表空间、分区、权限等运维事项。

-- 启用 UUID 扩展（若需要）
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. industry_node - 行业节点（三级分类树，自引用）
-- ============================================================================
CREATE TABLE IF NOT EXISTS industry_node (
    id          SERIAL       PRIMARY KEY,
    parent_id   INTEGER      REFERENCES industry_node(id) ON DELETE SET NULL,
    level       SMALLINT     NOT NULL CHECK (level IN (1, 2, 3)),
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    is_deleted  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE  industry_node IS '行业节点（一/二/三级分类统一一张表）';
COMMENT ON COLUMN industry_node.parent_id IS '父节点 ID，一级节点为 NULL';
COMMENT ON COLUMN industry_node.level IS '层级：1=一级，2=二级，3=三级';
COMMENT ON COLUMN industry_node.sort_order IS '同级内的显示顺序，越小越靠前';

-- 索引：按父节点 + 排序查子节点（左侧树用）
CREATE INDEX IF NOT EXISTS idx_industry_node_parent_sort
    ON industry_node (parent_id, sort_order) WHERE is_deleted = FALSE;

-- 索引：按层级查所有节点（图谱用）
CREATE INDEX IF NOT EXISTS idx_industry_node_level
    ON industry_node (level) WHERE is_deleted = FALSE;

-- 触发器：自动更新 updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_industry_node_updated ON industry_node;
CREATE TRIGGER trg_industry_node_updated
    BEFORE UPDATE ON industry_node
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- ============================================================================
-- 2. relation_edge - 上下游有向边（图）
-- ============================================================================
CREATE TABLE IF NOT EXISTS relation_edge (
    id          SERIAL       PRIMARY KEY,
    source_id   INTEGER      NOT NULL REFERENCES industry_node(id) ON DELETE CASCADE,
    target_id   INTEGER      NOT NULL REFERENCES industry_node(id) ON DELETE CASCADE,
    level       SMALLINT     NOT NULL CHECK (level IN (1, 2, 3)),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- 禁止同一对节点重复连边
    CONSTRAINT uq_edge_source_target UNIQUE (source_id, target_id),
    -- 禁止自环
    CONSTRAINT chk_edge_no_self_loop CHECK (source_id <> target_id)
);

COMMENT ON TABLE  relation_edge IS '上下游有向边：source_id → target_id = 上游 → 下游';
COMMENT ON COLUMN relation_edge.level IS '边所属层级，与两端节点 level 一致，用于快速校验';

-- 索引：按起点查出边（下游）
CREATE INDEX IF NOT EXISTS idx_edge_source ON relation_edge (source_id);
-- 索引：按终点查入边（上游）
CREATE INDEX IF NOT EXISTS idx_edge_target ON relation_edge (target_id);
-- 索引：按层级查边（整个图谱用）
CREATE INDEX IF NOT EXISTS idx_edge_level ON relation_edge (level);

DROP TRIGGER IF EXISTS trg_edge_updated ON relation_edge;
CREATE TRIGGER trg_edge_updated
    BEFORE UPDATE ON relation_edge
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- ============================================================================
-- 3. company - 上市公司
-- ============================================================================
CREATE TABLE IF NOT EXISTS company (
    id          SERIAL       PRIMARY KEY,
    stock_code  VARCHAR(20)  NOT NULL,
    stock_name  VARCHAR(100) NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_company_stock_code UNIQUE (stock_code)
);

COMMENT ON TABLE  company IS '上市公司基础信息';
COMMENT ON COLUMN company.stock_code IS '股票代码，带后缀，如 300750.SZ';

-- 索引：按代码模糊搜索
CREATE INDEX IF NOT EXISTS idx_company_code ON company (stock_code);
CREATE INDEX IF NOT EXISTS idx_company_name ON company (stock_name);

DROP TRIGGER IF EXISTS trg_company_updated ON company;
CREATE TRIGGER trg_company_updated
    BEFORE UPDATE ON company
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- ============================================================================
-- 4. company_node_map - 公司 ↔ 环节 多对多映射（带业务字段）
-- ============================================================================
CREATE TABLE IF NOT EXISTS company_node_map (
    id              SERIAL         PRIMARY KEY,
    company_id      INTEGER        NOT NULL REFERENCES company(id) ON DELETE CASCADE,
    node_id         INTEGER        NOT NULL REFERENCES industry_node(id) ON DELETE CASCADE,
    business_ratio  NUMERIC(5,2),
    data_source     VARCHAR(200),
    remark          TEXT,
    is_deleted      BOOLEAN        NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- 同一公司不能重复绑定同一节点
    CONSTRAINT uq_map_company_node UNIQUE (company_id, node_id),
    -- 业务占比 0~100
    CONSTRAINT chk_business_ratio CHECK (
        business_ratio IS NULL
        OR (business_ratio >= 0 AND business_ratio <= 100)
    )
);

COMMENT ON TABLE  company_node_map IS '公司与行业环节的多对多映射，核心关联表';
COMMENT ON COLUMN company_node_map.business_ratio IS '该业务的营收占比 %，NULL 表示未知';
COMMENT ON COLUMN company_node_map.data_source IS '数据来源，如某券商研报、年报、公开信息';

-- 索引：点击节点 → 查该节点所有公司（右侧列表用）
CREATE INDEX IF NOT EXISTS idx_map_node_id
    ON company_node_map (node_id) WHERE is_deleted = FALSE;

-- 索引：查某家公司绑定了哪些环节
CREATE INDEX IF NOT EXISTS idx_map_company_id
    ON company_node_map (company_id) WHERE is_deleted = FALSE;

DROP TRIGGER IF EXISTS trg_map_updated ON company_node_map;
CREATE TRIGGER trg_map_updated
    BEFORE UPDATE ON company_node_map
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- ============================================================================
-- 5. company_quote - 行情快照（按交易日）
-- ============================================================================
CREATE TABLE IF NOT EXISTS company_quote (
    id          SERIAL         PRIMARY KEY,
    company_id  INTEGER        NOT NULL REFERENCES company(id) ON DELETE CASCADE,
    market_cap  NUMERIC(18,2),
    pe_ttm      NUMERIC(10,2),
    pb          NUMERIC(10,2),
    trade_date  DATE           NOT NULL,
    synced_at   TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- 一家公司一天只存一份快照
    CONSTRAINT uq_quote_company_date UNIQUE (company_id, trade_date)
);

COMMENT ON TABLE  company_quote IS '公司行情数据快照，由同步任务写入；不进核心模型';
COMMENT ON COLUMN company_quote.market_cap IS '总市值（亿元）';
COMMENT ON COLUMN company_quote.pe_ttm IS '市盈率 TTM';
COMMENT ON COLUMN company_quote.pb IS '市净率';

-- 索引：按公司查最新行情
CREATE INDEX IF NOT EXISTS idx_quote_company_trade_date
    ON company_quote (company_id, trade_date DESC);


-- ============================================================================
-- 视图：方便查询某节点下所有公司 + 最新行情
-- ============================================================================
CREATE OR REPLACE VIEW v_company_in_node AS
SELECT
    map.node_id,
    c.id AS company_id,
    c.stock_code,
    c.stock_name,
    map.business_ratio,
    map.data_source,
    q.market_cap,
    q.pe_ttm,
    q.pb,
    q.trade_date AS quote_date
FROM company_node_map map
JOIN company c ON map.company_id = c.id
LEFT JOIN (
    -- 每家公司只取最新一条行情
    SELECT DISTINCT ON (company_id) *
    FROM company_quote
    ORDER BY company_id, trade_date DESC
) q ON c.id = q.company_id
WHERE map.is_deleted = FALSE;

COMMENT ON VIEW v_company_in_node IS '节点 → 公司列表 + 最新行情，供右侧列表直接查询';


-- ============================================================================
-- 示例数据（可选，用于开发调试）
-- ============================================================================
-- 一级节点示例
-- INSERT INTO industry_node (parent_id, level, name, sort_order) VALUES
--   (NULL, 1, '新能源', 1),
--   (NULL, 1, '半导体', 2);
--
-- 二级节点示例
-- INSERT INTO industry_node (parent_id, level, name, sort_order) VALUES
--   (1, 2, '锂电池', 1),
--   (1, 2, '光伏', 2),
--   (2, 2, '设计', 1),
--   (2, 2, '制造', 2),
--   (2, 2, '封测', 3);
--
-- 三级节点示例
-- INSERT INTO industry_node (parent_id, level, name, sort_order) VALUES
--   (3, 3, '正极材料', 1),
--   (3, 3, '负极材料', 2),
--   (3, 3, '电解液', 3),
--   (3, 3, '隔膜', 4);
--
-- 上下游边示例（"封测" 的上游是 "制造"）
-- INSERT INTO relation_edge (source_id, target_id, level) VALUES (7, 8, 2);
--
-- 公司示例
-- INSERT INTO company (stock_code, stock_name) VALUES
--   ('300750.SZ', '宁德时代'),
--   ('002594.SZ', '比亚迪');
--
-- 映射示例
-- INSERT INTO company_node_map (company_id, node_id, business_ratio, data_source)
-- VALUES (1, 9, 70.5, '年报 2024');
