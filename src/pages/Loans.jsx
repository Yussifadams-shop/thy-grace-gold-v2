import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import LoanForm from '../components/LoanForm'
import LoanDetail from '../components/LoanDetail'
import { Plus, Search, Eye, Pencil, Trash2 } from 'lucide-react'

export default function Loans() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  async function load() {
    setLoading(true)
    setError('')

    const { data: loansData, error: loansErr } = await supabase
      .from('loans')
      .select('*, customers(full_name, phone)')
      .order('loan_date', { ascending: false })
      .order('created_at', { ascending: false })

    if (loansErr) {
      setError(loansErr.message)
      setLoading(false)
      return
    }

    const { data: balances, error: balErr } = await supabase
      .from('loan_balances')
      .select('*')

    if (balErr) {
      console.warn('loan_balances view failed:', balErr.message)
    }

    const balanceMap = new Map()
    ;(balances || []).forEach((b) => {
      balanceMap.set(b.loan_id, b)
    })

    const merged = (loansData || []).map((l) => {
      const b = balanceMap.get(l.id)
      return {
        ...l,
        _balance: b ? Number(b.balance) : Number(l.amount),
        _paid: b ? Number(b.total_paid) : 0,
      }
    })

    setRows(merged)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      const name = r.customers?.full_name?.toLowerCase() || ''
      const phone = r.customers?.phone?.toLowerCase() || ''
      const matchesSearch = !q || name.includes(q) || phone.includes(q)
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [rows, search, statusFilter])

  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, r) => ({
          amount: acc.amount + Number(r.amount || 0),
          paid: acc.paid + r._paid,
          balance: acc.balance + Math.max(r._balance, 0),
        }),
        { amount: 0, paid: 0, balance: 0 }
      ),
    [filtered]
  )

  function openAdd() {
    setEditing(null)
    setFormOpen(true)
  }
  function openEdit(r) {
    setEditing(r)
    setFormOpen(true)
  }
  async function confirmDelete() {
    if (!deleting) return
    const { error } = await supabase.from('loans').delete().eq('id', deleting.id)
    if (error) alert(error.message)
    else setRows((prev) => prev.filter((r) => r.id !== deleting.id))
    setDeleting(null)
  }

  const fmtGHS = (n) =>
    'GHS ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const statusBadge = (s) => {
    const map = {
      active: 'bg-amber-100 text-amber-800',
      paid: 'bg-green-100 text-green-800',
      defaulted: 'bg-red-100 text-red-800',
    }
    return (
      <span className={`inline-block px-2 py-0.5 text-xs font-semibold rounded-full capitalize ${map[s] || 'bg-gray-100 text-gray-700'}`}>
        {s}
      </span>
    )
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gold-900">Loans</h2>
          <p className="text-sm text-gold-700">{rows.length} loan{rows.length === 1 ? '' : 's'} on record</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 bg-gold-600 hover:bg-gold-700 text-white font-semibold px-4 py-2.5 rounded-lg"
        >
          <Plus size={18} /> New Loan
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name or phone…"
            className="input-gold pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-gold"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="paid">Paid</option>
          <option value="defaulted">Defaulted</option>
        </select>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Total loaned" value={fmtGHS(totals.amount)} />
        <Stat label="Total repaid" value={fmtGHS(totals.paid)} tone="green" />
        <Stat label="Outstanding" value={fmtGHS(totals.balance)} tone="red" />
      </div>

      <div className="mt-4">
        {loading && (
          <div className="bg-white rounded-2xl border border-gold-200 p-6 text-gold-700">
            Loading loans…
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
            {error}
          </div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <div className="bg-white rounded-2xl border border-gold-200 p-10 text-center">
            <p className="text-gold-800 font-semibold">
              {rows.length === 0 ? 'No loans yet' : 'No matches'}
            </p>
            <p className="text-sm text-gold-600 mt-1">
              {rows.length === 0 ? 'Click “New Loan” to record the first one.' : 'Adjust the search or filter.'}
            </p>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <>
            <div className="hidden md:block bg-white rounded-2xl border border-gold-200 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gold-100 text-gold-900">
                  <tr>
                    <th className="text-left px-3 py-3 font-semibold">Date</th>
                    <th className="text-left px-3 py-3 font-semibold">Customer</th>
                    <th className="text-right px-3 py-3 font-semibold">Loan</th>
                    <th className="text-right px-3 py-3 font-semibold">Paid</th>
                    <th className="text-right px-3 py-3 font-semibold">Balance</th>
                    <th className="text-left px-3 py-3 font-semibold">Status</th>
                    <th className="text-right px-3 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-t border-gold-100">
                      <td className="px-3 py-3 text-gold-800 whitespace-nowrap">{r.loan_date}</td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-gold-900">{r.customers?.full_name || '—'}</div>
                        <div className="text-xs text-gold-600">{r.customers?.phone || ''}</div>
                      </td>
                      <td className="px-3 py-3 text-right text-gold-800">{fmtGHS(r.amount)}</td>
                      <td className="px-3 py-3 text-right text-green-700">{fmtGHS(r._paid)}</td>
                      <td className={`px-3 py-3 text-right font-semibold ${r._balance > 0.01 ? 'text-red-600' : 'text-green-700'}`}>
                        {fmtGHS(Math.max(r._balance, 0))}
                      </td>
                      <td className="px-3 py-3">{statusBadge(r.status)}</td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <button onClick={() => setViewing(r)} className="p-2 rounded-lg hover:bg-gold-100 text-gold-700" title="View">
                            <Eye size={16} />
                          </button>
                          <button onClick={() => openEdit(r)} className="p-2 rounded-lg hover:bg-gold-100 text-gold-700" title="Edit">
                            <Pencil size={16} />
                          </button>
                          <button onClick={() => setDeleting(r)} className="p-2 rounded-lg hover:bg-red-100 text-red-600" title="Delete">
                            <Trash2 size={16} />
                          </button>
                        </div>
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
                      <p className="font-semibold text-gold-900 truncate">{r.customers?.full_name || '—'}</p>
                      <p className="text-xs text-gold-600">{r.loan_date}</p>
                    </div>
                    {statusBadge(r.status)}
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-gold-600">Loan</p>
                      <p className="font-medium text-gold-900">{fmtGHS(r.amount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gold-600">Paid</p>
                      <p className="text-green-700">{fmtGHS(r._paid)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gold-600">Balance</p>
                      <p className={r._balance > 0.01 ? 'text-red-600 font-semibold' : 'text-green-700 font-semibold'}>
                        {fmtGHS(Math.max(r._balance, 0))}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setViewing(r)}
                    className="mt-3 w-full bg-gold-600 hover:bg-gold-700 text-white text-sm font-semibold py-2 rounded-lg"
                  >
                    View / Add Repayment
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {formOpen && (
        <LoanForm
          loan={editing}
          onClose={() => setFormOpen(false)}
          onSaved={load}
        />
      )}

      {viewing && (
        <LoanDetail
          loan={viewing}
          onClose={() => setViewing(null)}
          onChanged={load}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-gold-200 p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-gold-900">Delete loan?</h3>
            <p className="text-sm text-gold-700 mt-2">
              This loan and all its repayments will be permanently removed.
            </p>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setDeleting(null)} className="flex-1 border border-gold-300 text-gold-800 font-semibold py-2.5 rounded-lg hover:bg-gold-50">
                Cancel
              </button>
              <button onClick={confirmDelete} className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-lg">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, tone }) {
  const color =
    tone === 'red' ? 'text-red-600' : tone === 'green' ? 'text-green-700' : 'text-gold-900'
  return (
    <div className="bg-white rounded-xl border border-gold-200 p-3">
      <p className="text-xs text-gold-600">{label}</p>
      <p className={`text-base sm:text-lg font-bold ${color}`}>{value}</p>
    </div>
  )
}