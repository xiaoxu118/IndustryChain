"""公司 & 公司↔环节映射的业务逻辑。"""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models, schemas
from app.services.industry_service import ValidationError


# ---------- 公司 ----------
async def list_companies(session: AsyncSession) -> list[models.Company]:
    rows = await session.execute(
        select(models.Company).order_by(models.Company.stock_code)
    )
    return list(rows.scalars().all())


async def get_company(session: AsyncSession, company_id: int) -> models.Company | None:
    return await session.get(models.Company, company_id)


async def create_company(
    session: AsyncSession, payload: schemas.CompanyCreate
) -> models.Company:
    exists = await session.execute(
        select(models.Company).where(models.Company.stock_code == payload.stock_code)
    )
    if exists.scalar_one_or_none() is not None:
        raise ValidationError("股票代码已存在")
    company = models.Company(**payload.model_dump())
    session.add(company)
    await session.commit()
    await session.refresh(company)
    return company


async def update_company(
    session: AsyncSession, company_id: int, payload: schemas.CompanyCreate
) -> models.Company | None:
    company = await get_company(session, company_id)
    if company is None:
        return None
    for field, value in payload.model_dump().items():
        setattr(company, field, value)
    await session.commit()
    await session.refresh(company)
    return company


async def delete_company(session: AsyncSession, company_id: int) -> bool:
    company = await get_company(session, company_id)
    if company is None:
        return False
    await session.delete(company)
    await session.commit()
    return True


async def list_mappings(session: AsyncSession) -> list:
    rows = await session.execute(
        select(models.CompanyNodeMap, models.Company, models.IndustryNode)
        .join(models.Company, models.CompanyNodeMap.company_id == models.Company.id)
        .join(
            models.IndustryNode, models.CompanyNodeMap.node_id == models.IndustryNode.id
        )
        .where(models.CompanyNodeMap.is_deleted.is_(False))
        .order_by(models.CompanyNodeMap.created_at.desc())
    )
    return rows.all()


async def _latest_quote(
    session: AsyncSession, company_id: int
) -> models.CompanyQuote | None:
    rows = await session.execute(
        select(models.CompanyQuote)
        .where(models.CompanyQuote.company_id == company_id)
        .order_by(models.CompanyQuote.trade_date.desc())
        .limit(1)
    )
    return rows.scalar_one_or_none()


async def list_companies_by_node(
    session: AsyncSession, node_id: int
) -> list[schemas.CompanyInNode]:
    """右侧公司列表：某环节下的全部公司 + 业务字段 + 最新行情。"""
    rows = await session.execute(
        select(models.CompanyNodeMap, models.Company)
        .join(models.Company, models.CompanyNodeMap.company_id == models.Company.id)
        .where(
            models.CompanyNodeMap.node_id == node_id,
            models.CompanyNodeMap.is_deleted.is_(False),
        )
    )
    result: list[schemas.CompanyInNode] = []
    for mapping, company in rows.all():
        quote = await _latest_quote(session, company.id)
        result.append(
            schemas.CompanyInNode(
                id=company.id,
                stock_code=company.stock_code,
                stock_name=company.stock_name,
                business_ratio=mapping.business_ratio,
                data_source=mapping.data_source,
                remark=mapping.remark,
                quote=schemas.QuoteOut.model_validate(quote) if quote else None,
            )
        )
    return result


# ---------- 映射 ----------
async def create_mapping(
    session: AsyncSession, payload: schemas.CompanyNodeMapCreate
) -> models.CompanyNodeMap:
    company = await session.get(models.Company, payload.company_id)
    node = await session.get(models.IndustryNode, payload.node_id)
    if company is None:
        raise ValidationError("公司不存在")
    if node is None or node.is_deleted:
        raise ValidationError("环节节点不存在")

    dup = await session.execute(
        select(models.CompanyNodeMap).where(
            models.CompanyNodeMap.company_id == payload.company_id,
            models.CompanyNodeMap.node_id == payload.node_id,
            models.CompanyNodeMap.is_deleted.is_(False),
        )
    )
    if dup.scalar_one_or_none() is not None:
        raise ValidationError("该公司已绑定此环节")

    mapping = models.CompanyNodeMap(**payload.model_dump())
    session.add(mapping)
    await session.commit()
    await session.refresh(mapping)
    return mapping


async def update_mapping(
    session: AsyncSession, mapping_id: int, payload: schemas.CompanyNodeMapUpdate
) -> models.CompanyNodeMap | None:
    mapping = await session.get(models.CompanyNodeMap, mapping_id)
    if mapping is None or mapping.is_deleted:
        return None
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(mapping, field, value)
    await session.commit()
    await session.refresh(mapping)
    return mapping


async def delete_mapping(session: AsyncSession, mapping_id: int) -> bool:
    mapping = await session.get(models.CompanyNodeMap, mapping_id)
    if mapping is None or mapping.is_deleted:
        return False
    mapping.is_deleted = True
    await session.commit()
    return True
