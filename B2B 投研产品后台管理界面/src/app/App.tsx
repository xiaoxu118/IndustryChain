import { useState, useRef, useCallback, useEffect } from "react";
import {
  Undo2, Redo2, LayoutGrid, AlertTriangle, ImageDown, Upload,
  X, ChevronRight, Tag, Plus, GitBranch, Zap, Building2, TrendingUp, TrendingDown, Minus
} from "lucide-react";

// ── Company data per node type ────────────────────────────────────────────────
type Company = {
  name: string;
  ticker: string;
  exchange: string;
  role: string;
  mktcap: string;
  change: number; // % daily change
};

const COMPANIES: Record<string, Company[]> = {
  "正极材料": [
    { name: "容百科技",   ticker: "688005", exchange: "SH", role: "三元正极龙头",     mktcap: "152亿", change: +1.24 },
    { name: "当升科技",   ticker: "300073", exchange: "SZ", role: "NCM高镍正极",       mktcap: "108亿", change: -0.87 },
    { name: "湖南裕能",   ticker: "301358", exchange: "SZ", role: "磷酸铁锂专业厂",   mktcap: "86亿",  change: +2.31 },
    { name: "德方纳米",   ticker: "300769", exchange: "SZ", role: "LFP纳米化",         mktcap: "64亿",  change: -1.54 },
    { name: "振华新材",   ticker: "688707", exchange: "SH", role: "高镍三元材料",      mktcap: "58亿",  change: +0.32 },
  ],
  "负极材料": [
    { name: "璞泰来",     ticker: "603659", exchange: "SH", role: "天然石墨一体化",   mktcap: "241亿", change: +0.66 },
    { name: "贝特瑞",     ticker: "835185", exchange: "BJ", role: "硅碳负极领军",      mktcap: "189亿", change: +1.88 },
    { name: "杉杉股份",   ticker: "600884", exchange: "SH", role: "人造石墨龙头",      mktcap: "134亿", change: -0.41 },
    { name: "中科电气",   ticker: "300035", exchange: "SZ", role: "石墨化加工",         mktcap: "72亿",  change: +0.15 },
  ],
  "电解液": [
    { name: "天赐材料",   ticker: "002709", exchange: "SZ", role: "电解液一体化龙头", mktcap: "312亿", change: +1.07 },
    { name: "新宙邦",     ticker: "300037", exchange: "SZ", role: "电解液添加剂",       mktcap: "178亿", change: -0.29 },
    { name: "石大胜华",   ticker: "603026", exchange: "SH", role: "溶剂碳酸酯",         mktcap: "97亿",  change: +2.14 },
    { name: "瑞泰新材",   ticker: "301238", exchange: "SZ", role: "锂盐+溶剂",          mktcap: "43亿",  change: -1.21 },
  ],
  "隔膜": [
    { name: "恩捷股份",   ticker: "002812", exchange: "SZ", role: "湿法隔膜全球第一", mktcap: "486亿", change: +0.94 },
    { name: "星源材质",   ticker: "300568", exchange: "SZ", role: "干法+湿法双线",     mktcap: "87亿",  change: -0.56 },
    { name: "中材科技",   ticker: "002080", exchange: "SZ", role: "干法隔膜",           mktcap: "74亿",  change: +0.43 },
    { name: "沧州明珠",   ticker: "002108", exchange: "SZ", role: "PE基膜",             mktcap: "52亿",  change: -0.18 },
  ],
  "铜箔/铝箔": [
    { name: "诺德股份",   ticker: "600110", exchange: "SH", role: "锂电铜箔龙头",      mktcap: "132亿", change: +1.54 },
    { name: "德福科技",   ticker: "未上市",  exchange: "——", role: "高端电解铜箔",      mktcap: "——",    change: 0 },
    { name: "嘉元科技",   ticker: "688388", exchange: "SH", role: "极薄铜箔",           mktcap: "78亿",  change: +0.72 },
  ],
  "电池制造": [
    { name: "宁德时代",   ticker: "300750", exchange: "SZ", role: "全球动力电池No.1",  mktcap: "8740亿", change: +0.38 },
    { name: "比亚迪",     ticker: "002594", exchange: "SZ", role: "刀片电池垂直整合",  mktcap: "6820亿", change: -0.12 },
    { name: "亿纬锂能",   ticker: "300014", exchange: "SZ", role: "大圆柱+方形",        mktcap: "1024亿", change: +1.43 },
    { name: "国轩高科",   ticker: "002074", exchange: "SZ", role: "LFP专注者",          mktcap: "312亿",  change: +0.87 },
    { name: "中创新航",   ticker: "3931",   exchange: "HK", role: "二线方形电池",       mktcap: "228亿",  change: -0.64 },
  ],
  "BMS系统": [
    { name: "科列技术",   ticker: "未上市",  exchange: "——", role: "独立BMS供应商",    mktcap: "——",    change: 0 },
    { name: "均胜电子",   ticker: "600699", exchange: "SH", role: "汽车电子BMS",        mktcap: "187亿", change: +0.56 },
    { name: "宁德时代",   ticker: "300750", exchange: "SZ", role: "自研BMS集成",        mktcap: "8740亿", change: +0.38 },
    { name: "派能科技",   ticker: "688063", exchange: "SH", role: "储能BMS",            mktcap: "94亿",  change: -1.02 },
  ],
  "热管理": [
    { name: "三花智控",   ticker: "002050", exchange: "SZ", role: "热管理阀件龙头",    mktcap: "624亿", change: +0.91 },
    { name: "银轮股份",   ticker: "002126", exchange: "SZ", role: "冷却板热交换",       mktcap: "143亿", change: +1.27 },
    { name: "拓普集团",   ticker: "601689", exchange: "SH", role: "热管理系统集成",    mktcap: "386亿", change: -0.34 },
    { name: "华域汽车",   ticker: "600741", exchange: "SH", role: "整车热管理",         mktcap: "298亿", change: +0.08 },
  ],
  "封装测试": [
    { name: "科博达",     ticker: "603786", exchange: "SH", role: "模组Pack方案",      mktcap: "62亿",  change: +0.44 },
    { name: "联赢激光",   ticker: "688518", exchange: "SH", role: "激光焊接设备",       mktcap: "87亿",  change: +2.07 },
    { name: "先导智能",   ticker: "300450", exchange: "SZ", role: "化成分容测试设备",  mktcap: "214亿", change: -0.33 },
    { name: "杭可科技",   ticker: "688006", exchange: "SH", role: "Pack线设备",         mktcap: "58亿",  change: +0.67 },
  ],
  "整车集成": [
    { name: "比亚迪",     ticker: "002594", exchange: "SZ", role: "新能源乘用车龙头",  mktcap: "6820亿", change: -0.12 },
    { name: "理想汽车",   ticker: "2015",   exchange: "HK", role: "增程式EREV",         mktcap: "1840亿", change: +1.54 },
    { name: "蔚来",       ticker: "NIO",    exchange: "NY", role: "换电模式",           mktcap: "1023亿", change: -2.14 },
    { name: "小鹏汽车",   ticker: "XPEV",   exchange: "NY", role: "智驾+纯电",          mktcap: "742亿",  change: +0.88 },
    { name: "广汽埃安",   ticker: "未上市",  exchange: "——", role: "合资转型纯电",      mktcap: "——",    change: 0 },
  ],
  "梯次利用": [
    { name: "格林美",     ticker: "002340", exchange: "SZ", role: "退役电池综合利用",  mktcap: "187亿", change: +1.32 },
    { name: "南都电源",   ticker: "300068", exchange: "SZ", role: "梯次储能系统",       mktcap: "64亿",  change: -0.54 },
    { name: "骆驼股份",   ticker: "601311", exchange: "SH", role: "梯次铅酸+锂电",     mktcap: "43亿",  change: +0.19 },
  ],
  "回收再生": [
    { name: "格林美",     ticker: "002340", exchange: "SZ", role: "湿法冶金全流程",    mktcap: "187亿", change: +1.32 },
    { name: "天奇股份",   ticker: "002009", exchange: "SZ", role: "回收拆解设备",       mktcap: "58亿",  change: +0.76 },
    { name: "华友钴业",   ticker: "603799", exchange: "SH", role: "钴锂镍再生提纯",    mktcap: "324亿", change: -0.88 },
    { name: "赣锋锂业",   ticker: "002460", exchange: "SZ", role: "锂盐回收闭环",       mktcap: "612亿", change: +0.43 },
  ],
};

