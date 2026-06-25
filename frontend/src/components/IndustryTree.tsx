import { useEffect, useState } from 'react'
import { ChevronRight, ChevronDown } from 'lucide-react'
import type { IndustryNodeTree } from '../api/client'
import { api } from '../api/client'

interface Props {
  selectedId: number | null
  onSelect: (node: IndustryNodeTree) => void
}

// 层级颜色映射
const LEVEL_COLORS: Record<number, string> = {
  1: '#3B82F6', // 一级 - 蓝色
  2: '#10B981', // 二级 - 绿色
  3: '#F59E0B', // 三级 - 橙色
}

function TreeItem({
  node,
  depth,
  selectedId,
  onSelect,
}: {
  node: IndustryNodeTree
  depth: number
  selectedId: number | null
  onSelect: (node: IndustryNodeTree) => void
}) {
  const [open, setOpen] = useState(depth === 0)
  const hasChildren = node.children.length > 0
  const selected = node.id === selectedId
  const color = LEVEL_COLORS[node.level] || '#6B7280'

  return (
    <li>
      <div
        className={`flex items-center rounded cursor-pointer transition-all group`}
        style={{
          paddingLeft: depth * 12 + 8,
          paddingRight: 8,
          paddingTop: 8,
          paddingBottom: 8,
          background: selected ? 'rgba(37, 99, 235, 0.12)' : 'transparent',
          borderLeft: selected ? `2px solid ${color}` : '2px solid transparent',
          borderRadius: 6,
          marginBottom: 2,
        }}
        onClick={() => {
          if (hasChildren) setOpen(!open)
          onSelect(node)
        }}
        onMouseEnter={(e) => {
          if (!selected) {
            e.currentTarget.style.background = 'rgba(255,255,255,0.05)'
          }
        }}
        onMouseLeave={(e) => {
          if (!selected) {
            e.currentTarget.style.background = 'transparent'
          }
        }}
      >
        <span className="mr-1.5 flex items-center justify-center w-4" style={{ flexShrink: 0 }}>
          {hasChildren ? (
            open ? (
              <ChevronDown size={12} style={{ color: 'rgba(255,255,255,0.4)' }} />
            ) : (
              <ChevronRight size={12} style={{ color: 'rgba(255,255,255,0.4)' }} />
            )
          ) : (
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: color, opacity: 0.5 }}
            />
          )}
        </span>
        <div className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: color }} />
        <span
          className={`flex-1 truncate ${selected ? 'font-medium' : ''}`}
          style={{
            fontSize: 12,
            color: selected ? 'white' : 'rgba(255,255,255,0.7)',
          }}
        >
          {node.name}
        </span>
        {hasChildren && (
          <span
            className="ml-1.5 px-1.5 py-0.5 rounded-full"
            style={{
              fontSize: 9,
              background: 'rgba(255,255,255,0.08)',
              color: 'rgba(255,255,255,0.4)',
            }}
          >
            {node.children.length}
          </span>
        )}
      </div>
      {open && hasChildren && (
        <ul>
          {node.children.map((child) => (
            <TreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

export default function IndustryTree({ selectedId, onSelect }: Props) {
  const [tree, setTree] = useState<IndustryNodeTree[]>([])

  useEffect(() => {
    api.getTree().then(setTree).catch(console.error)
  }, [])

  return (
    <ul className="space-y-0.5">
      {tree.map((node) => (
        <TreeItem
          key={node.id}
          node={node}
          depth={0}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      ))}
    </ul>
  )
}
