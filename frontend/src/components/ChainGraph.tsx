import { useState, useRef, useEffect, useCallback } from 'react'
import type { GraphResponse } from '../api/client'

interface Props {
  data: GraphResponse | null
  selectedNodeId: number | null
  onNodeClick: (nodeId: number) => void
  onNodeDoubleClick?: (nodeId: number) => void
}

const NODE_W = 168
const NODE_H = 58

// 节点配色（匹配原型）
const getNodeColor = (name: string) => {
  if (name.includes('材料') || name.includes('原材料')) return '#3B82F6'
  if (name.includes('电池') || name.includes('制造')) return '#EF4444'
  if (name.includes('封测') || name.includes('集成')) return '#10B981'
  if (name.includes('回收') || name.includes('后市场')) return '#F59E0B'
  if (name.includes('新能源') || name.includes('动力')) return '#3B82F6'
  if (name.includes('半导体') || name.includes('芯片')) return '#8B5CF6'
  if (name.includes('设计')) return '#EC4899'
  return '#6366F1'
}

// 贝塞尔曲线路径（横向）
function arrowPath(from: any, to: any): string {
  const fx = from.x + NODE_W
  const fy = from.y + NODE_H / 2
  const tx = to.x
  const ty = to.y + NODE_H / 2
  const cx = (fx + tx) / 2
  return `M${fx},${fy} C${cx},${fy} ${cx},${ty} ${tx},${ty}`
}

// 拓扑排序自动布局
function autoLayout(nodes: any[], edges: any[]) {
  const adj: Record<number, number[]> = {}
  const inDeg: Record<number, number> = {}
  nodes.forEach(n => { adj[n.id] = []; inDeg[n.id] = 0 })
  edges.forEach(c => { adj[c.source_id].push(c.target_id); inDeg[c.target_id] = (inDeg[c.target_id] || 0) + 1 })
  const layers: number[][] = []
  let queue = nodes.filter(n => !inDeg[n.id]).map(n => n.id)
  const visited = new Set<number>()
  while (queue.length) {
    layers.push([...queue])
    const next: number[] = []
    queue.forEach(id => {
      visited.add(id)
      adj[id].forEach(ch => { inDeg[ch]--; if (!inDeg[ch]) next.push(ch) })
    })
    queue = next
  }
  nodes.forEach(n => { if (!visited.has(n.id)) layers.push([n.id]) })
  const canvasH = 600
  const posMap: Record<number, { x: number; y: number }> = {}
  layers.forEach((layer, li) => {
    const totalH = layer.length * NODE_H + (layer.length - 1) * 80
    const startY = Math.max(40, (canvasH - totalH) / 2)
    layer.forEach((id, i) => { posMap[id] = { x: 60 + li * 240, y: startY + i * (NODE_H + 80) } })
  })
  return posMap
}