// ── Node templates ─────────────────────────────────────────────────────────────
const NODE_TEMPLATES = [
  { type: "正极材料", color: "#3B82F6", category: "原材料" },
  { type: "负极材料", color: "#8B5CF6", category: "原材料" },
  { type: "电解液",   color: "#10B981", category: "原材料" },
  { type: "隔膜",     color: "#F59E0B", category: "原材料" },
  { type: "铜箔/铝箔",color: "#EC4899", category: "原材料" },
  { type: "电池制造", color: "#EF4444", category: "制造" },
  { type: "BMS系统",  color: "#06B6D4", category: "制造" },
  { type: "热管理",   color: "#F97316", category: "制造" },
  { type: "封装测试", color: "#6366F1", category: "集成" },
  { type: "整车集成", color: "#84CC16", category: "集成" },
  { type: "梯次利用", color: "#A78BFA", category: "后市场" },
  { type: "回收再生", color: "#14B8A6", category: "后市场" },
];

type NodeData = {
  id: string;
  type: string;
  x: number;
  y: number;
  label: string;
  tags: string[];
  description: string;
};

type Connection = { id: string; from: string; to: string };
type HistoryEntry = { nodes: NodeData[]; connections: Connection[] };

const NODE_W = 168;
const NODE_H = 58;

