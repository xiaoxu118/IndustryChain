# 产业链图谱

可视化、可交互的产业链图谱产品。通过三级行业分类与图谱展示，帮助投研人员理解产业脉络、
快速定位各环节对应的上市公司及估值。详见 [开发文档](开发文档/)。

## 项目结构

```
industry_chain/
├── 开发文档/                 # 需求文档、架构设计（含数据模型章节）
├── backend/                  # FastAPI + SQLAlchemy 2.0 异步 + PostgreSQL
│   ├── app/
│   │   ├── config.py         # 配置（.env 覆盖）
│   │   ├── database.py       # 异步引擎与会话
│   │   ├── models.py         # ORM 模型（树 / 图 / 多对多）
│   │   ├── schemas.py        # Pydantic 请求/响应模型
│   │   ├── services/         # 业务逻辑（同级连边校验、环路检测、聚合查询）
│   │   ├── routers/          # API 路由
│   │   └── main.py           # 应用入口
│   ├── alembic/              # 数据库迁移
│   ├── requirements.txt
│   └── .env.example
└── frontend/                 # React 18 + Vite + TS + Tailwind
    └── src/
        ├── api/client.ts     # 后端 API 封装与类型
        ├── components/       # IndustryTree / ChainGraph / CompanyList
        └── App.tsx           # 左-中-右三栏布局
```

## 后端启动

```bash
cd backend
python -m venv .venv && source .venv/Scripts/activate   # Windows Git Bash
pip install -r requirements.txt
cp .env.example .env                                     # 按需修改 DATABASE_URL

# 准备数据库（需本地 PostgreSQL 15）
createdb industry_chain
alembic revision --autogenerate -m "init schema"         # 生成首个迁移
alembic upgrade head                                     # 建表

uvicorn app.main:app --reload                            # http://localhost:8000
```

接口文档：http://localhost:8000/docs

## 前端启动

```bash
cd frontend
npm install
npm run dev                                              # http://localhost:5173
```

开发模式下 `/api` 经 Vite proxy 转发到后端 `:8000`。

## 主要接口

| 方法 | 路径 | 说明 |
| ---- | ---- | ---- |
| GET | `/api/industries/tree` | 行业树（左侧选择区） |
| GET | `/api/industries/graph?level=` | 某层级节点 + 上下游边（中间图谱） |
| POST/PATCH/DELETE | `/api/industries` `/api/industries/{id}` | 节点维护（管理端） |
| POST/DELETE | `/api/industries/edges` `/api/industries/edges/{id}` | 上下游关系维护 |
| GET | `/api/companies/by-node/{id}` | 某环节公司列表（右侧） |
| POST | `/api/companies` | 新增公司 |
| POST/PATCH/DELETE | `/api/mappings` ... | 公司↔环节映射维护 |

## 关键设计

- **节点统一一张表 + 自引用层级**表达三级分类树。
- **上下游关系独立边表**，仅同级可连、不可跨级；允许成环，环路在创建时返回 `warning` 提示而非拒绝。
- **公司↔环节多对多**，关联表携带业务占比、数据来源、备注。
- **行情数据**（市值、PE）独立于核心模型，存 `company_quote` 快照表，节点估值在查询时聚合。

> 行情数据同步任务、鉴权、AI 辅助更新为后续阶段，当前未实现。
