import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import ExpenseForm from '../components/ExpenseForm'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'

export default function Expenses() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  async function load() {
    setLoading(true)
    setError('')
    const { data, error } = await supabase
      .from('expenses')
      .select('*, expense_categories(name)')
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setRows(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => {
      const cat = r.expense_categories?.name?.toLowerCase() || ''
      const desc = r.description?.toLowerCase() || ''
      const paidTo = r.paid_to?.toLowerCase() || ''
      return cat.includes(q) || desc.includes(q) || paidTo.includes(q)
    })
  }, [rows, search])

  const total = useMemo(
    () => filtered.reduce((sum, r) => sum + Number(r.amount || 0), 0),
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
    const { error } = await supabase.from('expenses').delete().eq('id', deleting.id)
    if (error) alert(error.message)
    else setRows((prev) => prev.filter((r) => r.id !== deleting.id))
    setDeleting(null)
  }

  const fmtGHS = (n) =>
    'GHS ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gold-900">Expenses</h2>
          <p className="text-sm text-gold-700">{rows.length} expense{rows.length === 1 ? '' : 's'} recorded</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 bg-gold-600 hover:bg-gold-700 text-white font-semibold px-4 py-2.5 rounded-lg"
        >
          <Plus size={18} /> New Expense
        </button>
      </div>

      <div className="mt-4 relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by category, description, or recipient…"
          className="input-gold pl-10"
        />
      </div>

      <div className="mt-4 bg-white rounded-xl border border-gold-200 p-4 flex items-center justify-between">
        <span className="text-sm text-gold-700">Total shown</span>
        <span className="text-lg font-bold text-gold-900">{fmtGHS(total)}</span>
      </div>

      <div className="mt-4">
        {loading && (
          <div className="bg-white rounded-2xl border border-gold-200 p-6 text-gold-700">
            Loading expenses…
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
              {rows.length === 0 ? 'No expenses yet' : 'No matches'}
            </p>
            <p className="text-sm text-gold-600 mt-1">
              {rows.length === 0 ? 'Click “New Expense” to record the first one.' : 'Try another search.'}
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
                    <th className="text-left px-3 py-3 font-semibold">Category</th>
                    <th className="text-left px-3 py-3 font-semibold">Paid to</th>
                    <th className="text-left px-3 py-3 font-semibold">Description</th>
                    <th className="text-right px-3 py-3 font-semibold">Amount</th>
                    <th className="text-right px-3 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-t border-gold-100">
                      <td className="px-3 py-3 text-gold-800 whitespace-nowrap">{r.expense_date}</td>
                      <td className="px-3 py-3 font-medium text-gold-900">
                        {r.expense_categories?.name || '—'}
                      </td>
                      <td className="px-3 py-3 text-gold-700">{r.paid_to || '—'}</td>
                      <td className="px-3 py-3 text-gold-700">{r.description || '—'}</td>
                      <td className="px-3 py-3 text-right font-semibold text-gold-900">{fmtGHS(r.amount)}</td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <button onClick={() => openEdit(r)} className="p-2 rounded-lg hover:bg-gold-100 text-gold-700">
                            <Pencil size={16} />
                          </button>
                          <button onClick={() => setDeleting(r)} className="p-2 rounded-lg hover:bg-red-100 text-red-600">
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
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-gold-900">{r.expense_categories?.name || '—'}</p>
                      <p className="text-xs text-gold-600">{r.expense_date}{r.paid_to ? ` • ${r.paid_to}` : ''}</p>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(r)} className="p-2 rounded-lg bg-gold-50 text-gold-700">
                        <Pencil size={16} />
                      </button>
                      <button onClick={() => setDeleting(r)} className="p-2 rounded-lg bg-red-50 text-red-600">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  {r.description && (
                    <p className="mt-2 text-sm text-gold-700">{r.description}</p>
                  )}
                  <p className="mt-2 text-lg font-bold text-gold-900">{fmtGHS(r.amount)}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {formOpen && (
        <ExpenseForm
          expense={editing}
          onClose={() => setFormOpen(false)}
          onSaved={load}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-gold-200 p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-gold-900">Delete expense?</h3>
            <p className="text-sm text-gold-700 mt-2">This record will be permanently removed.</p>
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