const INITIAL_NODES: NodeData[] = [
  { id: "n1", type: "正极材料", x: 60,  y: 120, label: "正极材料", tags: ["NCM", "LFP", "NCA"], description: "锂电池正极材料，三元锂与磷酸铁锂为主流技术路线，决定能量密度与安全性。" },
  { id: "n2", type: "负极材料", x: 60,  y: 220, label: "负极材料", tags: ["石墨", "硅碳"],       description: "石墨为主流，硅碳负极作为下一代技术路线，能量密度提升约20%。" },
  { id: "n3", type: "电解液",   x: 60,  y: 320, label: "电解液",   tags: ["液态", "固态"],       description: "锂盐+有机溶剂+添加剂体系，固态电解质为趋势方向。" },
  { id: "n4", type: "隔膜",     x: 60,  y: 420, label: "隔膜",     tags: ["PE", "涂覆"],         description: "隔离正负极，允许锂离子通过，防止短路，厚度趋势向薄化发展。" },
  { id: "n5", type: "电池制造", x: 320, y: 270, label: "电池制造", tags: ["方形", "圆柱", "软包"],description: "极片制造、卷绕/叠片、注液、化成分容，良率控制是核心竞争力。" },
  { id: "n6", type: "封装测试", x: 580, y: 270, label: "封装测试", tags: ["模组", "Pack", "OCV"],description: "模组Pack封装，BMS集成，出厂检测，含循环寿命、安全性验证。" },
  { id: "n7", type: "整车集成", x: 840, y: 270, label: "整车集成", tags: ["乘用车", "商用车"],   description: "动力电池系统与整车热管理、高压系统、底盘结构深度集成。" },
];

const INITIAL_CONNECTIONS: Connection[] = [
  { id: "c1", from: "n1", to: "n5" },
  { id: "c2", from: "n2", to: "n5" },
  { id: "c3", from: "n3", to: "n5" },
  { id: "c4", from: "n4", to: "n5" },
  { id: "c5", from: "n5", to: "n6" },
  { id: "c6", from: "n6", to: "n7" },
];

function getNodeColor(type: string) {
  return NODE_TEMPLATES.find(t => t.type === type)?.color ?? "#6B7280";
}

function arrowPath(from: NodeData, to: NodeData): string {
  const fx = from.x + NODE_W, fy = from.y + NODE_H / 2;
  const tx = to.x,            ty = to.y + NODE_H / 2;
  const cx = (fx + tx) / 2;
  return `M${fx},${fy} C${cx},${fy} ${cx},${ty} ${tx},${ty}`;
}

function groupByCategory(templates: typeof NODE_TEMPLATES) {
  const map: Record<string, typeof NODE_TEMPLATES> = {};
  templates.forEach(t => { (map[t.category] ??= []).push(t); });
  return map;
}

function ChangeChip({ v }: { v: number }) {
  if (v === 0) return <span style={{ color: "#94A3B8", fontSize: 10 }}>——</span>;
  const up = v > 0;
  return (
    <span className="flex items-center gap-0.5" style={{ color: up ? "#16A34A" : "#DC2626", fontSize: 10 }}>
      {up ? <TrendingUp size={9} /> : <TrendingDown size={9} />}
      {up ? "+" : ""}{v.toFixed(2)}%
    </span>
  );
}

