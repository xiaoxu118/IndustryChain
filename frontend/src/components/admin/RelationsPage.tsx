import { useEffect, useRef, useState } from 'react'
import { Graph } from '@antv/g6'
import { api, IndustryNode, RelationEdge } from '../../api/client'

export default function RelationsPage() {
  const [level, setLevel] = useState(3)
  const [nodes, setNodes] = useState<IndustryNode[]>([])
  const [edges, setEdges] = useState<RelationEdge[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [selectedSource, setSelectedSource] = useState<number | null>(null)
  const [selectedTarget, setSelectedTarget] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const graphRef = useRef<Graph | null>(null)

  const loadData = async () => {
    setLoading(true)
    try {
      const [nodesData, graphData] = await Promise.all([
        api.listNodes(level),
        api.getGraph(level),
      ])
      setNodes(nodesData)
      setEdges(graphData.edges)
    } catch (err) {
      setError('加载失败')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [level])

  // 初始化图谱
  useEffect(() => {
    if (!containerRef.current || loading) return

    if (graphRef.current) {
      graphRef.current.destroy()
      graphRef.current = null
    }

    if (nodes.length === 0) return

    const graph = new Graph({
      container: containerRef.current,
      autoFit: 'view',
      data: {
        nodes: nodes.map((n) => ({
          id: String(n.id),
          data: { label: n.name },
          style: { labelText: n.name, size: 40 },
        })),
        edges: edges.map((e) => ({
          source: String(e.source_id),
          target: String(e.target_id),
          id: String(e.id),
        })),
      },
      node: {
        style: { size: 40, labelPlacement: 'center', labelFill: '#fff' },
        palette: { type: 'group', field: 'label' },
      },
      edge: {
        type: 'line',
        style: { endArrow: true, lineWidth: 2 },
      },
      layout: { type: 'dagre', rankdir: 'LR', nodesep: 30, ranksep: 80 },
      behaviors: ['zoom-canvas', 'drag-canvas', 'drag-element'],
    })

    graph.render()
    graphRef.current = graph

    return () => {
      graph.destroy()
      graphRef.current = null
    }
  }, [nodes, edges, loading])

  const handleAddEdge = async () => {
    if (!selectedSource || !selectedTarget) {
      setError('请选择上游和下游节点')
      return
    }
    if (selectedSource === selectedTarget) {
      setError('上游和下游不能相同')
      return
    }
    try {
      const result = await api.createEdge({
        source_id: selectedSource,
        target_id: selectedTarget,
      })
      if (result.warning) {
        setWarning(result.warning)
      }
      setShowAddForm(false)
      setSelectedSource(null)
      setSelectedTarget(null)
      await loadData()
    } catch (err) {
      setError('创建关系失败')
      console.error(err)
    }
  }

  const handleDeleteEdge = async (edgeId: number) => {
    if (!confirm('确定要删除此关系吗？')) return
    try {
      await api.deleteEdge(edgeId)
      await loadData()
    } catch (err) {
      setError('删除失败')
      console.error(err)
    }
  }

  const getNodeName = (id: number) => {
    return nodes.find((n) => n.id === id)?.name || `Node ${id}`
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">上下游关系管理</h2>
          <p className="text-gray-500 mt-1">可视化管理同级节点之间的上下游关系</p>
        </div>
        <div className="flex items-center gap-4">
          <select
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value={1}>一级行业</option>
            <option value={2}>二级行业</option>
            <option value={3}>三级行业</option>
          </select>
          <button
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            + 新增关系
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
          <button onClick={() => setError(null)} className="float-right">
            ✕
          </button>
        </div>
      )}

      {warning && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700">
          ⚠️ {warning}
          <button onClick={() => setWarning(null)} className="float-right">
            ✕
          </button>
        </div>
      )}

      {/* 新增关系弹窗 */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">新增上下游关系</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  上游节点
                </label>
                <select
                  value={selectedSource ?? ''}
                  onChange={(e) => setSelectedSource(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">请选择上游节点</option>
                  {nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-center text-gray-400">↓ 流向 ↓</div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  下游节点
                </label>
                <select
                  value={selectedTarget ?? ''}
                  onChange={(e) => setSelectedTarget(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">请选择下游节点</option>
                  {nodes
                    .filter((n) => n.id !== selectedSource)
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowAddForm(false)
                    setSelectedSource(null)
                    setSelectedTarget(null)
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleAddEdge}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  创建
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        {/* 图谱区域 */}
        <div className="col-span-2 bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 font-medium">
            关系图谱
          </div>
          <div ref={containerRef} className="h-96" />
        </div>

        {/* 边列表 */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 font-medium">
            现有关系 ({edges.length} 条)
          </div>
          <div className="max-h-96 overflow-auto">
            {edges.length === 0 ? (
              <div className="p-4 text-center text-gray-500">暂无关系</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {edges.map((edge) => (
                  <div
                    key={edge.id}
                    className="px-4 py-3 flex items-center justify-between hover:bg-gray-50"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-medium text-blue-600 truncate">
                          {getNodeName(edge.source_id)}
                        </span>
                        <span className="text-gray-400">→</span>
                        <span className="font-medium text-green-600 truncate">
                          {getNodeName(edge.target_id)}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteEdge(edge.id)}
                      className="ml-2 text-red-500 hover:text-red-700 text-sm"
                    >
                      删除
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 节点列表 */}
      <div className="mt-6 bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 font-medium">
          节点列表 ({nodes.length} 个)
        </div>
        <div className="p-4">
          {loading ? (
            <div className="text-center py-8 text-gray-500">加载中...</div>
          ) : nodes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              该层级暂无节点，请先在"行业节点管理"中添加
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-3">
              {nodes.map((node) => (
                <div
                  key={node.id}
                  className="px-3 py-2 bg-gray-50 rounded-lg text-sm text-gray-700"
                >
                  {node.name}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
