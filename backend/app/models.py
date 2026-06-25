"""产业链图谱 — SQLAlchemy 2.0 异步 ORM 模型骨架。

对应《架构设计.md》第 2 章「数据模型」。三种异构关系：
  - 三级分类 = 树（industry_node 自引用）
  - 上下游关系 = 有向图（relation_edge 边表，同级可连，允许成环）
  - 公司 ↔ 环节 = 多对多（company_node_map 关联表 + 业务字段）

行情/估值数据不进核心模型，单独放 company_quote 快照表。
"""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Date,
    ForeignKey,
    Numeric,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    mapped_column,
    relationship,
)


class Base(DeclarativeBase):
    """所有模型的声明式基类。"""


class TimestampMixin:
    """统一的创建/更新时间戳。"""

    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )


class IndustryNode(TimestampMixin, Base):
    """行业节点（树）。一/二/三级行业统一用本表，靠 parent_id + level 表达层级。"""

    __tablename__ = "industry_node"
    __table_args__ = (
        CheckConstraint("level IN (1, 2, 3)", name="ck_industry_node_level"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    parent_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("industry_node.id"), index=True
    )
    level: Mapped[int] = mapped_column(SmallInteger, index=True)
    name: Mapped[str] = mapped_column(String(128))
    description: Mapped[Optional[str]] = mapped_column(Text)
    tags: Mapped[Optional[str]] = mapped_column(String(256))  # 标签，逗号分隔如 "新能源,动力,电池"
    sort_order: Mapped[int] = mapped_column(default=0)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False)

    # 树：自引用
    parent: Mapped[Optional["IndustryNode"]] = relationship(
        remote_side="IndustryNode.id", back_populates="children"
    )
    children: Mapped[list["IndustryNode"]] = relationship(back_populates="parent")

    # 图：作为上游/下游参与的边
    outgoing_edges: Mapped[list["RelationEdge"]] = relationship(
        back_populates="source", foreign_keys="RelationEdge.source_id"
    )
    incoming_edges: Mapped[list["RelationEdge"]] = relationship(
        back_populates="target", foreign_keys="RelationEdge.target_id"
    )

    # 多对多：公司映射
    company_maps: Mapped[list["CompanyNodeMap"]] = relationship(
        back_populates="node"
    )


class RelationEdge(TimestampMixin, Base):
    """上下游有向边（图）。source=上游、target=下游。

    约束：同级才可连边（source.level == target.level，应用层校验），
    禁止自环（CHECK），禁止重复连边（唯一约束）。允许成环，DB 不强制 DAG。
    """

    __tablename__ = "relation_edge"
    __table_args__ = (
        UniqueConstraint("source_id", "target_id", name="uq_relation_edge_pair"),
        CheckConstraint("source_id <> target_id", name="ck_relation_edge_no_self_loop"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    source_id: Mapped[int] = mapped_column(
        ForeignKey("industry_node.id"), index=True
    )
    target_id: Mapped[int] = mapped_column(
        ForeignKey("industry_node.id"), index=True
    )
    level: Mapped[int] = mapped_column(SmallInteger)

    source: Mapped["IndustryNode"] = relationship(
        back_populates="outgoing_edges", foreign_keys=[source_id]
    )
    target: Mapped["IndustryNode"] = relationship(
        back_populates="incoming_edges", foreign_keys=[target_id]
    )


class Company(TimestampMixin, Base):
    """上市公司。行情数据（市值/PE）不放这里，见 CompanyQuote。"""

    __tablename__ = "company"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    stock_code: Mapped[str] = mapped_column(String(16), unique=True)  # 如 300750.SZ
    stock_name: Mapped[str] = mapped_column(String(64))

    node_maps: Mapped[list["CompanyNodeMap"]] = relationship(
        back_populates="company"
    )
    quotes: Mapped[list["CompanyQuote"]] = relationship(back_populates="company")


class CompanyNodeMap(TimestampMixin, Base):
    """公司 ↔ 环节关联（多对多）。关联本身携带业务字段，是后期 AI 更新建议的落地载体。"""

    __tablename__ = "company_node_map"
    __table_args__ = (
        UniqueConstraint("company_id", "node_id", name="uq_company_node"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    company_id: Mapped[int] = mapped_column(
        ForeignKey("company.id"), index=True
    )
    node_id: Mapped[int] = mapped_column(
        ForeignKey("industry_node.id"), index=True
    )
    business_ratio: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))
    data_source: Mapped[Optional[str]] = mapped_column(String(256))
    remark: Mapped[Optional[str]] = mapped_column(Text)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False)

    company: Mapped["Company"] = relationship(back_populates="node_maps")
    node: Mapped["IndustryNode"] = relationship(back_populates="company_maps")


class CompanyQuote(TimestampMixin, Base):
    """行情快照（预留）。由独立同步任务写入，字段后续细化。

    节点聚合估值在查询时按 node → companies → 最新 quote 聚合得出。
    """

    __tablename__ = "company_quote"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    company_id: Mapped[int] = mapped_column(
        ForeignKey("company.id"), index=True
    )
    market_cap: Mapped[Optional[Decimal]] = mapped_column(Numeric)
    pe_ttm: Mapped[Optional[Decimal]] = mapped_column(Numeric)
    pb: Mapped[Optional[Decimal]] = mapped_column(Numeric)
    trade_date: Mapped[Optional[date]] = mapped_column(Date, index=True)
    synced_at: Mapped[Optional[datetime]] = mapped_column()

    company: Mapped["Company"] = relationship(back_populates="quotes")
