// 后端 API 类型与调用封装。开发时经 Vite proxy 转发到 :8000。

export interface IndustryNode {
  id: number
  parent_id: number | null
  level: number
  name: string
  description: string | null
  sort_order: number
}

export interface IndustryNodeTree extends IndustryNode {
  children: IndustryNodeTree[]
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

export interface CompanyInNode {
  id: number
  stock_code: string
  stock_name: string
  business_ratio: number | null
  data_source: string | null
  remark: string | null
  quote: Quote | null
}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`请求失败: ${res.status}`)
  return res.json() as Promise<T>
}

export const api = {
  getTree: () => get<IndustryNodeTree[]>('/api/industries/tree'),
  getGraph: (level: number) =>
    get<GraphResponse>(`/api/industries/graph?level=${level}`),
  getCompaniesByNode: (nodeId: number) =>
    get<CompanyInNode[]>(`/api/companies/by-node/${nodeId}`),
}
