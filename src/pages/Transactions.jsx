import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import TransactionForm from '../components/TransactionForm'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'

export default function Transactions() {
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
      .from('transactions')
      .select('*, customers(full_name, phone)')
      .order('transaction_date', { ascending: false })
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
      const name = r.customers?.full_name?.toLowerCase() || ''
      const phone = r.customers?.phone?.toLowerCase() || ''
      const purity = r.purity?.toLowerCase() || ''
      return name.includes(q) || phone.includes(q) || purity.includes(q)
    })
  }, [rows, search])

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, r) => ({
        grams: acc.grams + Number(r.weight_grams || 0),
        total: acc.total + Number(r.total_amount || 0),
        paid: acc.paid + Number(r.paid_amount || 0),
        balance: acc.balance + Number(r.balance || 0),
      }),
      { grams: 0, total: 0, paid: 0, balance: 0 }
    )
  }, [filtered])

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
    const { error } = await supabase.from('transactions').delete().eq('id', deleting.id)
    if (error) alert(error.message)
    else setRows((prev) => prev.filter((r) => r.id !== deleting.id))
    setDeleting(null)
  }

  const fmtGHS = (n) =>
    'GHS ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const fmtWeight = (n) => Number(n || 0).toFixed(3) + ' g'

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gold-900">Transactions</h2>
          <p className="text-sm text-gold-700">{rows.length} purchase{rows.length === 1 ? '' : 's'} recorded</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 bg-gold-600 hover:bg-gold-700 text-white font-semibold px-4 py-2.5 rounded-lg"
        >
          <Plus size={18} /> New Purchase
        </button>
      </div>

      <div className="mt-4 relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by customer name, phone, or purity…"
          className="input-gold pl-10"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Total weight" value={fmtWeight(totals.grams)} />
        <Stat label="Total value" value={fmtGHS(totals.total)} />
        <Stat label="Paid" value={fmtGHS(totals.paid)} />
        <Stat label="Balance" value={fmtGHS(totals.balance)} tone={totals.balance > 0 ? 'red' : 'green'} />
      </div>

      <div className="mt-4">
        {loading && (
          <div className="bg-white rounded-2xl border border-gold-200 p-6 text-gold-700">
            Loading transactions…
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
              {rows.length === 0 ? 'No transactions yet' : 'No matches'}
            </p>
            <p className="text-sm text-gold-600 mt-1">
              {rows.length === 0 ? 'Click “New Purchase” to record the first one.' : 'Try another search.'}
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
                    <th className="text-left px-3 py-3 font-semibold">Recorded</th>
                    <th className="text-left px-3 py-3 font-semibold">Customer</th>
                    <th className="text-right px-3 py-3 font-semibold">Weight</th>
                    <th className="text-right px-3 py-3 font-semibold">Rate/g</th>
                    <th className="text-right px-3 py-3 font-semibold">Total</th>
                    <th className="text-right px-3 py-3 font-semibold">Paid</th>
                    <th className="text-right px-3 py-3 font-semibold">Balance</th>
                    <th className="text-right px-3 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-t border-gold-100">
                      <td className="px-3 py-3 text-gold-800 whitespace-nowrap">{r.transaction_date}</td>
                      <td className="px-3 py-3 text-gold-600 text-xs whitespace-nowrap">
                        {r.created_at ? new Date(r.created_at).toLocaleString() : '—'}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-gold-900">{r.customers?.full_name || '—'}</div>
                        <div className="text-xs text-gold-600">{r.customers?.phone || ''}</div>
                      </td>
                      <td className="px-3 py-3 text-right text-gold-800">
                        <div>{Number(r.weight_value).toFixed(3)} {r.weight_unit}</div>
                        <div className="text-xs text-gold-600">{fmtWeight(r.weight_grams)}</div>
                      </td>
                      <td className="px-3 py-3 text-right text-gold-800">{Number(r.rate_per_gram).toFixed(2)}</td>
                      <td className="px-3 py-3 text-right font-medium text-gold-900">{fmtGHS(r.total_amount)}</td>
                      <td className="px-3 py-3 text-right text-gold-800">{fmtGHS(r.paid_amount)}</td>
                      <td className={`px-3 py-3 text-right font-semibold ${Number(r.balance) > 0 ? 'text-red-600' : 'text-green-700'}`}>
                        {fmtGHS(r.balance)}
                      </td>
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
                      <p className="font-semibold text-gold-900">{r.customers?.full_name || '—'}</p>
                      <p className="text-xs text-gold-600">{r.transaction_date}</p>
                      <p className="text-xs text-gold-500">
                        Recorded {r.created_at ? new Date(r.created_at).toLocaleString() : '—'}
                      </p>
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
                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-gold-600">Weight</p>
                      <p className="font-medium text-gold-900">{Number(r.weight_value).toFixed(3)} {r.weight_unit}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gold-600">Total</p>
                      <p className="font-medium text-gold-900">{fmtGHS(r.total_amount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gold-600">Paid</p>
                      <p className="text-gold-800">{fmtGHS(r.paid_amount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gold-600">Balance</p>
                      <p className={Number(r.balance) > 0 ? 'text-red-600 font-semibold' : 'text-green-700 font-semibold'}>
                        {fmtGHS(r.balance)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {formOpen && (
        <TransactionForm
          transaction={editing}
          onClose={() => setFormOpen(false)}
          onSaved={load}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-gold-200 p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-gold-900">Delete transaction?</h3>
            <p className="text-sm text-gold-700 mt-2">
              This purchase record will be permanently removed.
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