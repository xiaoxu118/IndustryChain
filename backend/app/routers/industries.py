"""行业节点 & 上下游图谱路由（用户端 + 管理端）。"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app import schemas
from app.database import get_session
from app.services import industry_service as svc

router = APIRouter(prefix="/api/industries", tags=["industries"])


@router.get("/tree", response_model=list[schemas.IndustryNodeTree])
async def get_tree(session: AsyncSession = Depends(get_session)):
    """左侧行业选择区：完整行业树。"""
    return await svc.build_tree(session)


@router.get("/graph", response_model=schemas.GraphResponse)
async def get_graph(level: int = 3, session: AsyncSession = Depends(get_session)):
    """中间图谱展示区：某层级节点 + 上下游边。"""
    return await svc.get_graph(session, level)


@router.get("/nodes", response_model=list[schemas.IndustryNodeOut])
async def list_nodes(
    level: int | None = None, session: AsyncSession = Depends(get_session)
):
    """管理端：节点列表，可按层级过滤。"""
    return await svc.list_nodes(session, level)


@router.get("/nodes/{node_id}", response_model=schemas.IndustryNodeDetail)
async def get_node_detail(
    node_id: int, session: AsyncSession = Depends(get_session)
):
    """节点详情：基本信息 + 上下游边列表（用于编辑页）。"""
    detail = await svc.get_node_detail(session, node_id)
    if detail is None:
        raise HTTPException(status_code=404, detail="节点不存在")
    return detail


@router.post("", response_model=schemas.IndustryNodeOut, status_code=201)
async def create_node(
    payload: schemas.IndustryNodeCreate, session: AsyncSession = Depends(get_session)
):
    try:
        return await svc.create_node(session, payload)
    except svc.ValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.patch("/{node_id}", response_model=schemas.IndustryNodeOut)
async def update_node(
    node_id: int,
    payload: schemas.IndustryNodeUpdate,
    session: AsyncSession = Depends(get_session),
):
    node = await svc.update_node(session, node_id, payload)
    if node is None:
        raise HTTPException(status_code=404, detail="节点不存在")
    return node


@router.delete("/{node_id}", status_code=204)
async def delete_node(node_id: int, session: AsyncSession = Depends(get_session)):
    if not await svc.delete_node(session, node_id):
        raise HTTPException(status_code=404, detail="节点不存在")


@router.patch("/{node_id}/with-edges")
async def update_node_with_edges(
    node_id: int,
    payload: schemas.NodeWithEdgesUpdate,
    session: AsyncSession = Depends(get_session),
):
    """
    编辑节点：同时更新基本信息 + 上下游关系。

    - `node_data`: 基本信息（名称/描述/标签/排序）
    - `upstream_node_ids`: 上游节点 ID 列表（这些节点 → 本节点）
    - `downstream_node_ids`: 下游节点 ID 列表（本节点 → 这些节点）

    不符合校验的边会被自动跳过，警告信息在返回值中列出。
    """
    node, warnings = await svc.update_node_with_edges(session, node_id, payload)
    if node is None:
        raise HTTPException(status_code=404, detail="节点不存在")
    return {
        "node": schemas.IndustryNodeOut.model_validate(node),
        "warnings": warnings,
    }


# ---------- 上下游边 ----------
@router.post("/edges", status_code=201)
async def create_edge(
    payload: schemas.RelationEdgeCreate, session: AsyncSession = Depends(get_session)
):
    try:
        edge, has_cycle = await svc.create_edge(session, payload)
    except svc.ValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {
        "edge": schemas.RelationEdgeOut.model_validate(edge),
        "warning": "该连接形成了环路，请确认上下游关系是否正确" if has_cycle else None,
    }


@router.delete("/edges/{edge_id}", status_code=204)
async def delete_edge(edge_id: int, session: AsyncSession = Depends(get_session)):
    if not await svc.delete_edge(session, edge_id):
        raise HTTPException(status_code=404, detail="边不存在")
