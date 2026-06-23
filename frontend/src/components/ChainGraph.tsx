import { useEffect, useRef } from 'react'
import { Graph } from '@antv/g6'
import type { GraphResponse } from '../api/client'

interface Props {
  data: GraphResponse | null
  selectedNodeId: number | null
  onNodeClick: (nodeId: number) => void
}

// 中间：产业链图谱展示区（AntV G6）。点击节点高亮并驱动右侧公司列表。
export default function ChainGraph({ data, selectedNodeId, onNodeClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const graphRef = useRef<Graph | null>(null)

  useEffect(() => {
    if (!containerRef.current || !data) return

    const graph = new Graph({
      container: containerRef.current,
      autoFit: 'view',
      data: {
        nodes: data.nodes.map((n) => ({
          id: String(n.id),
          data: { label: n.name },
          style: { labelText: n.name },
        })),
        edges: data.edges.map((e) => ({
          source: String(e.source_id),
          target: String(e.target_id),
        })),
      },
      node: {
        style: { size: 36, labelPlacement: 'center', labelFill: '#fff' },
        palette: { type: 'group', field: 'label' },
      },
      edge: { type: 'line', style: { endArrow: true } },
      layout: { type: 'dagre', rankdir: 'LR', nodesep: 20, ranksep: 60 },
      behaviors: ['zoom-canvas', 'drag-canvas', 'drag-element'],
    })

    graph.on('node:click', (evt) => {
      const id = (evt as { target?: { id?: string } }).target?.id
      if (id != null) onNodeClick(Number(id))
    })

    graph.render()
    graphRef.current = graph

    return () => {
      graph.destroy()
      graphRef.current = null
    }
  }, [data, onNodeClick])

  return (
    <div className="relative h-full bg-white">
      {!data && (
        <div className="flex h-full items-center justify-center text-gray-400">
          请选择左侧行业以查看产业链图谱
        </div>
      )}
      <div ref={containerRef} className="h-full w-full" data-selected={selectedNodeId} />
    </div>
  )
}