export default function ChainGraph({ data, selectedNodeId, onNodeClick, onNodeDoubleClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ id: number; ox: number; oy: number; mx: number; my: number } | null>(null)
  const panRef = useRef<{ ox: number; oy: number; mx: number; my: number } | null>(null)

  const [positions, setPositions] = useState<Record<number, { x: number; y: number }>>({})
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [scale, setScale] = useState(1)

  // 初始化布局
  useEffect(() => {
    if (!data) return
    const posMap = autoLayout(data.nodes, data.edges)
    setPositions(posMap)
  }, [data])

  // 节点拖拽
  const handleNodeMouseDown = useCallback((e: React.MouseEvent, id: number) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    onNodeClick(id)
    const pos = positions[id]
    if (!pos) return
    dragRef.current = { id, ox: pos.x, oy: pos.y, mx: e.clientX, my: e.clientY }
  }, [positions, onNodeClick])

  // 画布平移
  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return
    if ((e.target as HTMLElement).closest('.graph-node')) return
    panRef.current = { ox: pan.x, oy: pan.y, mx: e.clientX, my: e.clientY }
  }, [pan])

  // 鼠标移动处理
  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (dragRef.current) {
        const { id, ox, oy, mx, my } = dragRef.current
        setPositions(p => ({
          ...p,
          [id]: { x: Math.max(0, ox + (e.clientX - mx) / scale), y: Math.max(0, oy + (e.clientY - my) / scale) }
        }))
      }
      if (panRef.current) {
        const { ox, oy, mx, my } = panRef.current
        setPan({ x: ox + e.clientX - mx, y: oy + e.clientY - my })
      }
    }
    const up = () => {
      dragRef.current = null
      panRef.current = null
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
    }
  }, [scale])

  // 缩放
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    setScale(s => Math.max(0.3, Math.min(2, s * delta)))
  }, [])

  if (!data) return null

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative overflow-hidden"
      style={{ cursor: panRef.current ? 'grabbing' : 'grab' }}
      onMouseDown={handleCanvasMouseDown}
      onWheel={handleWheel}
    >
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          transformOrigin: '0 0',
          width: '100%',
          height: '100%',
        }}
      >
        {/* SVG 连线层 */}
        <svg className="absolute inset-0 w-full h-full" style={{ pointerEvents: 'none', zIndex: 1 }}>
          <defs>
            <marker id="arrowhead" markerWidth="7" markerHeight="5" refX="7" refY="2.5" orient="auto">
              <polygon points="0 0,7 2.5,0 5" fill="#94A3B8" />
            </marker>
          </defs>
          {data.edges.map(conn => {
            const from = data.nodes.find(n => n.id === conn.source_id)
            const to = data.nodes.find(n => n.id === conn.target_id)
            if (!from || !to || !positions[from.id] || !positions[to.id]) return null
            const fromPos = { ...positions[from.id], label: from.name }
            const toPos = { ...positions[to.id], label: to.name }
            return (
              <path
                key={conn.id}
                d={arrowPath(fromPos, toPos)}
                fill="none"
                stroke="#94A3B8"
                strokeWidth={1.5}
                markerEnd="url(#arrowhead)"
                opacity={0.75}
              />
            )
          })}
        </svg>

        {/* 节点层 */}
        {data.nodes.map(node => {
          const isSel = selectedNodeId === node.id
          const color = getNodeColor(node.name)
          const pos = positions[node.id]
          if (!pos) return null

          return (
            <div
              key={node.id}
              className="graph-node absolute rounded-lg select-none"
              style={{
                left: pos.x,
                top: pos.y,
                width: NODE_W,
                height: NODE_H,
                zIndex: isSel ? 10 : 2,
                background: 'white',
                border: `2px solid ${isSel ? '#2563EB' : 'transparent'}`,
                boxShadow: isSel
                  ? '0 0 0 3px rgba(37,99,235,0.15),0 4px 16px rgba(0,0,0,0.12)'
                  : '0 1px 4px rgba(0,0,0,0.08)',
                cursor: dragRef.current?.id === node.id ? 'grabbing' : 'grab',
                transition: 'border-color 0.12s, box-shadow 0.12s',
              }}
              onMouseDown={e => handleNodeMouseDown(e, node.id)}
              onClick={e => { e.stopPropagation(); onNodeClick(node.id) }}
              onDoubleClick={e => { e.stopPropagation(); onNodeDoubleClick?.(node.id) }}
              onMouseEnter={e => { if (!isSel) (e.currentTarget as HTMLElement).style.borderColor = '#CBD5E1' }}
              onMouseLeave={e => { if (!isSel) (e.currentTarget as HTMLElement).style.borderColor = 'transparent' }}
            >
              <div className="flex items-center h-full px-3 gap-2.5">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate" style={{ fontSize: 12, color: '#1E293B' }}>{node.name}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* 缩放控制 */}
      <div
        className="absolute bottom-4 right-4 flex items-center gap-2 px-3 py-2 rounded-lg"
        style={{ background: 'white', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', zIndex: 50 }}
      >
        <button
          onClick={() => setScale(s => Math.max(0.3, s - 0.1))}
          className="w-6 h-6 flex items-center justify-center rounded text-gray-500 hover:bg-gray-100"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="2" y1="6" x2="10" y2="6" />
          </svg>
        </button>
        <span style={{ fontSize: 11, color: '#64748B', minWidth: 36, textAlign: 'center' }}>
          {Math.round(scale * 100)}%
        </span>
        <button
          onClick={() => setScale(s => Math.min(2, s + 0.1))}
          className="w-6 h-6 flex items-center justify-center rounded text-gray-500 hover:bg-gray-100"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="2" y1="6" x2="10" y2="6" />
            <line x1="6" y1="2" x2="6" y2="10" />
          </svg>
        </button>
        <div className="w-px h-4 bg-gray-200 mx-1" />
        <button
          onClick={() => { setScale(1); setPan({ x: 0, y: 0 }) }}
          className="px-2 py-1 rounded text-xs text-gray-500 hover:bg-gray-100"
        >
          重置
        </button>
      </div>
    </div>
  )
}
