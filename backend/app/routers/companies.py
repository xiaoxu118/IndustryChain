"""公司 & 公司↔环节映射路由。"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app import schemas
from app.database import get_session
from app.services import company_service as svc
from app.services.industry_service import ValidationError

router = APIRouter(prefix="/api/companies", tags=["companies"])


@router.get("/by-node/{node_id}", response_model=list[schemas.CompanyInNode])
async def companies_by_node(
    node_id: int, session: AsyncSession = Depends(get_session)
):
    """右侧公司列表：某环节下全部公司 + 业务字段 + 最新行情。"""
    return await svc.list_companies_by_node(session, node_id)


@router.get("", response_model=list[schemas.CompanyOut])
async def list_companies(session: AsyncSession = Depends(get_session)):
    """管理端：公司列表。"""
    return await svc.list_companies(session)


@router.patch("/{company_id}", response_model=schemas.CompanyOut)
async def update_company(
    company_id: int,
    payload: schemas.CompanyUpdate,
    session: AsyncSession = Depends(get_session),
):
    company = await svc.update_company(session, company_id, payload)
    if company is None:
        raise HTTPException(status_code=404, detail="公司不存在")
    return company


@router.delete("/{company_id}", status_code=204)
async def delete_company(company_id: int, session: AsyncSession = Depends(get_session)):
    if not await svc.delete_company(session, company_id):
        raise HTTPException(status_code=404, detail="公司不存在")


@router.post("", response_model=schemas.CompanyOut, status_code=201)
async def create_company(
    payload: schemas.CompanyCreate, session: AsyncSession = Depends(get_session)
):
    try:
        return await svc.create_company(session, payload)
    except ValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ---------- 公司↔环节映射 ----------
mapping_router = APIRouter(prefix="/api/mappings", tags=["mappings"])


@mapping_router.post("", status_code=201)
async def create_mapping(
    payload: schemas.CompanyNodeMapCreate,
    session: AsyncSession = Depends(get_session),
):
    try:
        mapping = await svc.create_mapping(session, payload)
    except ValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"id": mapping.id}


@mapping_router.patch("/{mapping_id}", status_code=200)
async def update_mapping(
    mapping_id: int,
    payload: schemas.CompanyNodeMapUpdate,
    session: AsyncSession = Depends(get_session),
):
    mapping = await svc.update_mapping(session, mapping_id, payload)
    if mapping is None:
        raise HTTPException(status_code=404, detail="映射不存在")
    return {"id": mapping.id}


@mapping_router.get("", response_model=list[schemas.MappingOut])
async def list_mappings(session: AsyncSession = Depends(get_session)):
    """管理端：公司↔环节映射列表。"""
    rows = await svc.list_mappings(session)
    return [
        schemas.MappingOut(
            id=mapping.id,
            company_id=mapping.company_id,
            node_id=node.id,
            business_ratio=mapping.business_ratio,
            data_source=mapping.data_source,
            remark=mapping.remark,
            company_name=company.stock_name,
            node_name=node.name,
        )
        for mapping, company, node in rows
    ]


@mapping_router.delete("/{mapping_id}", status_code=204)
async def delete_mapping(
    mapping_id: int, session: AsyncSession = Depends(get_session)
):
    if not await svc.delete_mapping(session, mapping_id):
        raise HTTPException(status_code=404, detail="映射不存在")
