"""Pydantic 请求/响应模型。"""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


# ---------- 行业节点 ----------
class IndustryNodeBase(BaseModel):
    parent_id: Optional[int] = None
    level: int = Field(ge=1, le=3)
    name: str = Field(max_length=128)
    description: Optional[str] = None
    tags: Optional[str] = Field(default=None, max_length=256)  # 逗号分隔标签
    sort_order: int = 0


class IndustryNodeCreate(IndustryNodeBase):
    pass


class IndustryNodeUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=128)
    description: Optional[str] = None
    tags: Optional[str] = Field(default=None, max_length=256)
    sort_order: Optional[int] = None


class NodeWithEdgesUpdate(BaseModel):
    """编辑节点时同时更新基本信息 + 上下游关系。"""

    node_data: IndustryNodeUpdate
    upstream_node_ids: list[int]  # 上游节点 ID 列表（作为下游，哪些节点指向本节点）
    downstream_node_ids: list[int]  # 下游节点 ID 列表（作为上游，本节点指向哪些节点）


class IndustryNodeOut(IndustryNodeBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class IndustryNodeTree(IndustryNodeOut):
    """带 children 的树形节点（左侧行业选择区）。"""

    children: list["IndustryNodeTree"] = []


# ---------- 上下游边 ----------
class RelationEdgeCreate(BaseModel):
    source_id: int
    target_id: int


class RelationEdgeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    source_id: int
    target_id: int
    level: int


class GraphResponse(BaseModel):
    """中间图谱展示区：某层级的节点 + 边。"""

    nodes: list[IndustryNodeOut]
    edges: list[RelationEdgeOut]


class IndustryNodeDetail(IndustryNodeOut):
    """节点详情：基础信息 + 上下游边列表。"""

    outgoing_edges: list[RelationEdgeOut]  # 作为上游的边（本节点→下游节点）
    incoming_edges: list[RelationEdgeOut]  # 作为下游的边（上游节点→本节点）


# ---------- 公司 ----------
class CompanyBase(BaseModel):
    stock_code: str = Field(max_length=16)
    stock_name: str = Field(max_length=64)


class CompanyCreate(CompanyBase):
    pass


class QuoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    market_cap: Optional[Decimal] = None
    pe_ttm: Optional[Decimal] = None
    pb: Optional[Decimal] = None
    trade_date: Optional[date] = None


class CompanyOut(CompanyBase):
    model_config = ConfigDict(from_attributes=True)

    id: int


class CompanyUpdate(BaseModel):
    stock_code: Optional[str] = Field(default=None, max_length=16)
    stock_name: Optional[str] = Field(default=None, max_length=64)


class MappingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company_id: int
    node_id: int
    business_ratio: Optional[float] = None
    data_source: Optional[str] = None
    remark: Optional[str] = None
    company_name: str
    node_name: str


class CompanyInNode(CompanyOut):
    """右侧公司列表项：公司 + 业务字段 + 最新行情。"""

    business_ratio: Optional[Decimal] = None
    data_source: Optional[str] = None
    remark: Optional[str] = None
    quote: Optional[QuoteOut] = None


# ---------- 公司↔环节映射 ----------
class CompanyNodeMapCreate(BaseModel):
    company_id: int
    node_id: int
    business_ratio: Optional[Decimal] = None
    data_source: Optional[str] = Field(default=None, max_length=256)
    remark: Optional[str] = None


class CompanyNodeMapUpdate(BaseModel):
    business_ratio: Optional[Decimal] = None
    data_source: Optional[str] = Field(default=None, max_length=256)
    remark: Optional[str] = None
