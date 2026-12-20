import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import { Search, Eye, X } from 'lucide-react'

const ACTION_LABELS = {
  'customers.create': 'Customer created',
  'customers.update': 'Customer edited',
  'customers.delete': 'Customer deleted',
  'transactions.create': 'Transaction created',
  'transactions.update': 'Transaction edited',
  'transactions.delete': 'Transaction deleted',
  'expenses.create': 'Expense created',
  'expenses.update': 'Expense edited',
  'expenses.delete': 'Expense deleted',
  'loans.create': 'Loan created',
  'loans.update': 'Loan edited',
  'loans.delete': 'Loan deleted',
  'loan_payments.create': 'Loan payment recorded',
  'loan_payments.update': 'Loan payment edited',
  'loan_payments.delete': 'Loan payment deleted',
}

export default function AuditLog() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [tableFilter, setTableFilter] = useState('all')
  const [viewing, setViewing] = useState(null)

  async function load() {
    setLoading(true)
    setError('')
    const { data, error } = await supabase
      .from('audit_log')
      .select('*, profiles(full_name, email, role)')
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) setError(error.message)
    else setRows(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const tables = useMemo(() => {
    const set = new Set(rows.map((r) => r.table_name))
    return Array.from(set).sort()
  }, [rows])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      const matchesTable = tableFilter === 'all' || r.table_name === tableFilter
      const matchesSearch =
        !q ||
        (r.action || '').toLowerCase().includes(q) ||
        (r.profiles?.full_name || '').toLowerCase().includes(q) ||
        (r.profiles?.email || '').toLowerCase().includes(q)
      return matchesTable && matchesSearch
    })
  }, [rows, search, tableFilter])

  const actionBadge = (action) => {
    if (action.endsWith('.create')) return 'bg-green-100 text-green-800'
    if (action.endsWith('.update')) return 'bg-amber-100 text-amber-800'
    if (action.endsWith('.delete')) return 'bg-red-100 text-red-800'
    return 'bg-gray-100 text-gray-700'
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gold-900">Audit Log</h2>
          <p className="text-sm text-gold-700">
            {rows.length} recent action{rows.length === 1 ? '' : 's'} recorded
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by action or user…"
            className="input-gold pl-10"
          />
        </div>
        <select
          value={tableFilter}
          onChange={(e) => setTableFilter(e.target.value)}
          className="input-gold"
        >
          <option value="all">All tables</option>
          {tables.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="mt-4">
        {loading && (
          <div className="bg-white rounded-2xl border border-gold-200 p-6 text-gold-700">
            Loading audit log…
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
            {error}
          </div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <div className="bg-white rounded-2xl border border-gold-200 p-10 text-center text-gold-700 text-sm">
            {rows.length === 0 ? 'No actions recorded yet.' : 'No matches.'}
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <>
            <div className="hidden md:block bg-white rounded-2xl border border-gold-200 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gold-100 text-gold-900">
                  <tr>
                    <th className="text-left px-3 py-3 font-semibold">When</th>
                    <th className="text-left px-3 py-3 font-semibold">User</th>
                    <th className="text-left px-3 py-3 font-semibold">Action</th>
                    <th className="text-left px-3 py-3 font-semibold">Table</th>
                    <th className="text-right px-3 py-3 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-t border-gold-100">
                      <td className="px-3 py-3 text-gold-600 text-xs whitespace-nowrap">
                        {new Date(r.created_at).toLocaleString()}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-gold-900">
                          {r.profiles?.full_name || 'System'}
                        </div>
                        <div className="text-xs text-gold-600">
                          {r.profiles?.email || ''}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`inline-block px-2 py-0.5 text-xs font-semibold rounded-full ${actionBadge(r.action)}`}>
                          {ACTION_LABELS[r.action] || r.action}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-gold-700">{r.table_name}</td>
                      <td className="px-3 py-3 text-right">
                        <button
                          onClick={() => setViewing(r)}
                          className="p-2 rounded-lg hover:bg-gold-100 text-gold-700"
                          title="View details"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {filtered.map((r) => (
                <div key={r.id} className="bg-white rounded-2xl border border-gold-200 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-gold-900">
                        {ACTION_LABELS[r.action] || r.action}
                      </p>
                      <p className="text-xs text-gold-600">
                        {r.profiles?.full_name || 'System'}
                        {r.profiles?.email ? ` • ${r.profiles.email}` : ''}
                      </p>
                      <p className="text-xs text-gold-500">
                        {new Date(r.created_at).toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={() => setViewing(r)}
                      className="p-2 rounded-lg bg-gold-50 text-gold-700"
                    >
                      <Eye size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {viewing && (
        <AuditDetail entry={viewing} onClose={() => setViewing(null)} />
      )}
    </div>
  )
}

function AuditDetail({ entry, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-2xl sm:rounded-2xl rounded-t-2xl shadow-xl border border-gold-200 max-h-[92vh] overflow-y-auto overscroll-contain">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gold-100 sticky top-0 bg-white">
          <div>
            <h3 className="text-lg font-bold text-gold-900">
              {ACTION_LABELS[entry.action] || entry.action}
            </h3>
            <p className="text-xs text-gold-600">
              {entry.table_name} • {new Date(entry.created_at).toLocaleString()}
            </p>
          </div>
          <button onClick={onClose} className="text-gold-700 hover:text-gold-900">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <p className="text-sm font-semibold text-gold-900 mb-1">By</p>
            <p className="text-sm text-gold-700">
              {entry.profiles?.full_name || 'System'}
              {entry.profiles?.email ? ` (${entry.profiles.email})` : ''}
            </p>
          </div>

          {entry.old_data && (
            <div>
              <p className="text-sm font-semibold text-gold-900 mb-1">Before</p>
              <pre className="bg-gold-50 border border-gold-200 rounded-lg p-3 text-xs overflow-auto max-h-64 text-gold-800">
                {JSON.stringify(entry.old_data, null, 2)}
              </pre>
            </div>
          )}

          {entry.new_data && (
            <div>
              <p className="text-sm font-semibold text-gold-900 mb-1">After</p>
              <pre className="bg-gold-50 border border-gold-200 rounded-lg p-3 text-xs overflow-auto max-h-64 text-gold-800">
                {JSON.stringify(entry.new_data, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}