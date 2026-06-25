import { useEffect, useState } from 'react'
import { Plus, X, Edit2, Trash2, Tag } from 'lucide-react'
import { api, IndustryNode, IndustryNodeCreate } from '../../api/client'

const LEVEL_LABELS: Record<number, string> = {
  1: '一级行业',
  2: '二级行业',
  3: '三级行业',
}

const LEVEL_COLORS: Record<number, string> = {
  1: '#3B82F6',
  2: '#10B981',
  3: '#F59E0B',
}

export default function IndustryNodesPage() {
  const [nodes, setNodes] = useState<IndustryNode[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingNode, setEditingNode] = useState<IndustryNode | null>(null)
  const [formData, setFormData] = useState({
    parent_id: null as number | null,
    level: 1,
    name: '',
    description: '',
    sort_order: 0,
  })
  const [error, setError] = useState<string | null>(null)

  const loadNodes = async () => {
    setLoading(true)
    try {
      const data = await api.listNodes()
      setNodes(data)
    } catch (err) {
      setError('加载失败')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNodes()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      if (editingNode) {
        await api.updateNode(editingNode.id, {
          name: formData.name,
          description: formData.description || null,
          sort_order: formData.sort_order,
        })
      } else {
        await api.createNode(formData as IndustryNodeCreate)
      }
      resetForm()
      await loadNodes()
    } catch (err) {
      setError(editingNode ? '更新失败' : '创建失败')
      console.error(err)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除此节点吗？')) return
    try {
      await api.deleteNode(id)
      await loadNodes()
    } catch (err) {
      setError('删除失败')
      console.error(err)
    }
  }

  const handleEdit = (node: IndustryNode) => {
    setEditingNode(node)
    setFormData({
      parent_id: node.parent_id,
      level: node.level,
      name: node.name,
      description: node.description || '',
      sort_order: node.sort_order,
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setEditingNode(null)
    setFormData({
      parent_id: null,
      level: 1,
      name: '',
      description: '',
      sort_order: 0,
    })
    setShowModal(false)
    setError(null)
  }

  const getNodeName = (id: number | null) => {
    if (id === null) return '—'
    return nodes.find((n) => n.id === id)?.name || '未知'
  }

  const parentCandidates = nodes.filter((n) => n.level === formData.level - 1)

  return (
    <div className="p-8">
      {/* 头部 */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-xl font-bold" style={{ color: '#1E293B' }}>
            行业节点管理
          </h2>
          <p className="mt-1" style={{ color: '#64748B', fontSize: 13 }}>
            管理一、二、三级行业分类体系
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all text-white"
          style={{ background: '#2563EB', fontSize: 13 }}
          onMouseEnter={(e) => (e.currentTarget.style.background = '#1D4ED8')}
          onMouseLeave={(e) => (e.currentTarget.style.background = '#2563EB')}
        >
          <Plus size={16} /> 新增节点
        </button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[1, 2, 3].map((level) => {
          const count = nodes.filter((n) => n.level === level).length
          return (
            <div
              key={level}
              className="rounded-xl p-5"
              style={{
                background: 'white',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ background: `${LEVEL_COLORS[level]}15` }}
                >
                  <Tag size={18} style={{ color: LEVEL_COLORS[level] }} />
                </div>
                <div>
                  <p
                    className="font-semibold"
                    style={{ color: LEVEL_COLORS[level], fontSize: 20 }}
                  >
                    {count}
                  </p>
                  <p style={{ color: '#64748B', fontSize: 12 }}>
                    {LEVEL_LABELS[level]}
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* 错误提示 */}
      {error && (
        <div
          className="mb-6 p-4 rounded-lg"
          style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', fontSize: 13 }}
        >
          {error}
        </div>
      )}

      {/* 列表 */}
      <div
        className="rounded-xl overflow-hidden"
        style={{ background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}
      >
        {loading ? (
          <div className="py-16 text-center" style={{ color: '#94A3B8', fontSize: 13 }}>
            加载中...
          </div>
        ) : (
          <table className="w-full">
          <thead>
            <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #F1F5F9' }}>
              <th
                className="px-5 py-3.5 text-left font-semibold"
                style={{ color: '#64748B', fontSize: 11 }}
              >
                层级
              </th>
              <th
                className="px-5 py-3.5 text-left font-semibold"
                style={{ color: '#64748B', fontSize: 11 }}
              >
                名称
              </th>
              <th
                className="px-5 py-3.5 text-left font-semibold"
                style={{ color: '#64748B', fontSize: 11 }}
              >
                父节点
              </th>
              <th
                className="px-5 py-3.5 text-left font-semibold"
                style={{ color: '#64748B', fontSize: 11 }}
              >
                排序
              </th>
              <th
                className="px-5 py-3.5 text-left font-semibold"
                style={{ color: '#64748B', fontSize: 11 }}
              >
                描述
              </th>
              <th
                className="px-5 py-3.5 text-right font-semibold"
                style={{ color: '#64748B', fontSize: 11 }}
              >
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {nodes.map((node) => (
              <tr
                key={node.id}
                style={{ borderBottom: '1px solid #F1F5F9' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#FAFBFC')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'white')}
              >
                <td className="px-5 py-3.5">
                  <span
                    className="px-2 py-1 rounded-full font-medium"
                    style={{
                      background: `${LEVEL_COLORS[node.level]}15`,
                      color: LEVEL_COLORS[node.level],
                      fontSize: 11,
                    }}
                  >
                    {LEVEL_LABELS[node.level]}
                  </span>
                </td>
                <td className="px-5 py-3.5 font-medium" style={{ color: '#1E293B', fontSize: 13 }}>
                  {node.name}
                </td>
                <td className="px-5 py-3.5" style={{ color: '#64748B', fontSize: 12 }}>
                  {getNodeName(node.parent_id)}
                </td>
                <td className="px-5 py-3.5" style={{ color: '#64748B', fontSize: 12 }}>
                  {node.sort_order}
                </td>
                <td className="px-5 py-3.5 max-w-xs truncate" style={{ color: '#94A3B8', fontSize: 12 }}>
                  {node.description || '—'}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    onClick={() => handleEdit(node)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded mr-2 transition-colors"
                    style={{ color: '#2563EB', fontSize: 12 }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#EFF6FF')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <Edit2 size={12} /> 编辑
                  </button>
                  <button
                    onClick={() => handleDelete(node.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded transition-colors"
                    style={{ color: '#DC2626', fontSize: 12 }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#FEF2F2')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <Trash2 size={12} /> 删除
                  </button>
                </td>
              </tr>
            ))}
            {nodes.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center">
                  <p style={{ color: '#94A3B8', fontSize: 13 }}>暂无节点数据</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        )}
      </div>

      {/* 弹窗 */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="rounded-xl w-full max-w-md" style={{ background: 'white' }}>
            <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid #F1F5F9' }}>
              <h3 className="font-semibold" style={{ color: '#1E293B', fontSize: 14 }}>
                {editingNode ? '编辑节点' : '新增节点'}
              </h3>
              <button
                onClick={resetForm}
                className="p-1.5 rounded-lg transition-colors"
                style={{ color: '#94A3B8' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#F1F5F9'
                  e.currentTarget.style.color = '#475569'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent'
                  e.currentTarget.style.color = '#94A3B8'
                }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label
                  className="block font-medium mb-1.5"
                  style={{ color: '#64748B', fontSize: 11 }}
                >
                  层级
                </label>
                <select
                  value={formData.level}
                  onChange={(e) =>
                    setFormData({ ...formData, level: Number(e.target.value), parent_id: null })
                  }
                  disabled={!!editingNode}
                  className="w-full px-3 py-2.5 rounded-lg outline-none transition-all"
                  style={{
                    border: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    color: '#1E293B',
                    fontSize: 13,
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#2563EB'
                    e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#E2E8F0'
                    e.target.style.boxShadow = 'none'
                  }}
                >
                  <option value={1}>一级行业</option>
                  <option value={2}>二级行业</option>
                  <option value={3}>三级行业</option>
                </select>
              </div>

              {formData.level > 1 && (
                <div>
                  <label
                    className="block font-medium mb-1.5"
                    style={{ color: '#64748B', fontSize: 11 }}
                  >
                    父节点
                  </label>
                  <select
                    value={formData.parent_id ?? ''}
                    onChange={(e) =>
                      setFormData({ ...formData, parent_id: e.target.value ? Number(e.target.value) : null })
                    }
                    className="w-full px-3 py-2.5 rounded-lg outline-none transition-all"
                    style={{
                      border: '1px solid #E2E8F0',
                      background: '#F8FAFC',
                      color: '#1E293B',
                      fontSize: 13,
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#2563EB'
                      e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#E2E8F0'
                      e.target.style.boxShadow = 'none'
                    }}
                  >
                    <option value="">请选择父节点</option>
                    {parentCandidates.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  className="block font-medium mb-1.5"
                  style={{ color: '#64748B', fontSize: 11 }}
                >
                  名称
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-3 py-2.5 rounded-lg outline-none transition-all"
                  style={{
                    border: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    color: '#1E293B',
                    fontSize: 13,
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#2563EB'
                    e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#E2E8F0'
                    e.target.style.boxShadow = 'none'
                  }}
                />
              </div>

              <div>
                <label
                  className="block font-medium mb-1.5"
                  style={{ color: '#64748B', fontSize: 11 }}
                >
                  描述
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2.5 rounded-lg outline-none transition-all resize-none"
                  style={{
                    border: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    color: '#1E293B',
                    fontSize: 13,
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#2563EB'
                    e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#E2E8F0'
                    e.target.style.boxShadow = 'none'
                  }}
                />
              </div>

              <div>
                <label
                  className="block font-medium mb-1.5"
                  style={{ color: '#64748B', fontSize: 11 }}
                >
                  排序（越小越靠前）
                </label>
                <input
                  type="number"
                  value={formData.sort_order}
                  onChange={(e) =>
                    setFormData({ ...formData, sort_order: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2.5 rounded-lg outline-none transition-all"
                  style={{
                    border: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    color: '#1E293B',
                    fontSize: 13,
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#2563EB'
                    e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#E2E8F0'
                    e.target.style.boxShadow = 'none'
                  }}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all"
                  style={{ border: '1px solid #E2E8F0', color: '#64748B', fontSize: 13 }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#F8FAFC')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 rounded-lg font-medium text-white transition-all"
                  style={{ background: '#2563EB', fontSize: 13 }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#1D4ED8')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#2563EB')}
                >
                  {editingNode ? '更新' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
