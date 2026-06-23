import { useEffect, useState } from 'react'
import type { CompanyInNode } from '../api/client'
import { api } from '../api/client'

interface Props {
  nodeId: number | null
  nodeName: string | null
}

// 右侧：公司列表区。点击图谱节点后展示该环节下全部上市公司。
export default function CompanyList({ nodeId, nodeName }: Props) {
  const [companies, setCompanies] = useState<CompanyInNode[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (nodeId == null) {
      setCompanies([])
      return
    }
    setLoading(true)
    api
      .getCompaniesByNode(nodeId)
      .then(setCompanies)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [nodeId])

  if (nodeId == null) {
    return (
      <div className="flex h-full items-center justify-center border-l border-gray-200 p-4 text-gray-400">
        点击图谱中的环节以查看相关公司
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto border-l border-gray-200 bg-white p-3">
      <h2 className="mb-2 text-sm font-semibold text-gray-700">
        {nodeName} · 上市公司（{companies.length}）
      </h2>
      {loading ? (
        <div className="text-gray-400">加载中…</div>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="border-b text-gray-500">
            <tr>
              <th className="py-1">名称</th>
              <th className="py-1">代码</th>
              <th className="py-1 text-right">市值</th>
              <th className="py-1 text-right">PE(TTM)</th>
            </tr>
          </thead>
          <tbody>
            {companies.map((c) => (
              <tr key={c.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="py-1">{c.stock_name}</td>
                <td className="py-1 text-gray-500">{c.stock_code}</td>
                <td className="py-1 text-right">{c.quote?.market_cap ?? '—'}</td>
                <td className="py-1 text-right">{c.quote?.pe_ttm ?? '—'}</td>
              </tr>
            ))}
            {companies.length === 0 && (
              <tr>
                <td colSpan={4} className="py-3 text-center text-gray-400">
                  该环节暂无关联公司
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  )
}
