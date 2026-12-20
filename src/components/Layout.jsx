import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard,
  Users,
  ArrowLeftRight,
  Receipt,
  HandCoins,
  Coins,
  FileBarChart,
  UserCog,
  ScrollText,
  CalendarCheck,
  LogOut,
  Menu,
} from 'lucide-react'

const navItems = [
  { key: 'dashboard',    label: 'Dashboard',    icon: LayoutDashboard },
  { key: 'customers',    label: 'Customers',    icon: Users },
  { key: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { key: 'expenses',     label: 'Expenses',     icon: Receipt },
  { key: 'loans',        label: 'Loans',        icon: HandCoins },
  { key: 'stock',        label: 'Gold Stock',   icon: Coins },
  { key: 'reports',      label: 'Reports',      icon: FileBarChart, adminOnly: true },
  { key: 'users',        label: 'Users',        icon: UserCog,      adminOnly: true },
  { key: 'audit',        label: 'Audit Log',    icon: ScrollText,   adminOnly: true },
  { key: 'dayclose',     label: 'Day Close',    icon: CalendarCheck, adminOnly: true },
]

export default function Layout({ current, onNavigate, children }) {
  const { profile, signOut, isAdmin } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  const visibleItems = navItems.filter((item) => !item.adminOnly || isAdmin)

  function go(key) {
    onNavigate(key)
    setMobileOpen(false)
  }

  return (
    <div className="min-h-screen bg-gold-50 flex">
      <aside className="hidden md:flex md:flex-col w-60 bg-gold-800 text-gold-50 shrink-0">
        <SidebarContent
          current={current}
          go={go}
          profile={profile}
          signOut={signOut}
          items={visibleItems}
        />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 h-full bg-gold-800 text-gold-50 flex flex-col">
            <SidebarContent
              current={current}
              go={go}
              profile={profile}
              signOut={signOut}
              items={visibleItems}
            />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden bg-gold-700 text-white px-4 py-3 flex items-center justify-between">
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <h1 className="text-sm font-bold tracking-wider">THY GRACE GOLD</h1>
          <div className="w-6" />
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}

function SidebarContent({ current, go, profile, signOut, items }) {
  return (
    <>
      <div className="px-5 py-6 border-b border-gold-700">
        <h1 className="text-lg font-bold tracking-wider">THY GRACE</h1>
        <p className="text-[10px] tracking-[0.25em] text-gold-300 font-semibold">
          GOLD BUYING AGENT
        </p>
      </div>

      <nav className="flex-1 px-2 py-4 space-y-1">
        {items.map((item) => {
          const Icon = item.icon
          const active = current === item.key
          return (
            <button
              key={item.key}
              onClick={() => go(item.key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                active ? 'bg-gold-500 text-gold-900' : 'text-gold-100 hover:bg-gold-700'
              }`}
            >
              <Icon size={18} />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="border-t border-gold-700 px-3 py-4">
        <p className="text-xs text-gold-300">Signed in as</p>
        <p className="text-sm font-semibold truncate">{profile?.full_name || 'User'}</p>
        <p className="text-[11px] text-gold-300 capitalize">{profile?.role}</p>
        <button
          onClick={signOut}
          className="mt-3 w-full flex items-center justify-center gap-2 text-sm bg-gold-900 hover:bg-black/40 py-2 rounded-lg"
        >
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </>
  )
}