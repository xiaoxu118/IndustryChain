import { useEffect, useState } from 'react'
import { api, Mapping, IndustryNode, Company, MappingCreate } from '../../api/client'

export default function MappingsPage() {
  const [mappings, setMappings] = useState<Mapping[]>([])
  const [nodes, setNodes] = useState<IndustryNode[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingMapping, setEditingMapping] = useState<Mapping | null>(null)
  const [formData, setFormData] = useState<MappingCreate>({
    company_id: 0,
    node_id: 0,
    business_ratio: null,
    data_source: '',
    remark: '',
  })
  const [error, setError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    try {
      const [mappingsData, nodesData, companiesData] = await Promise.all([
        api.listMappings(),
        api.listNodes(),
        api.listCompanies(),
      ])
      setMappings(mappingsData)
      setNodes(nodesData)
      setCompanies(companiesData)
    } catch (err) {
      setError('加载失败')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      if (editingMapping) {
        await api.updateMapping(editingMapping.id, {
          business_ratio: formData.business_ratio,
          data_source: formData.data_source || null,
          remark: formData.remark || null,
        })
      } else {
        await api.createMapping(formData)
      }
      resetForm()
      await loadData()
    } catch (err) {
      setError(editingMapping ? '更新失败' : '创建失败')
      console.error(err)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除此映射吗？')) return
    try {
      await api.deleteMapping(id)
      await loadData()
    } catch (err) {
      setError('删除失败')
      console.error(err)
    }
  }

  const handleEdit = (mapping: Mapping) => {
    setEditingMapping(mapping)
    setFormData({
      company_id: mapping.company_id,
      node_id: mapping.node_id,
      business_ratio: mapping.business_ratio,
      data_source: mapping.data_source || '',
      remark: mapping.remark || '',
    })
    setShowForm(true)
  }

  const resetForm = () => {
    setEditingMapping(null)
    setFormData({
      company_id: 0,
      node_id: 0,
      business_ratio: null,
      data_source: '',
      remark: '',
    })
    setShowForm(false)
    setError(null)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">公司环节映射</h2>
          <p className="text-gray-500 mt-1">将上市公司绑定到对应的产业链环节</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          + 新增映射
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {/* 表单弹窗 */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md max-h-screen overflow-auto">
            <h3 className="text-lg font-semibold mb-4">
              {editingMapping ? '编辑映射' : '新增映射'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  上市公司
                </label>
                <select
                  value={formData.company_id || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, company_id: Number(e.target.value) })
                  }
                  disabled={!!editingMapping}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">请选择公司</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.stock_name} ({c.stock_code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  行业环节
                </label>
                <select
                  value={formData.node_id || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, node_id: Number(e.target.value) })
                  }
                  disabled={!!editingMapping}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">请选择环节</option>
                  {nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name} (Level {n.level})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  业务营收占比 (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.business_ratio ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      business_ratio: e.target.value
                        ? Number(e.target.value)
                        : null,
                    })
                  }
                  placeholder="例如: 70.5"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  数据来源
                </label>
                <input
                  type="text"
                  value={formData.data_source || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, data_source: e.target.value })
                  }
                  placeholder="例如: 年报 2024"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  备注
                </label>
                <textarea
                  value={formData.remark || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, remark: e.target.value })
                  }
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingMapping ? '更新' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 映射列表 */}
      {loading ? (
        <div className="text-center py-12 text-gray-500">加载中...</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  公司名称
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  环节名称
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  营收占比
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  数据来源
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  备注
                </th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {mappings.map((mapping) => (
                <tr key={mapping.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {mapping.company_name}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{mapping.node_name}</td>
                  <td className="px-4 py-3">
                    {mapping.business_ratio != null ? (
                      <span className="text-blue-600 font-medium">
                        {mapping.business_ratio}%
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500 max-w-xs truncate">
                    {mapping.data_source || '-'}
                  </td>
                  <td className="px-4 py-3 text-gray-500 max-w-xs truncate">
                    {mapping.remark || '-'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleEdit(mapping)}
                      className="text-blue-600 hover:text-blue-800 mr-3"
                    >
                      编辑
                    </button>
                    <button
                      onClick={() => handleDelete(mapping.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
              {mappings.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                    暂无映射数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
