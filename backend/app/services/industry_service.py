"""行业节点 & 上下游边的业务逻辑。

关键约束（在 service 层而非 DB 强制）：
  - 同级才可连边：source.level == target.level。
  - 不可重复连边、不可自环（DB 也有约束兜底）。
  - 允许成环，但保存前检测并通过返回值告知调用方（路由层据此给前端提示）。
"""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models, schemas


class ValidationError(Exception):
    """业务校验失败，路由层转 400。"""


# ---------- 节点 ----------
async def list_nodes(
    session: AsyncSession, level: int | None = None
) -> list[models.IndustryNode]:
    stmt = select(models.IndustryNode).where(models.IndustryNode.is_deleted.is_(False))
    if level is not None:
        stmt = stmt.where(models.IndustryNode.level == level)
    stmt = stmt.order_by(models.IndustryNode.level, models.IndustryNode.sort_order)
    rows = await session.execute(stmt)
    return list(rows.scalars().all())


async def get_node(session: AsyncSession, node_id: int) -> models.IndustryNode | None:
    node = await session.get(models.IndustryNode, node_id)
    if node is None or node.is_deleted:
        return None
    return node


async def build_tree(session: AsyncSession) -> list[schemas.IndustryNodeTree]:
    """组装左侧行业选择区的树。"""
    nodes = await list_nodes(session)
    # 手动构造避免 SQLAlchemy 异步懒加载问题
    by_id: dict[int, schemas.IndustryNodeTree] = {
        n.id: schemas.IndustryNodeTree(
            id=n.id,
            level=n.level,
            name=n.name,
            description=n.description,
            tags=n.tags,
            parent_id=n.parent_id,
            sort_order=n.sort_order,
            created_at=n.created_at,
            updated_at=n.updated_at,
            children=[],
        )
        for n in nodes
    }
    roots: list[schemas.IndustryNodeTree] = []
    for n in nodes:
        item = by_id[n.id]
        if n.parent_id and n.parent_id in by_id:
            by_id[n.parent_id].children.append(item)
        else:
            roots.append(item)
    return roots


async def create_node(
    session: AsyncSession, payload: schemas.IndustryNodeCreate
) -> models.IndustryNode:
    if payload.parent_id is not None:
        parent = await get_node(session, payload.parent_id)
        if parent is None:
            raise ValidationError("父节点不存在")
        if parent.level != payload.level - 1:
            raise ValidationError("子节点层级必须比父节点深一级")
    elif payload.level != 1:
        raise ValidationError("一级节点不能有父节点之外的层级")

    node = models.IndustryNode(**payload.model_dump())
    session.add(node)
    await session.commit()
    await session.refresh(node)
    return node


async def update_node(
    session: AsyncSession, node_id: int, payload: schemas.IndustryNodeUpdate
) -> models.IndustryNode | None:
    node = await get_node(session, node_id)
    if node is None:
        return None
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(node, field, value)
    await session.commit()
    await session.refresh(node)
    return node


async def delete_node(session: AsyncSession, node_id: int) -> bool:
    node = await get_node(session, node_id)
    if node is None:
        return False
    node.is_deleted = True
    await session.commit()
    return True


async def get_node_detail(session: AsyncSession, node_id: int) -> schemas.IndustryNodeDetail | None:
    """取节点详情（带上下游边列表）。"""
    node = await get_node(session, node_id)
    if node is None:
        return None

    # 加载边（异步需要显式查询）
    outgoing = await session.execute(
        select(models.RelationEdge).where(models.RelationEdge.source_id == node_id)
    )
    incoming = await session.execute(
        select(models.RelationEdge).where(models.RelationEdge.target_id == node_id)
    )

    return schemas.IndustryNodeDetail(
        id=node.id,
        parent_id=node.parent_id,
        level=node.level,
        name=node.name,
        description=node.description,
        tags=node.tags,
        sort_order=node.sort_order,
        created_at=node.created_at,
        updated_at=node.updated_at,
        outgoing_edges=[schemas.RelationEdgeOut.model_validate(e) for e in outgoing.scalars().all()],
        incoming_edges=[schemas.RelationEdgeOut.model_validate(e) for e in incoming.scalars().all()],
    )


