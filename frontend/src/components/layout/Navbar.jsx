import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Music2, Compass, Users, Radio, ListMusic, LogOut, Bell } from 'lucide-react'
import useAuthStore from '../../store/authStore'
import { logout } from '../../api/auth'
import { getPendingCount } from '../../api/friendships'

const navLinks = [
  { to: '/', label: 'Discover', icon: Compass },
  { to: '/friends', label: 'Friends', icon: Users },
  { to: '/recommendations', label: 'Music', icon: Radio },
  { to: '/playlists', label: 'Playlists', icon: ListMusic },
]

export default function Navbar() {
  const { user, logout: clearAuth } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()

  const { data: pendingData } = useQuery({
    queryKey: ['friendships', 'pending_count'],
    queryFn: () => getPendingCount().then((r) => r.data),
    refetchInterval: 30000,
  })

  const handleLogout = async () => {
    try { await logout() } catch {}
    clearAuth()
    navigate('/login')
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/10 px-6 h-16 flex items-center justify-between">
      {/* Logo */}
      <Link to="/" className="flex items-center gap-2">
        <Music2 size={22} className="text-violet-400" />
        <span className="font-bold text-lg gradient-text">Resonate</span>
      </Link>

      {/* Nav links */}
      <div className="flex items-center gap-1">
        {navLinks.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-violet-600/30 text-violet-300'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {label === 'Friends' && pendingData?.count > 0 ? (
                <span className="relative">
                  <Icon size={16} />
                  <span className="absolute -top-1 -right-1 bg-violet-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                    {pendingData.count > 9 ? '9+' : pendingData.count}
                  </span>
                </span>
              ) : (
                <Icon size={16} />
              )}
              {label}
            </Link>
          )
        })}
      </div>

      {/* User menu */}
      <div className="flex items-center gap-3">
        <Link to="/profile" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          {user?.profile_photo_url ? (
            <img
              src={user.profile_photo_url}
              alt={user.display_name}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-violet-500/40"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-violet-600/40 flex items-center justify-center text-sm font-bold">
              {user?.display_name?.[0]?.toUpperCase() || '?'}
            </div>
          )}
          <span className="text-sm font-medium text-slate-300">{user?.display_name}</span>
        </Link>
        <button
          onClick={handleLogout}
          className="p-1.5 text-slate-500 hover:text-red-400 transition-colors"
          title="Logout"
        >
          <LogOut size={16} />
        </button>
      </div>
    </nav>
  )
}
