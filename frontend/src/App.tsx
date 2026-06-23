import { useEffect, useState } from 'react'
import IndustryTree from './components/IndustryTree'
import ChainGraph from './components/ChainGraph'
import CompanyList from './components/CompanyList'
import type { GraphResponse, IndustryNodeTree } from './api/client'
import { api } from './api/client'

// 整体布局：左（行业选择）- 中（产业链图谱）- 右（公司列表）三栏。
export default function App() {
  const [selectedTreeNode, setSelectedTreeNode] = useState<IndustryNodeTree | null>(null)
  const [graph, setGraph] = useState<GraphResponse | null>(null)
  const [selectedGraphNodeId, setSelectedGraphNodeId] = useState<number | null>(null)
  const [selectedGraphNodeName, setSelectedGraphNodeName] = useState<string | null>(null)

  // 选中左侧行业 → 加载该层级图谱
  useEffect(() => {
    if (!selectedTreeNode) return
    api.getGraph(selectedTreeNode.level).then(setGraph).catch(console.error)
    setSelectedGraphNodeId(null)
    setSelectedGraphNodeName(null)
  }, [selectedTreeNode])

  const handleGraphNodeClick = (nodeId: number) => {
    setSelectedGraphNodeId(nodeId)
    const found = graph?.nodes.find((n) => n.id === nodeId)
    setSelectedGraphNodeName(found?.name ?? null)
  }

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-gray-200 bg-white px-4 py-2 text-base font-semibold text-gray-800">
        产业链图谱
      </header>
      <div className="grid flex-1 overflow-hidden" style={{ gridTemplateColumns: '240px 1fr 360px' }}>
        <IndustryTree selectedId={selectedTreeNode?.id ?? null} onSelect={setSelectedTreeNode} />
        <ChainGraph
          data={graph}
          selectedNodeId={selectedGraphNodeId}
          onNodeClick={handleGraphNodeClick}
        />
        <CompanyList nodeId={selectedGraphNodeId} nodeName={selectedGraphNodeName} />
      </div>
    </div>
  )
}