async def update_node_with_edges(
    session: AsyncSession,
    node_id: int,
    payload: schemas.NodeWithEdgesUpdate,
) -> tuple[models.IndustryNode | None, list[str]]:
    """
    更新节点：基本信息 + 上下游边。
    返回 (更新后的节点, 警告信息列表)。
    警告包括：环路检测、节点不存在等非致命问题。
    """
    node = await get_node(session, node_id)
    if node is None:
        return None, []

    warnings: list[str] = []

    # 1. 更新基本信息
    if payload.node_data:
        for field, value in payload.node_data.model_dump(exclude_unset=True).items():
            setattr(node, field, value)

    # 2. 删除旧的上下游边
    old_edges = await session.execute(
        select(models.RelationEdge).where(
            (models.RelationEdge.source_id == node_id)
            | (models.RelationEdge.target_id == node_id)
        )
    )
    for e in old_edges.scalars().all():
        await session.delete(e)

    # 3. 创建新的上游边（upstream → node）
    for upstream_id in payload.upstream_node_ids:
        if upstream_id == node_id:
            warnings.append(f"节点 {upstream_id} 不能连接到自身，已跳过")
            continue
        upstream = await get_node(session, upstream_id)
        if upstream is None:
            warnings.append(f"上游节点 {upstream_id} 不存在，已跳过")
            continue
        if upstream.level != node.level:
            warnings.append(f"节点 {upstream_id}（{upstream.level}级）与本节点（{node.level}级）不同级，已跳过")
            continue

        if await _would_create_cycle(session, upstream_id, node_id):
            warnings.append(f"连接 {upstream.name} → {node.name} 形成了环路，请确认")

        edge = models.RelationEdge(
            source_id=upstream_id,
            target_id=node_id,
            level=node.level,
        )
        session.add(edge)

    # 4. 创建新的下游边（node → downstream）
    for downstream_id in payload.downstream_node_ids:
        if downstream_id == node_id:
            warnings.append(f"节点 {downstream_id} 不能连接到自身，已跳过")
            continue
        downstream = await get_node(session, downstream_id)
        if downstream is None:
            warnings.append(f"下游节点 {downstream_id} 不存在，已跳过")
            continue
        if downstream.level != node.level:
            warnings.append(f"节点 {downstream_id}（{downstream.level}级）与本节点（{node.level}级）不同级，已跳过")
            continue

        if await _would_create_cycle(session, node_id, downstream_id):
            warnings.append(f"连接 {node.name} → {downstream.name} 形成了环路，请确认")

        edge = models.RelationEdge(
            source_id=node_id,
            target_id=downstream_id,
            level=node.level,
        )
        session.add(edge)

    await session.commit()
    await session.refresh(node)
    return node, warnings


# ---------- 边 ----------
async def get_graph(session: AsyncSession, level: int) -> schemas.GraphResponse:
    """取某层级的全部节点与它们之间的边（中间图谱展示区）。"""
    node_rows = await session.execute(
        select(models.IndustryNode).where(
            models.IndustryNode.is_deleted.is_(False),
            models.IndustryNode.level == level,
        )
    )
    nodes = list(node_rows.scalars().all())
    edge_rows = await session.execute(
        select(models.RelationEdge).where(models.RelationEdge.level == level)
    )
    edges = list(edge_rows.scalars().all())
    return schemas.GraphResponse(
        nodes=[schemas.IndustryNodeOut.model_validate(n) for n in nodes],
        edges=[schemas.RelationEdgeOut.model_validate(e) for e in edges],
    )


async def _would_create_cycle(
    session: AsyncSession, source_id: int, target_id: int
) -> bool:
    """新增 source->target 后，能否从 target 回到 source（即成环）。BFS。"""
    edge_rows = await session.execute(select(models.RelationEdge))
    adj: dict[int, list[int]] = {}
    for e in edge_rows.scalars().all():
        adj.setdefault(e.source_id, []).append(e.target_id)
    adj.setdefault(source_id, []).append(target_id)

    seen: set[int] = set()
    stack = [target_id]
    while stack:
        cur = stack.pop()
        if cur == source_id:
            return True
        if cur in seen:
            continue
        seen.add(cur)
        stack.extend(adj.get(cur, []))
    return False


async def create_edge(
    session: AsyncSession, payload: schemas.RelationEdgeCreate
) -> tuple[models.RelationEdge, bool]:
    """返回 (边, 是否成环)。成环只提示不拒绝。"""
    if payload.source_id == payload.target_id:
        raise ValidationError("不能连接到自身")

    source = await get_node(session, payload.source_id)
    target = await get_node(session, payload.target_id)
    if source is None or target is None:
        raise ValidationError("上游或下游节点不存在")
    if source.level != target.level:
        raise ValidationError("只能在同级节点之间建立上下游关系")

    dup = await session.execute(
        select(models.RelationEdge).where(
            models.RelationEdge.source_id == payload.source_id,
            models.RelationEdge.target_id == payload.target_id,
        )
    )
    if dup.scalar_one_or_none() is not None:
        raise ValidationError("该上下游关系已存在")

    has_cycle = await _would_create_cycle(session, payload.source_id, payload.target_id)

    edge = models.RelationEdge(
        source_id=payload.source_id,
        target_id=payload.target_id,
        level=source.level,
    )
    session.add(edge)
    await session.commit()
    await session.refresh(edge)
    return edge, has_cycle


async def delete_edge(session: AsyncSession, edge_id: int) -> bool:
    edge = await session.get(models.RelationEdge, edge_id)
    if edge is None:
        return False
    await session.delete(edge)
    await session.commit()
    return True
