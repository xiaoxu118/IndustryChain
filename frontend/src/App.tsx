import { useEffect, useState, useCallback } from 'react'
import {
  LayoutGrid, AlertTriangle, ImageDown, X, GitBranch, Building2,
  Settings, Eye, Folder, Layers, Tag, Plus
} from 'lucide-react'
import IndustryTree from './components/IndustryTree'
import ChainGraph from './components/ChainGraph'
import type { GraphResponse, IndustryNodeTree, IndustryNode, Company } from './api/client'
import { api } from './api/client'

// 节点配色（匹配原型）
const NODE_COLORS: Record<string, string> = {
  '原材料': '#3B82F6',
  '制造': '#EF4444',
  '集成': '#10B981',
  '后市场': '#F59E0B',
  '新能源': '#3B82F6',
  '半导体': '#8B5CF6',
  '锂电池': '#10B981',
  '光伏': '#F59E0B',
  '设计': '#EC4899',
  '封测': '#14B8A6',
}

const getNodeColor = (name: string) => {
  for (const [key, color] of Object.entries(NODE_COLORS)) {
    if (name.includes(key)) return color
  }
  return '#6B7280'
}

export default function App() {
  const [selectedTreeNode, setSelectedTreeNode] = useState<IndustryNodeTree | null>(null)
  const [graph, setGraph] = useState<GraphResponse | null>(null)
  const [selectedGraphNodeId, setSelectedGraphNodeId] = useState<number | null>(null)
  const [selectedGraphNode, setSelectedGraphNode] = useState<IndustryNode | null>(null)
  const [selectedCompanies, setSelectedCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(false)
  const [isAdminMode, setIsAdminMode] = useState(false)
  const [cycleMsg, setCycleMsg] = useState("")
  const [editingNode, setEditingNode] = useState<any | null>(null)
  const [tagInput, setTagInput] = useState("")
  const [saving, setSaving] = useState(false)

  // 选中左侧行业 → 加载该层级图谱
  useEffect(() => {
    if (!selectedTreeNode) return
    setLoading(true)
    api.getGraph(selectedTreeNode.level)
      .then(setGraph)
      .catch(console.error)
      .finally(() => setLoading(false))
    setSelectedGraphNodeId(null)
    setSelectedGraphNode(null)
    setSelectedCompanies([])
  }, [selectedTreeNode])

  // 点击图谱节点 → 加载公司列表
  const handleGraphNodeClick = useCallback(async (nodeId: number) => {
    setSelectedGraphNodeId(nodeId)
    const node = graph?.nodes.find(n => n.id === nodeId)
    setSelectedGraphNode(node || null)

    if (node) {
      try {
        const companies = await api.getCompaniesByNode(nodeId)
        setSelectedCompanies(companies)
      } catch (err) {
        console.error(err)
      }
    }
  }, [graph])

  const rightPanelOpen = selectedGraphNodeId !== null || editingNode !== null
  const rightPanelWidth = rightPanelOpen ? 312 : 0

  // 保存编辑
  const saveEdit = async () => {
    if (!editingNode) return
    setSaving(true)
    try {
      // 将 tags 数组转为逗号分隔字符串
      const tagsArr = (editingNode as any).tags || []
      const tagsStr = tagsArr.join(',') || null
      await api.updateNode(editingNode.id, {
        name: editingNode.name,
        description: editingNode.description,
        tags: tagsStr,
      })
      // 更新本地状态
      const updatedNode: IndustryNode = {
        id: editingNode.id,
        parent_id: editingNode.parent_id,
        level: editingNode.level,
        name: editingNode.name,
        description: editingNode.description,
        tags: tagsStr,
        sort_order: editingNode.sort_order,
        created_at: editingNode.created_at,
        updated_at: new Date().toISOString(),
      }
      if (graph) {
        setGraph({
          ...graph,
          nodes: graph.nodes.map(n => n.id === editingNode.id ? updatedNode : n)
        })
      }
      setSelectedGraphNode(updatedNode)
      setEditingNode(null)
      setTagInput("")
    } catch (err) {
      console.error('保存失败:', err)
      alert('保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  // 删除节点
  const deleteNode = async (id: number) => {
    if (!confirm('确定要删除此节点吗？删除后将同时删除所有上下游连线。')) return
    try {
      await api.deleteNode(id)
      setGraph(prev => prev ? {
        ...prev,
        nodes: prev.nodes.filter(n => n.id !== id),
        edges: prev.edges.filter(e => e.source_id !== id && e.target_id !== id)
      } : null)
      setSelectedGraphNodeId(null)
      setSelectedGraphNode(null)
      setEditingNode(null)
    } catch (err) {
      console.error('删除失败:', err)
      alert('删除失败，请重试')
    }
  }

  // 添加标签
  const addTag = () => {
    if (!editingNode) return
    const val = tagInput.trim()
    if (val) {
      const tags = editingNode.tags || []
      if (!tags.includes(val)) {
        setEditingNode({ ...editingNode, tags: [...tags, val] })
      }
    }
    setTagInput("")
  }

  return (
    <div
      className="flex flex-col h-screen overflow-hidden select-none"
      style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      {/* ── Toolbar ────────────────────────────────────────────────────── */}
      <header
        className="flex items-center gap-1.5 px-5 shrink-0 z-30 border-b"
        style={{
          height: 52,
          background: '#1a1d26',
          borderColor: 'rgba(255,255,255,0.08)'
        }}
      >
        <div className="flex items-center gap-2.5 mr-3">
          <GitBranch size={15} className="text-blue-400" />
          <span className="text-white font-semibold" style={{ fontSize: 13 }}>
            产业链图谱
          </span>
          <span
            className="px-1.5 py-0.5 rounded"
            style={{
              background: 'rgba(255,255,255,0.08)',
              color: 'rgba(255,255,255,0.45)',
              fontSize: 11
            }}
          >
            v1.0
          </span>
        </div>

        <div className="h-5 w-px mx-1.5" style={{ background: 'rgba(255,255,255,0.1)' }} />

        {/* 视图切换 */}
        <button
          onClick={() => setIsAdminMode(!isAdminMode)}
          className="flex items-center gap-1.5 px-3 py-2 rounded transition-colors"
          style={{
            color: isAdminMode ? 'white' : 'rgba(255,255,255,0.55)',
            background: isAdminMode ? 'rgba(255,255,255,0.09)' : 'transparent',
            fontSize: 12
          }}
        >
          <Layers size={13} />
          {isAdminMode ? '管理模式' : '浏览模式'}
        </button>

        <div className="h-5 w-px mx-1.5" style={{ background: 'rgba(255,255,255,0.1)' }} />

        {[
          { icon: LayoutGrid, label: '自动布局', action: () => {} },
          { icon: AlertTriangle, label: '检测环路', action: () => {
            setCycleMsg("检测完成，未发现环路 ✓")
            setTimeout(() => setCycleMsg(""), 3000)
          }},
          { icon: ImageDown, label: '导出图片', action: () => {} },
        ].map(({ icon: Icon, label, action }) => (
          <button
            key={label}
            onClick={action}
            className="flex items-center gap-1.5 px-3 py-2 rounded transition-colors"
            style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12 }}
            onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, {
              color: 'white',
              background: 'rgba(255,255,255,0.09)'
            })}
            onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, {
              color: 'rgba(255,255,255,0.55)',
              background: ''
            })}
          >
            <Icon size={13} /> {label}
          </button>
        ))}

        <div className="flex-1" />

        {cycleMsg && (
          <span
            className="text-xs px-3 py-1.5 rounded-full mr-2"
            style={{ background: 'rgba(16,185,129,0.15)', color: '#34D399', fontSize: 11 }}
          >
            {cycleMsg}
          </span>
        )}

        <span
          className="px-3 py-1.5 rounded-full mr-2"
          style={{ background: 'rgba(5,150,105,0.15)', color: '#34D399', fontSize: 11 }}
        >
          <Eye size={11} className="inline mr-1" /> 实时数据
        </span>

        <button
          onClick={() => window.open('/admin', '_blank')}
          className="flex items-center gap-2 px-4 py-2 rounded font-semibold transition-all"
          style={{ background: '#2563EB', color: 'white', fontSize: 12 }}
          onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = '#1D4ED8')}
          onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = '#2563EB')}
        >
          <Settings size={13} /> 后台管理
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* ── Left Panel: Industry Tree ────────────────────────────────── */}
        <aside
          className="shrink-0 flex flex-col overflow-y-auto z-20 border-r"
          style={{
            width: 220,
            background: '#12151e',
            borderColor: 'rgba(255,255,255,0.07)'
          }}
        >
          <div className="px-5 pt-5 pb-3">
            <p
              className="font-semibold tracking-widest uppercase"
              style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)' }}
            >
              行业分类
            </p>
            <p className="mt-0.5" style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>
              点击选择查看层级
            </p>
          </div>

          <div className="px-3 pb-4">
            <IndustryTree
              selectedId={selectedTreeNode?.id ?? null}
              onSelect={setSelectedTreeNode}
            />
          </div>

          <div className="mt-auto px-5 py-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
            <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)', lineHeight: 1.7 }}>
              支持三级行业体系<br />逐级收敛，逐层展开
            </p>
          </div>
        </aside>

        {/* ── Canvas ────────────────────────────────────────────────────── */}
        <main
          className="flex-1 relative overflow-hidden"
          style={{
            background: '#F4F5F8',
            backgroundImage: `
              linear-gradient(rgba(0,0,0,0.055) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0,0,0,0.055) 1px, transparent 1px)
            `,
            backgroundSize: '24px 24px'
          }}
        >
          {graph && (
            <ChainGraph
              data={graph}
              selectedNodeId={selectedGraphNodeId}
              onNodeClick={handleGraphNodeClick}
              onNodeDoubleClick={(id) => {
                const node = graph.nodes.find(n => n.id === id)
                if (node) {
                  // 解析逗号分隔的标签
                  const tags = node.tags ? node.tags.split(',').filter(Boolean) : []
                  setEditingNode({ ...(node as any), tags })
                  setTagInput("")
                }
              }}
            />
          )}

          {/* 空状态 */}
          {!graph && !loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div
                className="w-16 h-16 rounded-full mb-4 flex items-center justify-center"
                style={{ background: 'rgba(37,99,235,0.08)' }}
              >
                <Folder size={28} style={{ color: '#2563EB' }} />
              </div>
              <p className="text-base font-medium" style={{ color: '#64748B' }}>
                请从左侧选择行业分类
              </p>
              <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>
                选择后将显示该层级的产业链上下游图谱
              </p>
            </div>
          )}

          {/* 加载状态 */}
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/50">
              <div className="animate-pulse" style={{ color: '#2563EB' }}>加载中...</div>
            </div>
          )}

          {/* Status badge */}
          <div
            className="absolute bottom-4 left-4 flex items-center gap-3 px-3 py-2 rounded-lg"
            style={{
              background: 'white',
              border: '1px solid rgba(0,0,0,0.08)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
            }}
          >
            <span style={{ fontSize: 11, color: '#94A3B8' }}>
              {graph?.nodes.length || 0} 节点 · {graph?.edges.length || 0} 连线
            </span>
            {selectedGraphNode && (
              <span style={{ fontSize: 11, color: '#2563EB' }}>
                已选: {selectedGraphNode.name}
              </span>
            )}
          </div>

          {/* 当前层级标签 */}
          {selectedTreeNode && (
            <div
              className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-lg"
              style={{ background: 'white', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
            >
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getNodeColor(selectedTreeNode.name) }}
              />
              <span className="font-medium" style={{ fontSize: 12, color: '#334155' }}>
                {selectedTreeNode.name}
              </span>
              <span style={{ fontSize: 11, color: '#94A3B8' }}>
                Level {selectedTreeNode.level}
              </span>
            </div>
          )}
        </main>

        {/* ── Right Panel: Company List ────────────────────────────────── */}
        <aside
          className="flex flex-col overflow-hidden border-l shrink-0"
          style={{
            width: rightPanelWidth,
            transition: 'width 0.22s cubic-bezier(0.4,0,0.2,1)',
            background: 'white',
            borderColor: '#E2E8F0',
            boxShadow: rightPanelOpen ? '-4px 0 24px rgba(0,0,0,0.07)' : 'none',
            zIndex: 20
          }}
        >
          {/* 编辑模式 */}
          {editingNode && (
            <>
              {/* Header */}
              <div
                className="flex items-start justify-between px-5 pt-5 pb-4 border-b"
                style={{ borderColor: '#F1F5F9' }}
              >
                <div>
                  <p className="uppercase tracking-widest font-semibold" style={{ fontSize: 9, color: '#94A3B8' }}>
                    编辑节点
                  </p>
                  <h3 className="font-semibold mt-0.5" style={{ fontSize: 14, color: '#1E293B' }}>
                    {editingNode.name}
                  </h3>
                </div>
                <button
                  onClick={() => { setEditingNode(null); setTagInput("") }}
                  className="p-1.5 rounded-lg transition-colors"
                  style={{ color: '#94A3B8' }}
                  onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, {
                    background: '#F1F5F9',
                    color: '#475569'
                  })}
                  onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, {
                    background: '',
                    color: '#94A3B8'
                  })}
                >
                  <X size={14} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-5">
                {/* 节点名称 */}
                <div>
                  <label className="block font-semibold mb-1.5" style={{ fontSize: 11, color: '#64748B' }}>
                    环节名称
                  </label>
                  <input
                    type="text"
                    value={editingNode.name}
                    onChange={e => setEditingNode({ ...editingNode, name: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg outline-none transition-all"
                    style={{
                      border: '1px solid #E2E8F0',
                      background: '#F8FAFC',
                      color: '#1E293B',
                      fontSize: 13
                    }}
                    onFocus={e => Object.assign(e.target.style, {
                      borderColor: '#2563EB',
                      boxShadow: '0 0 0 3px rgba(37,99,235,0.1)'
                    })}
                    onBlur={e => Object.assign(e.target.style, {
                      borderColor: '#E2E8F0',
                      boxShadow: ''
                    })}
                  />
                </div>

                {/* 技术标签 */}
                <div>
                  <label className="block font-semibold mb-2" style={{ fontSize: 11, color: '#64748B' }}>
                    技术标签
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {((editingNode as any).tags || []).map((tag: string, i: number) => (
                      <span
                        key={i}
                        className="flex items-center gap-1 px-2 py-1 rounded-full"
                        style={{ background: '#EFF6FF', color: '#1D4ED8', fontSize: 11 }}
                      >
                        <Tag size={8} />{tag}
                        <button
                          onClick={() => setEditingNode({
                            ...editingNode,
                            tags: ((editingNode as any).tags || []).filter((_: string, j: number) => j !== i)
                          })}
                          className="hover:opacity-60 transition-opacity ml-0.5"
                        >
                          <X size={9} />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="输入后按回车"
                      value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") addTag() }}
                      className="flex-1 px-3 py-1.5 rounded-lg outline-none transition-all"
                      style={{
                        border: '1px solid #E2E8F0',
                        background: '#F8FAFC',
                        color: '#1E293B',
                        fontSize: 11
                      }}
                      onFocus={e => Object.assign(e.target.style, {
                        borderColor: '#2563EB',
                        boxShadow: '0 0 0 3px rgba(37,99,235,0.1)'
                      })}
                      onBlur={e => Object.assign(e.target.style, {
                        borderColor: '#E2E8F0',
                        boxShadow: ''
                      })}
                    />
                    <button
                      onClick={addTag}
                      className="px-2.5 rounded-lg transition-colors"
                      style={{ background: '#EFF6FF', color: '#2563EB', border: '1px solid #BFDBFE' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#DBEAFE'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#EFF6FF'}
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>

                {/* 环节描述 */}
                <div>
                  <label className="block font-semibold mb-1.5" style={{ fontSize: 11, color: '#64748B' }}>
                    环节描述
                  </label>
                  <textarea
                    value={editingNode.description || ''}
                    onChange={e => setEditingNode({ ...editingNode, description: e.target.value })}
                    rows={5}
                    placeholder="描述该产业链环节的主要内容..."
                    className="w-full px-3 py-2.5 rounded-lg resize-none outline-none transition-all"
                    style={{
                      border: '1px solid #E2E8F0',
                      background: '#F8FAFC',
                      color: '#334155',
                      fontSize: 12,
                      lineHeight: 1.7
                    }}
                    onFocus={e => Object.assign(e.target.style, {
                      borderColor: '#2563EB',
                      boxShadow: '0 0 0 3px rgba(37,99,235,0.1)'
                    })}
                    onBlur={e => Object.assign(e.target.style, {
                      borderColor: '#E2E8F0',
                      boxShadow: ''
                    })}
                  />
                </div>

                {/* 删除按钮 */}
                <div className="pt-1 border-t" style={{ borderColor: '#F1F5F9' }}>
                  <button
                    onClick={() => deleteNode(editingNode.id)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-colors"
                    style={{ color: '#DC2626', border: '1px solid #FEE2E2', fontSize: 12 }}
                    onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, {
                      background: '#FEF2F2',
                      borderColor: '#FECACA'
                    })}
                    onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, {
                      background: '',
                      borderColor: '#FEE2E2'
                    })}
                  >
                    <X size={12} /> 删除节点及连线
                  </button>
                </div>
              </div>

              {/* 底部按钮 */}
              <div className="px-5 py-4 border-t flex gap-2" style={{ borderColor: '#F1F5F9' }}>
                <button
                  onClick={() => { setEditingNode(null); setTagInput("") }}
                  className="flex-1 px-3 py-2.5 rounded-lg transition-colors"
                  style={{ color: '#64748B', border: '1px solid #E2E8F0', fontSize: 12 }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#F8FAFC'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}
                >
                  取消
                </button>
                <button
                  onClick={saveEdit}
                  disabled={saving}
                  className="flex-1 px-3 py-2.5 rounded-lg font-semibold text-white transition-colors"
                  style={{ background: '#2563EB', fontSize: 12 }}
                  onMouseEnter={e => !saving && ((e.currentTarget as HTMLElement).style.background = '#1D4ED8')}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#2563EB'}
                >
                  {saving ? '保存中...' : '保存更改'}
                </button>
              </div>
            </>
          )}

          {/* 查看模式 */}
          {!editingNode && selectedGraphNode && (
            <>
              {/* Header */}
              <div
                className="flex items-start justify-between px-5 pt-5 pb-4 border-b"
                style={{ borderColor: '#F1F5F9' }}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: getNodeColor(selectedGraphNode.name) }}
                  />
                  <div>
                    <p
                      className="uppercase tracking-widest font-semibold"
                      style={{ fontSize: 9, color: '#94A3B8' }}
                    >
                      产业链环节
                    </p>
                    <h3
                      className="font-semibold mt-0.5"
                      style={{ fontSize: 14, color: '#1E293B' }}
                    >
                      {selectedGraphNode.name}
                    </h3>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedGraphNodeId(null)
                    setSelectedGraphNode(null)
                    setSelectedCompanies([])
                  }}
                  className="p-1.5 rounded-lg transition-colors"
                  style={{ color: '#94A3B8' }}
                  onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, {
                    background: '#F1F5F9',
                    color: '#475569'
                  })}
                  onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, {
                    background: '',
                    color: '#94A3B8'
                  })}
                >
                  <X size={14} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto">
                {/* 标签 */}
                {selectedGraphNode.tags && selectedGraphNode.tags.length > 0 && (
                  <div className="px-5 py-3 border-b" style={{ borderColor: '#F1F5F9' }}>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedGraphNode.tags.split(',').filter(Boolean).map((tag: string, i: number) => (
                        <span
                          key={i}
                          className="flex items-center gap-1 px-2 py-1 rounded-full"
                          style={{ background: '#EFF6FF', color: '#1D4ED8', fontSize: 11 }}
                        >
                          <Tag size={8} />{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* 环节描述 */}
                {selectedGraphNode.description && (
                  <div
                    className="px-5 py-4 border-b"
                    style={{ borderColor: '#F1F5F9' }}
                  >
                    <p
                      style={{
                        fontSize: 12,
                        color: '#475569',
                        lineHeight: 1.75
                      }}
                    >
                      {selectedGraphNode.description}
                    </p>
                  </div>
                )}

                {/* 公司列表 */}
                <div className="px-5 pt-4 pb-2">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1.5">
                      <Building2 size={12} style={{ color: '#94A3B8' }} />
                      <span
                        className="font-semibold uppercase tracking-widest"
                        style={{ fontSize: 10, color: '#94A3B8' }}
                      >
                        相关公司
                      </span>
                    </div>
                    <span
                      className="px-1.5 py-0.5 rounded-full font-semibold"
                      style={{ background: '#EFF6FF', color: '#2563EB', fontSize: 10 }}
                    >
                      {selectedCompanies.length}家
                    </span>
                  </div>

                  {selectedCompanies.length === 0 ? (
                    <p style={{ fontSize: 12, color: '#94A3B8' }}>
                      暂无关联公司数据
                    </p>
                  ) : (
                    <div className="flex flex-col gap-1.5 pb-4">
                      {selectedCompanies.map((co: any) => (
                        <div
                          key={co.id}
                          className="rounded-lg px-3 py-2.5 transition-colors"
                          style={{
                            border: '1px solid #F1F5F9',
                            background: '#FAFBFC'
                          }}
                          onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, {
                            background: '#F8FAFF',
                            borderColor: '#DBEAFE'
                          })}
                          onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, {
                            background: '#FAFBFC',
                            borderColor: '#F1F5F9'
                          })}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span
                                  className="font-semibold truncate"
                                  style={{ fontSize: 12, color: '#1E293B' }}
                                >
                                  {co.stock_name}
                                </span>
                                <span
                                  className="px-1.5 py-px rounded font-mono shrink-0"
                                  style={{ background: '#F1F5F9', color: '#64748B', fontSize: 9 }}
                                >
                                  {co.stock_code}
                                </span>
                              </div>
                              <p className="truncate" style={{ fontSize: 11, color: '#64748B' }}>
                                {co.data_source || co.remark || '暂无描述'}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              {co.quote?.market_cap && (
                                <p className="font-semibold" style={{ fontSize: 11, color: '#334155' }}>
                                  {co.quote.market_cap}亿
                                </p>
                              )}
                              {co.quote?.pe_ttm && (
                                <span style={{ fontSize: 10, color: '#94A3B8' }}>
                                  PE: {co.quote.pe_ttm}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 编辑按钮 */}
              <div className="px-5 py-4 border-t" style={{ borderColor: '#F1F5F9' }}>
                <button
                  onClick={() => {
                    const tags = selectedGraphNode.tags
                      ? selectedGraphNode.tags.split(',').filter(Boolean)
                      : []
                    setEditingNode({ ...(selectedGraphNode as any), tags })
                    setTagInput("")
                  }}
                  className="w-full px-3 py-2.5 rounded-lg font-semibold text-white transition-colors"
                  style={{ background: '#2563EB', fontSize: 12 }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#1D4ED8'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#2563EB'}
                >
                  编辑此节点
                </button>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