export default function App() {
  const [nodes, setNodes] = useState<NodeData[]>(INITIAL_NODES);
  const [connections, setConnections] = useState<Connection[]>(INITIAL_CONNECTIONS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingNode, setEditingNode] = useState<NodeData | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [future, setFuture] = useState<HistoryEntry[]>([]);
  const [draggingTemplate, setDraggingTemplate] = useState<string | null>(null);
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null);
  const [cycleNodes, setCycleNodes] = useState<Set<string>>(new Set());
  const [cycleMsg, setCycleMsg] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [published, setPublished] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; ox: number; oy: number; mx: number; my: number } | null>(null);
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;

  const selectedNode = nodes.find(n => n.id === selectedId) ?? null;
  const relatedCompanies = selectedNode ? (COMPANIES[selectedNode.type] ?? []) : [];
  const rightPanelOpen = !!editingNode || (!!selectedId && !editingNode);

  const pushHistory = useCallback((n: NodeData[], c: Connection[]) => {
    setHistory(h => [...h.slice(-40), { nodes: n, connections: c }]);
    setFuture([]);
  }, []);

  const undo = () => {
    setHistory(h => {
      if (!h.length) return h;
      const prev = h[h.length - 1];
      setFuture(f => [{ nodes, connections }, ...f]);
      setNodes(prev.nodes); setConnections(prev.connections);
      return h.slice(0, -1);
    });
  };
  const redo = () => {
    setFuture(f => {
      if (!f.length) return f;
      const next = f[0];
      pushHistory(nodes, connections);
      setNodes(next.nodes); setConnections(next.connections);
      return f.slice(1);
    });
  };

  const handleNodeMouseDown = (e: React.MouseEvent, id: string) => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    setSelectedId(id);
    const node = nodesRef.current.find(n => n.id === id)!;
    dragRef.current = { id, ox: node.x, oy: node.y, mx: e.clientX, my: e.clientY };
  };

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (!dragRef.current) return;
      const { id, ox, oy, mx, my } = dragRef.current;
      setNodes(ns => ns.map(n => n.id === id ? { ...n, x: Math.max(0, ox + e.clientX - mx), y: Math.max(0, oy + e.clientY - my) } : n));
    };
    const up = (e: MouseEvent) => {
      if (dragRef.current) {
        const { ox, oy, mx, my } = dragRef.current;
        if (Math.abs(e.clientX - mx) > 3 || Math.abs(e.clientY - my) > 3) pushHistory(nodesRef.current, connections);
        dragRef.current = null;
      }
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
  }, [connections, pushHistory]);

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!draggingTemplate || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const newNode: NodeData = {
      id: `n${Date.now()}`, type: draggingTemplate,
      x: Math.max(0, e.clientX - rect.left - NODE_W / 2),
      y: Math.max(0, e.clientY - rect.top  - NODE_H / 2),
      label: draggingTemplate, tags: [], description: "",
    };
    pushHistory(nodes, connections);
    setNodes(ns => [...ns, newNode]);
    setDraggingTemplate(null);
  };

  const handleNodeClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (e.shiftKey) {
      if (!connectingFrom) { setConnectingFrom(id); }
      else if (connectingFrom !== id) {
        if (!connections.some(c => c.from === connectingFrom && c.to === id)) {
          pushHistory(nodes, connections);
          setConnections(cs => [...cs, { id: `c${Date.now()}`, from: connectingFrom, to: id }]);
        }
        setConnectingFrom(null);
      }
    } else {
      setConnectingFrom(null);
      setSelectedId(id);
    }
  };

  const autoLayout = () => {
    const adj: Record<string, string[]> = {};
    const inDeg: Record<string, number> = {};
    nodes.forEach(n => { adj[n.id] = []; inDeg[n.id] = 0; });
    connections.forEach(c => { adj[c.from].push(c.to); inDeg[c.to] = (inDeg[c.to] || 0) + 1; });
    const layers: string[][] = [];
    let queue = nodes.filter(n => !inDeg[n.id]).map(n => n.id);
    const visited = new Set<string>();
    while (queue.length) {
      layers.push([...queue]);
      const next: string[] = [];
      queue.forEach(id => { visited.add(id); adj[id].forEach(ch => { inDeg[ch]--; if (!inDeg[ch]) next.push(ch); }); });
      queue = next;
    }
    nodes.forEach(n => { if (!visited.has(n.id)) layers.push([n.id]); });
    const canvasH = canvasRef.current?.offsetHeight ?? 600;
    const posMap: Record<string, { x: number; y: number }> = {};
    layers.forEach((layer, li) => {
      const totalH = layer.length * NODE_H + (layer.length - 1) * 80;
      const startY = Math.max(40, (canvasH - totalH) / 2);
      layer.forEach((id, i) => { posMap[id] = { x: 60 + li * 240, y: startY + i * (NODE_H + 80) }; });
    });
    pushHistory(nodes, connections);
    setNodes(ns => ns.map(n => ({ ...n, ...(posMap[n.id] ?? {}) })));
  };

  const detectCycles = () => {
    const adj: Record<string, string[]> = {};
    nodes.forEach(n => { adj[n.id] = []; });
    connections.forEach(c => adj[c.from].push(c.to));
    const color: Record<string, 0 | 1 | 2> = {};
    const inCycle = new Set<string>();
    const dfs = (id: string, path: string[]) => {
      color[id] = 1;
      for (const nb of adj[id]) {
        if (color[nb] === 1) { path.slice(path.indexOf(nb)).forEach(n => inCycle.add(n)); inCycle.add(nb); }
        else if (!color[nb]) dfs(nb, [...path, nb]);
      }
      color[id] = 2;
    };
    nodes.forEach(n => { if (!color[n.id]) dfs(n.id, [n.id]); });
    setCycleNodes(inCycle);
    setCycleMsg(inCycle.size > 0 ? `检测到环路，涉及 ${inCycle.size} 个节点` : "未检测到环路，结构正常 ✓");
    setTimeout(() => { setCycleNodes(new Set()); setCycleMsg(""); }, 4000);
  };

  const saveEdit = () => {
    if (!editingNode) return;
    pushHistory(nodes, connections);
    setNodes(ns => ns.map(n => n.id === editingNode.id ? { ...editingNode } : n));
    setTagInput(""); setEditingNode(null);
  };

  const deleteNode = (id: string) => {
    pushHistory(nodes, connections);
    setNodes(ns => ns.filter(n => n.id !== id));
    setConnections(cs => cs.filter(c => c.from !== id && c.to !== id));
    if (selectedId === id) setSelectedId(null);
    setEditingNode(null);
  };

  const addTag = () => {
    if (!editingNode) return;
    const val = tagInput.trim();
    if (val && !editingNode.tags.includes(val)) setEditingNode({ ...editingNode, tags: [...editingNode.tags, val] });
    setTagInput("");
  };

  const grouped = groupByCategory(NODE_TEMPLATES);

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* ── Toolbar (taller: 52px) ───────────────────────────────────────────── */}
      <header className="flex items-center gap-1.5 px-5 shrink-0 z-30 border-b"
        style={{ height: 52, background: "#1a1d26", borderColor: "rgba(255,255,255,0.08)" }}>

        <div className="flex items-center gap-2.5 mr-3">
          <GitBranch size={15} className="text-blue-400" />
          <span className="text-white font-semibold" style={{ fontSize: 13 }}>动力电池产业链</span>
          <span className="px-1.5 py-0.5 rounded" style={{ background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.45)", fontSize: 11 }}>v2.4</span>
        </div>

        <div className="h-5 w-px mx-1.5" style={{ background: "rgba(255,255,255,0.1)" }} />

        {[
          { icon: Undo2,  label: "撤销", action: undo, disabled: !history.length },
          { icon: Redo2,  label: "重做", action: redo, disabled: !future.length },
        ].map(({ icon: Icon, label, action, disabled }) => (
          <button key={label} onClick={action} disabled={disabled}
            className="flex items-center gap-1.5 px-3 py-2 rounded transition-colors disabled:opacity-25 disabled:cursor-not-allowed"
            style={{ color: "rgba(255,255,255,0.55)", fontSize: 12 }}
            onMouseEnter={e => !disabled && Object.assign((e.currentTarget as HTMLElement).style, { color: "white", background: "rgba(255,255,255,0.09)" })}
            onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, { color: "rgba(255,255,255,0.55)", background: "" })}
          >
            <Icon size={13} /> {label}
          </button>
        ))}

        <div className="h-5 w-px mx-1.5" style={{ background: "rgba(255,255,255,0.1)" }} />

        {[
          { icon: LayoutGrid,    label: "自动布局", action: autoLayout },
          { icon: AlertTriangle, label: "检测环路", action: detectCycles },
          { icon: ImageDown,     label: "导出图片", action: () => {} },
        ].map(({ icon: Icon, label, action }) => (
          <button key={label} onClick={action}
            className="flex items-center gap-1.5 px-3 py-2 rounded transition-colors"
            style={{ color: "rgba(255,255,255,0.55)", fontSize: 12 }}
            onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, { color: "white", background: "rgba(255,255,255,0.09)" })}
            onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, { color: "rgba(255,255,255,0.55)", background: "" })}
          >
            <Icon size={13} /> {label}
          </button>
        ))}

        <div className="flex-1" />

        {cycleMsg && (
          <span className="text-xs px-3 py-1.5 rounded-full mr-2"
            style={{ background: cycleNodes.size > 0 ? "rgba(239,68,68,0.15)" : "rgba(16,185,129,0.15)", color: cycleNodes.size > 0 ? "#F87171" : "#34D399", fontSize: 11 }}>
            {cycleMsg}
          </span>
        )}
        {connectingFrom && (
          <span className="px-3 py-1.5 rounded-full mr-2 animate-pulse"
            style={{ background: "rgba(234,179,8,0.12)", color: "#FCD34D", fontSize: 11 }}>
            Shift + 点击目标节点以连线
          </span>
        )}

        <button onClick={() => setPublished(p => !p)}
          className="flex items-center gap-2 px-4 py-2 rounded font-semibold transition-all"
          style={{ background: published ? "#059669" : "#2563EB", color: "white", fontSize: 12 }}
          onMouseEnter={e => !published && ((e.currentTarget as HTMLElement).style.background = "#1D4ED8")}
          onMouseLeave={e => !published && ((e.currentTarget as HTMLElement).style.background = "#2563EB")}
        >
          {published ? <><Zap size={13} /> 已发布 v2.5</> : <><Upload size={13} /> 发布为新版本</>}
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">

        {/* ── Left Panel (wider: 220px) ────────────────────────────────────── */}
        <aside className="shrink-0 flex flex-col overflow-y-auto z-20 border-r"
          style={{ width: 220, background: "#12151e", borderColor: "rgba(255,255,255,0.07)" }}>

          <div className="px-5 pt-5 pb-3">
            <p className="font-semibold tracking-widest uppercase" style={{ fontSize: 10, color: "rgba(255,255,255,0.25)" }}>节点模板</p>
            <p className="mt-0.5" style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>拖拽至画布添加</p>
          </div>

          <div className="px-3 pb-4 flex flex-col gap-4">
            {Object.entries(grouped).map(([cat, items]) => (
              <div key={cat}>
                <p className="px-2 pb-1.5 font-semibold tracking-wider uppercase"
                  style={{ fontSize: 9, color: "rgba(255,255,255,0.2)" }}>{cat}</p>
                {items.map(({ type, color }) => (
                  <div key={type} draggable
                    onDragStart={() => setDraggingTemplate(type)}
                    onDragEnd={() => setDraggingTemplate(null)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded mb-1 cursor-grab active:cursor-grabbing transition-all"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.05)" }}
                    onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, { background: "rgba(255,255,255,0.09)", borderColor: "rgba(255,255,255,0.12)" })}
                    onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, { background: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.05)" })}
                  >
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                    <span className="flex-1 truncate" style={{ fontSize: 12, color: "rgba(255,255,255,0.75)" }}>{type}</span>
                    <ChevronRight size={10} style={{ color: "rgba(255,255,255,0.2)", flexShrink: 0 }} />
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="mt-auto px-5 py-4 border-t" style={{ borderColor: "rgba(255,255,255,0.07)" }}>
            <p style={{ fontSize: 10, color: "rgba(255,255,255,0.2)", lineHeight: 1.7 }}>
              Shift + 点击两节点<br />建立连接关系
            </p>
          </div>
        </aside>

        {/* ── Canvas ───────────────────────────────────────────────────────── */}
        <main ref={canvasRef} className="flex-1 relative overflow-hidden"
          style={{
            background: "#F4F5F8",
            backgroundImage: "linear-gradient(rgba(0,0,0,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.055) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
          onDragOver={e => e.preventDefault()}
          onDrop={handleCanvasDrop}
          onClick={() => { setSelectedId(null); setConnectingFrom(null); }}
        >
          {/* Arrows */}
          <svg className="absolute inset-0 w-full h-full" style={{ pointerEvents: "none", zIndex: 1 }}>
            <defs>
              <marker id="ah"       markerWidth="7" markerHeight="5" refX="7" refY="2.5" orient="auto"><polygon points="0 0,7 2.5,0 5" fill="#94A3B8" /></marker>
              <marker id="ah-cycle" markerWidth="7" markerHeight="5" refX="7" refY="2.5" orient="auto"><polygon points="0 0,7 2.5,0 5" fill="#F87171" /></marker>
            </defs>
            {connections.map(conn => {
              const from = nodes.find(n => n.id === conn.from);
              const to   = nodes.find(n => n.id === conn.to);
              if (!from || !to) return null;
              const isCycle = cycleNodes.has(conn.from) && cycleNodes.has(conn.to);
              return (
                <path key={conn.id} d={arrowPath(from, to)} fill="none"
                  stroke={isCycle ? "#F87171" : "#94A3B8"}
                  strokeWidth={isCycle ? 2 : 1.5}
                  strokeDasharray={isCycle ? "6 3" : undefined}
                  markerEnd={isCycle ? "url(#ah-cycle)" : "url(#ah)"}
                  opacity={0.75}
                />
              );
            })}
          </svg>

          {/* Nodes */}
          {nodes.map(node => {
            const isSel     = selectedId === node.id;
            const isConFrom = connectingFrom === node.id;
            const isCycle   = cycleNodes.has(node.id);
            const color     = getNodeColor(node.type);
            return (
              <div key={node.id} className="absolute rounded-lg select-none"
                style={{
                  left: node.x, top: node.y, width: NODE_W, height: NODE_H,
                  zIndex: isSel ? 10 : 2,
                  background: "white",
                  border: `2px solid ${isCycle ? "#F87171" : isSel || isConFrom ? "#2563EB" : "transparent"}`,
                  boxShadow: isSel || isConFrom
                    ? "0 0 0 3px rgba(37,99,235,0.15),0 4px 16px rgba(0,0,0,0.12)"
                    : isCycle ? "0 0 0 3px rgba(248,113,113,0.2)"
                    : "0 1px 4px rgba(0,0,0,0.08)",
                  cursor: dragRef.current?.id === node.id ? "grabbing" : "grab",
                  transition: "border-color 0.12s, box-shadow 0.12s",
                }}
                onMouseDown={e => handleNodeMouseDown(e, node.id)}
                onClick={e => handleNodeClick(e, node.id)}
                onDoubleClick={e => { e.stopPropagation(); setEditingNode({ ...node }); setTagInput(""); }}
                onMouseEnter={e => { if (!isSel && !isConFrom && !isCycle) (e.currentTarget as HTMLElement).style.borderColor = "#CBD5E1"; }}
                onMouseLeave={e => { if (!isSel && !isConFrom && !isCycle) (e.currentTarget as HTMLElement).style.borderColor = "transparent"; }}
              >
                <div className="flex items-center h-full px-3 gap-2.5">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate" style={{ fontSize: 12, color: "#1E293B" }}>{node.label}</p>
                    {node.tags.length > 0 && (
                      <p className="truncate mt-0.5" style={{ fontSize: 10, color: "#94A3B8" }}>{node.tags.slice(0, 3).join(" · ")}</p>
                    )}
                  </div>
                </div>
                {isConFrom && (
                  <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow"
                    style={{ background: "#2563EB" }} />
                )}
              </div>
            );
          })}

          {/* Drop overlay */}
          {draggingTemplate && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 30 }}>
              <div className="border-2 border-dashed border-blue-400/40 absolute inset-4 rounded-xl" />
              <div className="px-4 py-2 rounded-lg text-sm font-medium shadow-lg"
                style={{ background: "white", color: "#2563EB", border: "1px solid #BFDBFE" }}>
                释放以添加 "{draggingTemplate}"
              </div>
            </div>
          )}

          {/* Status badge */}
          <div className="absolute bottom-4 left-4 flex items-center gap-3 px-3 py-2 rounded-lg"
            style={{ background: "white", border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
            <span style={{ fontSize: 11, color: "#94A3B8" }}>{nodes.length} 节点 · {connections.length} 连线</span>
            {selectedNode && !editingNode && (
              <span style={{ fontSize: 11, color: "#2563EB" }}>已选: {selectedNode.label}</span>
            )}
          </div>
        </main>

        {/* ── Right Panel ──────────────────────────────────────────────────── */}
        <aside className="flex flex-col overflow-hidden border-l shrink-0"
          style={{
            width: rightPanelOpen ? 308 : 0,
            transition: "width 0.22s cubic-bezier(0.4,0,0.2,1)",
            background: "white",
            borderColor: "#E2E8F0",
            boxShadow: rightPanelOpen ? "-4px 0 24px rgba(0,0,0,0.07)" : "none",
            zIndex: 20,
          }}
        >
          {/* ── Edit mode ─────────────────────────────────── */}
          {editingNode && (
            <>
              <div className="flex items-start justify-between px-5 pt-5 pb-4 border-b" style={{ borderColor: "#F1F5F9" }}>
                <div>
                  <p className="uppercase tracking-widest font-semibold" style={{ fontSize: 9, color: "#94A3B8" }}>编辑节点</p>
                  <h3 className="font-semibold mt-0.5" style={{ fontSize: 14, color: "#1E293B" }}>{editingNode.label}</h3>
                </div>
                <button onClick={() => { setEditingNode(null); setTagInput(""); }}
                  className="p-1.5 rounded-lg transition-colors" style={{ color: "#94A3B8" }}
                  onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, { background: "#F1F5F9", color: "#475569" })}
                  onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, { background: "", color: "#94A3B8" })}
                ><X size={14} /></button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-5">
                <div>
                  <label className="block font-semibold mb-1.5" style={{ fontSize: 11, color: "#64748B" }}>环节名称</label>
                  <input type="text" value={editingNode.label}
                    onChange={e => setEditingNode({ ...editingNode, label: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg"
                    style={{ border: "1px solid #E2E8F0", background: "#F8FAFC", color: "#1E293B", fontSize: 13, outline: "none" }}
                    onFocus={e => Object.assign(e.target.style, { borderColor: "#2563EB", boxShadow: "0 0 0 3px rgba(37,99,235,0.1)" })}
                    onBlur={e => Object.assign(e.target.style, { borderColor: "#E2E8F0", boxShadow: "" })}
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-2" style={{ fontSize: 11, color: "#64748B" }}>技术标签</label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {editingNode.tags.map((tag, i) => (
                      <span key={i} className="flex items-center gap-1 px-2 py-1 rounded-full"
                        style={{ background: "#EFF6FF", color: "#1D4ED8", fontSize: 11 }}>
                        <Tag size={8} />{tag}
                        <button onClick={() => setEditingNode({ ...editingNode, tags: editingNode.tags.filter((_, j) => j !== i) })}
                          className="hover:opacity-60 transition-opacity ml-0.5"><X size={9} /></button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input type="text" placeholder="输入后按回车" value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") addTag(); }}
                      className="flex-1 px-3 py-1.5 rounded-lg"
                      style={{ border: "1px solid #E2E8F0", background: "#F8FAFC", color: "#1E293B", fontSize: 11, outline: "none" }}
                      onFocus={e => Object.assign(e.target.style, { borderColor: "#2563EB", boxShadow: "0 0 0 3px rgba(37,99,235,0.1)" })}
                      onBlur={e => Object.assign(e.target.style, { borderColor: "#E2E8F0", boxShadow: "" })}
                    />
                    <button onClick={addTag} className="px-2.5 rounded-lg transition-colors"
                      style={{ background: "#EFF6FF", color: "#2563EB", border: "1px solid #BFDBFE" }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#DBEAFE"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "#EFF6FF"}
                    ><Plus size={13} /></button>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1.5" style={{ fontSize: 11, color: "#64748B" }}>环节描述</label>
                  <textarea value={editingNode.description}
                    onChange={e => setEditingNode({ ...editingNode, description: e.target.value })}
                    rows={5} placeholder="描述该产业链环节的主要内容..."
                    className="w-full px-3 py-2 rounded-lg resize-none"
                    style={{ border: "1px solid #E2E8F0", background: "#F8FAFC", color: "#334155", fontSize: 12, lineHeight: 1.7, outline: "none" }}
                    onFocus={e => Object.assign(e.target.style, { borderColor: "#2563EB", boxShadow: "0 0 0 3px rgba(37,99,235,0.1)" })}
                    onBlur={e => Object.assign(e.target.style, { borderColor: "#E2E8F0", boxShadow: "" })}
                  />
                </div>

                <div className="pt-1 border-t" style={{ borderColor: "#F1F5F9" }}>
                  <button onClick={() => deleteNode(editingNode.id)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-colors"
                    style={{ color: "#DC2626", border: "1px solid #FEE2E2", fontSize: 12 }}
                    onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, { background: "#FEF2F2", borderColor: "#FECACA" })}
                    onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, { background: "", borderColor: "#FEE2E2" })}
                  ><X size={12} /> 删除节点及连线</button>
                </div>
              </div>

              <div className="px-5 py-4 border-t flex gap-2" style={{ borderColor: "#F1F5F9" }}>
                <button onClick={() => { setEditingNode(null); setTagInput(""); }}
                  className="flex-1 px-3 py-2 rounded-lg transition-colors"
                  style={{ color: "#64748B", border: "1px solid #E2E8F0", fontSize: 12 }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#F8FAFC"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ""}
                >取消</button>
                <button onClick={saveEdit}
                  className="flex-1 px-3 py-2 rounded-lg font-semibold text-white transition-colors"
                  style={{ background: "#2563EB", fontSize: 12 }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#1D4ED8"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "#2563EB"}
                >保存更改</button>
              </div>
            </>
          )}

          {/* ── Selection info + companies ─────────────────── */}
          {!editingNode && selectedNode && (
            <>
              {/* Header */}
              <div className="flex items-start justify-between px-5 pt-5 pb-4 border-b" style={{ borderColor: "#F1F5F9" }}>
                <div className="flex items-center gap-2.5">
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: getNodeColor(selectedNode.type) }} />
                  <div>
                    <p className="uppercase tracking-widest font-semibold" style={{ fontSize: 9, color: "#94A3B8" }}>产业链环节</p>
                    <h3 className="font-semibold mt-0.5" style={{ fontSize: 14, color: "#1E293B" }}>{selectedNode.label}</h3>
                  </div>
                </div>
                <button onClick={() => setSelectedId(null)}
                  className="p-1.5 rounded-lg transition-colors" style={{ color: "#94A3B8" }}
                  onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, { background: "#F1F5F9", color: "#475569" })}
                  onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, { background: "", color: "#94A3B8" })}
                ><X size={14} /></button>
              </div>

              <div className="flex-1 overflow-y-auto">
                {/* Tags */}
                {selectedNode.tags.length > 0 && (
                  <div className="px-5 py-3 border-b" style={{ borderColor: "#F1F5F9" }}>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNode.tags.map((tag, i) => (
                        <span key={i} className="flex items-center gap-1 px-2 py-1 rounded-full"
                          style={{ background: "#EFF6FF", color: "#1D4ED8", fontSize: 11 }}>
                          <Tag size={8} />{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Description */}
                {selectedNode.description && (
                  <div className="px-5 py-4 border-b" style={{ borderColor: "#F1F5F9" }}>
                    <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.75 }}>{selectedNode.description}</p>
                  </div>
                )}

                {/* Companies */}
                <div className="px-5 pt-4 pb-2">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1.5">
                      <Building2 size={12} style={{ color: "#94A3B8" }} />
                      <span className="font-semibold uppercase tracking-widest" style={{ fontSize: 10, color: "#94A3B8" }}>
                        相关公司
                      </span>
                    </div>
                    <span className="px-1.5 py-0.5 rounded-full font-semibold"
                      style={{ background: "#EFF6FF", color: "#2563EB", fontSize: 10 }}>
                      {relatedCompanies.length}家
                    </span>
                  </div>

                  {relatedCompanies.length === 0 ? (
                    <p style={{ fontSize: 12, color: "#94A3B8" }}>暂无关联公司数据</p>
                  ) : (
                    <div className="flex flex-col gap-1.5 pb-4">
                      {relatedCompanies.map((co, i) => (
                        <div key={i} className="rounded-lg px-3 py-2.5 transition-colors"
                          style={{ border: "1px solid #F1F5F9", background: "#FAFBFC" }}
                          onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, { background: "#F8FAFF", borderColor: "#DBEAFE" })}
                          onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, { background: "#FAFBFC", borderColor: "#F1F5F9" })}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="font-semibold truncate" style={{ fontSize: 12, color: "#1E293B" }}>{co.name}</span>
                                {co.ticker !== "未上市" && (
                                  <span className="px-1.5 py-px rounded font-mono shrink-0"
                                    style={{ background: "#F1F5F9", color: "#64748B", fontSize: 9 }}>
                                    {co.exchange}:{co.ticker}
                                  </span>
                                )}
                                {co.ticker === "未上市" && (
                                  <span className="px-1.5 py-px rounded shrink-0"
                                    style={{ background: "#FEF9C3", color: "#854D0E", fontSize: 9 }}>未上市</span>
                                )}
                              </div>
                              <p className="truncate" style={{ fontSize: 11, color: "#64748B" }}>{co.role}</p>
                            </div>
                            <div className="text-right shrink-0">
                              {co.mktcap !== "——" && (
                                <p className="font-semibold" style={{ fontSize: 11, color: "#334155" }}>{co.mktcap}</p>
                              )}
                              <ChangeChip v={co.change} />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Edit button */}
              <div className="px-5 py-4 border-t" style={{ borderColor: "#F1F5F9" }}>
                <button onClick={() => setEditingNode({ ...selectedNode })}
                  className="w-full px-3 py-2 rounded-lg font-semibold text-white transition-colors"
                  style={{ background: "#2563EB", fontSize: 12 }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#1D4ED8"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "#2563EB"}
                >编辑此节点</button>
              </div>
            </>
          )}
        </aside>

      </div>
    </div>
  );
}
