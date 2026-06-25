// 后端 API 类型与调用封装。开发时经 Vite proxy 转发到 :8000。

export interface IndustryNode {
  id: number
  parent_id: number | null
  level: number
  name: string
  description: string | null
  tags: string | null  // 逗号分隔标签
  sort_order: number
  created_at: string
  updated_at: string
}

export interface IndustryNodeTree extends IndustryNode {
  children: IndustryNodeTree[]
}

export interface IndustryNodeCreate {
  parent_id: number | null
  level: number
  name: string
  description?: string | null
  sort_order?: number
}

export interface IndustryNodeUpdate {
  name?: string
  description?: string | null
  tags?: string | null
  sort_order?: number
}

export interface RelationEdge {
  id: number
  source_id: number
  target_id: number
  level: number
}

export interface GraphResponse {
  nodes: IndustryNode[]
  edges: RelationEdge[]
}

export interface Quote {
  market_cap: number | null
  pe_ttm: number | null
  pb: number | null
  trade_date: string | null
}

export interface Company {
  id: number
  stock_code: string
  stock_name: string
}

export interface CompanyInNode extends Company {
  business_ratio: number | null
  data_source: string | null
  remark: string | null
  quote: Quote | null
}

export interface Mapping {
  id: number
  company_id: number
  node_id: number
  business_ratio: number | null
  data_source: string | null
  remark: string | null
  company_name: string
  node_name: string
}

export interface MappingCreate {
  company_id: number
  node_id: number
  business_ratio?: number | null
  data_source?: string | null
  remark?: string | null
}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`请求失败: ${res.status}`)
  return res.json() as Promise<T>
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`请求失败: ${res.status}`)
  return res.json() as Promise<T>
}

async function patch<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`请求失败: ${res.status}`)
  return res.json() as Promise<T>
}

async function del(url: string): Promise<void> {
  const res = await fetch(url, { method: 'DELETE' })
  if (!res.ok) throw new Error(`请求失败: ${res.status}`)
}

export const api = {
  // 用户端
  getTree: () => get<IndustryNodeTree[]>('/api/industries/tree'),
  getGraph: (level: number) =>
    get<GraphResponse>(`/api/industries/graph?level=${level}`),
  getCompaniesByNode: (nodeId: number) =>
    get<CompanyInNode[]>(`/api/companies/by-node/${nodeId}`),

  // 管理端 - 节点
  listNodes: (level?: number) =>
    get<IndustryNode[]>(
      level != null ? `/api/industries/nodes?level=${level}` : '/api/industries/nodes'
    ),
  createNode: (data: IndustryNodeCreate) =>
    post<IndustryNode>('/api/industries', data),
  updateNode: (id: number, data: IndustryNodeUpdate) =>
    patch<IndustryNode>(`/api/industries/${id}`, data),
  deleteNode: (id: number) => del(`/api/industries/${id}`),

  // 管理端 - 边
  createEdge: (data: { source_id: number; target_id: number }) =>
    post<{ edge: RelationEdge; warning: string | null }>('/api/industries/edges', data),
  deleteEdge: (id: number) => del(`/api/industries/edges/${id}`),

  // 管理端 - 公司
  listCompanies: () => get<Company[]>('/api/companies'),
  createCompany: (data: { stock_code: string; stock_name: string }) =>
    post<Company>('/api/companies', data),
  updateCompany: (id: number, data: { stock_code?: string; stock_name?: string }) =>
    patch<Company>(`/api/companies/${id}`, data),
  deleteCompany: (id: number) => del(`/api/companies/${id}`),

  // 管理端 - 映射
  listMappings: () => get<Mapping[]>('/api/mappings'),
  createMapping: (data: MappingCreate) =>
    post<{ id: number }>('/api/mappings', data),
  updateMapping: (id: number, data: Partial<MappingCreate>) =>
    patch<{ id: number }>(`/api/mappings/${id}`, data),
  deleteMapping: (id: number) => del(`/api/mappings/${id}`),
}
