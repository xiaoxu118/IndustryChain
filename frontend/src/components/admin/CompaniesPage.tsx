import { useEffect, useState } from 'react'
import { api, Company } from '../../api/client'

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingCompany, setEditingCompany] = useState<Company | null>(null)
  const [formData, setFormData] = useState({ stock_code: '', stock_name: '' })
  const [error, setError] = useState<string | null>(null)

  const loadCompanies = async () => {
    setLoading(true)
    try {
      const data = await api.listCompanies()
      setCompanies(data)
    } catch (err) {
      setError('加载失败')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCompanies()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      if (editingCompany) {
        await api.updateCompany(editingCompany.id, formData)
      } else {
        await api.createCompany(formData)
      }
      resetForm()
      await loadCompanies()
    } catch (err) {
      setError(editingCompany ? '更新失败' : '创建失败')
      console.error(err)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除此公司吗？')) return
    try {
      await api.deleteCompany(id)
      await loadCompanies()
    } catch (err) {
      setError('删除失败')
      console.error(err)
    }
  }

  const handleEdit = (company: Company) => {
    setEditingCompany(company)
    setFormData({
      stock_code: company.stock_code,
      stock_name: company.stock_name,
    })
    setShowForm(true)
  }

  const resetForm = () => {
    setEditingCompany(null)
    setFormData({ stock_code: '', stock_name: '' })
    setShowForm(false)
    setError(null)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">上市公司管理</h2>
          <p className="text-gray-500 mt-1">维护上市公司基础信息</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          + 新增公司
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
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">
              {editingCompany ? '编辑公司' : '新增公司'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  股票代码
                </label>
                <input
                  type="text"
                  value={formData.stock_code}
                  onChange={(e) =>
                    setFormData({ ...formData, stock_code: e.target.value })
                  }
                  placeholder="例如: 300750.SZ"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  公司名称
                </label>
                <input
                  type="text"
                  value={formData.stock_name}
                  onChange={(e) =>
                    setFormData({ ...formData, stock_name: e.target.value })
                  }
                  placeholder="例如: 宁德时代"
                  required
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
                  {editingCompany ? '更新' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 公司列表 */}
      {loading ? (
        <div className="text-center py-12 text-gray-500">加载中...</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  ID
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  股票代码
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  公司名称
                </th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {companies.map((company) => (
                <tr key={company.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500">{company.id}</td>
                  <td className="px-4 py-3 font-mono text-gray-700">
                    {company.stock_code}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {company.stock_name}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleEdit(company)}
                      className="text-blue-600 hover:text-blue-800 mr-3"
                    >
                      编辑
                    </button>
                    <button
                      onClick={() => handleDelete(company.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
              {companies.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-gray-500">
                    暂无公司数据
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
