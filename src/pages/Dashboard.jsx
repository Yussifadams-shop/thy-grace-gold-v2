import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { Users, Coins, Receipt, HandCoins } from 'lucide-react'

const PIE_COLORS = ['#CA8A04', '#EAB308', '#FACC15', '#A16207', '#854D0E', '#FDE047', '#713F12', '#FEF08A']

const RANGES = [
  { key: '7', label: 'Last 7 days', days: 7 },
  { key: '30', label: 'Last 30 days', days: 30 },
  { key: '90', label: 'Last 90 days', days: 90 },
  { key: 'all', label: 'All time', days: null },
]

export default function Dashboard() {
  const { profile } = useAuth()
  const [rangeKey, setRangeKey] = useState('30')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [transactions, setTransactions] = useState([])
  const [expenses, setExpenses] = useState([])
  const [loans, setLoans] = useState([])
  const [customersCount, setCustomersCount] = useState(0)

  const range = RANGES.find((r) => r.key === rangeKey) || RANGES[1]

  const fromDate = useMemo(() => {
    if (!range.days) return null
    const d = new Date()
    d.setDate(d.getDate() - range.days + 1)
    return d.toISOString().slice(0, 10)
  }, [range])

  async function load() {
    setLoading(true)
    setError('')

    const txQuery = supabase.from('transactions').select('*')
    const exQuery = supabase.from('expenses').select('*, expense_categories(name)')
    if (fromDate) {
      txQuery.gte('transaction_date', fromDate)
      exQuery.gte('expense_date', fromDate)
    }

    const [tx, ex, loansRes, cust] = await Promise.all([
      txQuery,
      exQuery,
      supabase.from('loans').select('id, amount, loan_date, status, customers(full_name)'),
      supabase.from('customers').select('*', { count: 'exact', head: true }),
    ])

    if (tx.error || ex.error || loansRes.error) {
      setError(tx.error?.message || ex.error?.message || loansRes.error?.message)
      setLoading(false)
      return
    }

    setTransactions(tx.data || [])
    setExpenses(ex.data || [])
    setLoans(loansRes.data || [])
    setCustomersCount(cust.count || 0)
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate])

  const totals = useMemo(() => {
    const grams = transactions.reduce((s, t) => s + Number(t.weight_grams || 0), 0)
    const totalValue = transactions.reduce((s, t) => s + Number(t.total_amount || 0), 0)
    const paidOut = transactions.reduce((s, t) => s + Number(t.paid_amount || 0), 0)
    const expenseSum = expenses.reduce((s, e) => s + Number(e.amount || 0), 0)
    return { grams, totalValue, paidOut, expenseSum }
  }, [transactions, expenses])

  const loansStats = useMemo(() => {
    let outstanding = 0
    let activeCount = 0
    loans.forEach((l) => {
      if (l.status === 'active') {
        activeCount += 1
        // Note: individual balances loaded via loan_payments separately would be more accurate,
        // but this gives an approximation using the loan amount.
        outstanding += Number(l.amount || 0)
      }
    })
    return { outstanding, activeCount }
  }, [loans])

  // Purchases per day chart data
  const purchasesByDay = useMemo(() => {
    const map = new Map()
    transactions.forEach((t) => {
      const d = t.transaction_date
      if (!map.has(d)) map.set(d, { date: d, grams: 0, value: 0 })
      const row = map.get(d)
      row.grams += Number(t.weight_grams || 0)
      row.value += Number(t.total_amount || 0)
    })
    const arr = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date))
    return arr.map((r) => ({
      ...r,
      label: r.date.slice(5), // MM-DD
      grams: Math.round(r.grams * 100) / 100,
      value: Math.round(r.value * 100) / 100,
    }))
  }, [transactions])

  // Expenses by category chart data
  const expensesByCategory = useMemo(() => {
    const map = new Map()
    expenses.forEach((e) => {
      const name = e.expense_categories?.name || 'Other'
      if (!map.has(name)) map.set(name, { name, value: 0 })
      map.get(name).value += Number(e.amount || 0)
    })
    return Array.from(map.values())
      .map((r) => ({ ...r, value: Math.round(r.value * 100) / 100 }))
      .sort((a, b) => b.value - a.value)
  }, [expenses])

  const fmtGHS = (n) =>
    'GHS ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const fmtGrams = (n) => Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 3 }) + ' g'

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gold-900">
            Welcome, {profile?.full_name || 'User'} 👋
          </h2>
          <p className="text-sm text-gold-700 capitalize">
            Signed in as <strong>{profile?.role}</strong>
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRangeKey(r.key)}
              className={`px-3 py-1.5 text-sm font-semibold rounded-lg border transition ${
                rangeKey === r.key
                  ? 'bg-gold-600 text-white border-gold-600'
                  : 'bg-white text-gold-800 border-gold-300 hover:bg-gold-50'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
          {error}
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi label="Customers" value={customersCount.toLocaleString()} icon={Users} />
        <Kpi label="Gold bought" value={fmtGrams(totals.grams)} icon={Coins} />
        <Kpi label="Paid out" value={fmtGHS(totals.paidOut)} icon={HandCoins} />
        <Kpi label="Expenses" value={fmtGHS(totals.expenseSum)} icon={Receipt} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title="Gold purchased per day" subtitle="Weight in grams">
          {loading ? (
            <ChartPlaceholder />
          ) : purchasesByDay.length === 0 ? (
            <EmptyChart message="No purchases in this period." />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={purchasesByDay} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#FEF08A" />
                <XAxis dataKey="label" fontSize={11} stroke="#854D0E" />
                <YAxis fontSize={11} stroke="#854D0E" />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #FDE047' }}
                  formatter={(value) => [`${value} g`, 'Weight']}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Bar dataKey="grams" fill="#CA8A04" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title="Expenses by category" subtitle="Total GHS">
          {loading ? (
            <ChartPlaceholder />
          ) : expensesByCategory.length === 0 ? (
            <EmptyChart message="No expenses in this period." />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={expensesByCategory}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {expensesByCategory.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #FDE047' }}
                  formatter={(value) => fmtGHS(value)}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Panel>
      </div>

      {/* Loans snapshot */}
      <Panel title="Loans snapshot" subtitle={`${loansStats.activeCount} active loan${loansStats.activeCount === 1 ? '' : 's'}`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-gold-700">
            Outstanding balance (approx.) — see the Loans page for accurate per-loan balances.
          </p>
          <p className="text-2xl font-bold text-red-600">{fmtGHS(loansStats.outstanding)}</p>
        </div>
      </Panel>
    </div>
  )
}

function Kpi({ label, value, icon: Icon }) {
  return (
    <div className="bg-white rounded-2xl border border-gold-200 p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-gold-600">{label}</p>
        <Icon size={18} className="text-gold-500" />
      </div>
      <p className="mt-1 text-xl sm:text-2xl font-bold text-gold-900">{value}</p>
    </div>
  )
}

function Panel({ title, subtitle, children }) {
  return (
    <div className="bg-white rounded-2xl border border-gold-200 p-4 sm:p-5">
      <div className="mb-3">
        <h3 className="font-bold text-gold-900">{title}</h3>
        {subtitle && <p className="text-xs text-gold-600">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

function ChartPlaceholder() {
  return (
    <div className="h-[260px] flex items-center justify-center text-gold-600 text-sm">
      Loading…
    </div>
  )
}

function EmptyChart({ message }) {
  return (
    <div className="h-[260px] flex items-center justify-center text-gold-600 text-sm">
      {message}
    </div>
  )
}