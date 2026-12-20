import { useState } from 'react'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Customers from './pages/Customers'
import Transactions from './pages/Transactions'
import Expenses from './pages/Expenses'
import Loans from './pages/Loans'
import GoldStock from './pages/GoldStock'
import Reports from './pages/Reports'
import Users from './pages/Users'
import AuditLog from './pages/AuditLog'
import DayClose from './pages/DayClose'

export default function App() {
  const { user, loading, isAdmin } = useAuth()
  const [page, setPage] = useState('dashboard')

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gold-50">
        <p className="text-gold-700 font-medium">Loading…</p>
      </div>
    )
  }

  if (!user) return <Login />

  return (
    <Layout current={page} onNavigate={setPage}>
      {page === 'dashboard' && <Dashboard />}
      {page === 'customers' && <Customers />}
      {page === 'transactions' && <Transactions />}
      {page === 'expenses' && <Expenses />}
      {page === 'loans' && <Loans />}
      {page === 'stock' && <GoldStock />}
      {page === 'reports' && isAdmin && <Reports />}
      {page === 'users' && isAdmin && <Users />}
      {page === 'audit' && isAdmin && <AuditLog />}
      {page === 'dayclose' && isAdmin && <DayClose />}
    </Layout>
  )
}