import { useEffect, useState } from 'react'
import type { IndustryNodeTree } from '../api/client'
import { api } from '../api/client'

interface Props {
  selectedId: number | null
  onSelect: (node: IndustryNodeTree) => void
}

// 左侧：行业选择区（逐级展开的树）
export default function IndustryTree({ selectedId, onSelect }: Props) {
  const [tree, setTree] = useState<IndustryNodeTree[]>([])

  useEffect(() => {
    api.getTree().then(setTree).catch(console.error)
  }, [])

  return (
    <div className="h-full overflow-auto border-r border-gray-200 bg-gray-50 p-3">
      <h2 className="mb-2 text-sm font-semibold text-gray-500">行业分类</h2>
      <ul>
        {tree.map((n) => (
          <TreeItem key={n.id} node={n} depth={0} selectedId={selectedId} onSelect={onSelect} />
        ))}
      </ul>
    </div>
  )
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

  return (
    <li>
      <div
        className={`flex cursor-pointer items-center rounded px-2 py-1 text-sm hover:bg-blue-50 ${
          selected ? 'bg-blue-100 font-medium text-blue-700' : 'text-gray-700'
        }`}
        style={{ paddingLeft: depth * 14 + 8 }}
        onClick={() => {
          if (hasChildren) setOpen(!open)
          onSelect(node)
        }}
      >
        {hasChildren ? <span className="mr-1 w-3">{open ? '▾' : '▸'}</span> : <span className="mr-1 w-3" />}
        {node.name}
      </div>
      {open && hasChildren && (
        <ul>
          {node.children.map((c) => (
            <TreeItem key={c.id} node={c} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} />
          ))}
        </ul>
      )}
    </li>
  )
}
