import { useState } from 'react'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Customers from './pages/Customers'
import Transactions from './pages/Transactions'
import Expenses from './pages/Expenses'
import Loans from './pages/Loans'
import Reports from './pages/Reports'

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
      {page === 'reports' && isAdmin && <Reports />}
      {page === 'users' && isAdmin && <Placeholder title="Users" />}
    </Layout>
  )
}

function Placeholder({ title }) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gold-900">{title}</h2>
      <div className="mt-4 bg-white rounded-2xl shadow border border-gold-200 p-6">
        <p className="text-sm text-gold-700">
          The {title} module will be built in a coming step.
        </p>
      </div>
    </div>
  )
}