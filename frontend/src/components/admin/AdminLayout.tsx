import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { GitBranch, Layers, Database, Building2, ArrowLeft, Network } from 'lucide-react'

const navItems = [
  { path: '/admin/nodes', label: '行业节点管理', icon: Layers },
  { path: '/admin/relations', label: '上下游关系', icon: Network },
  { path: '/admin/companies', label: '上市公司', icon: Building2 },
  { path: '/admin/mappings', label: '公司环节映射', icon: Database },
]

export default function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      {/* 侧边栏 */}
      <aside
        className="w-60 flex flex-col border-r shrink-0"
        style={{
          background: '#12151e',
          borderColor: 'rgba(255,255,255,0.07)',
        }}
      >
        <div
          className="p-5 border-b"
          style={{ borderColor: 'rgba(255,255,255,0.07)' }}
        >
          <div className="flex items-center gap-2.5 mb-1">
            <GitBranch size={16} className="text-blue-400" />
            <span className="text-white font-semibold" style={{ fontSize: 13 }}>
              产业链图谱
            </span>
          </div>
          <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)' }}>
            后台管理系统
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path
            const Icon = item.icon
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-all`}
                style={{
                  background: isActive ? 'rgba(37, 99, 235, 0.15)' : 'transparent',
                  color: isActive ? '#60A5FA' : 'rgba(255,255,255,0.55)',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.05)'
                    e.currentTarget.style.color = 'rgba(255,255,255,0.8)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.color = 'rgba(255,255,255,0.55)'
                  }
                }}
              >
                <Icon size={14} />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div
          className="p-3 border-t"
          style={{ borderColor: 'rgba(255,255,255,0.07)' }}
        >
          <button
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-all"
            style={{ color: 'rgba(255,255,255,0.35)' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.05)'
              e.currentTarget.style.color = 'rgba(255,255,255,0.7)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = 'rgba(255,255,255,0.35)'
            }}
          >
            <ArrowLeft size={14} />
            返回用户端
          </button>
        </div>
      </aside>

      {/* 主内容区 */}
      <main className="flex-1 overflow-auto" style={{ background: '#F4F5F8' }}>
        <Outlet />
      </main>
    </div>
  )
}
