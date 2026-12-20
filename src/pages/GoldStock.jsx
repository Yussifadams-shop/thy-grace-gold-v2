import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { Plus, Search, Trash2 } from 'lucide-react'

const MOVEMENT_LABELS = {
  purchase: 'Purchase (in)',
  sale: 'Sale (out)',
  transfer_out: 'Transfer out',
  adjustment: 'Adjustment',
}

export default function GoldStock() {
  const { isAdmin, user } = useAuth()
  const [movements, setMovements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [deleting, setDeleting] = useState(null)

  async function load() {
    setLoading(true)
    setError('')
    const { data, error } = await supabase
      .from('gold_stock_movements')
      .select('*, profiles(full_name, email)')
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) setError(error.message)
    else setMovements(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return movements.filter((m) => {
      const matchesType = typeFilter === 'all' || m.movement_type === typeFilter
      const matchesSearch =
        !q ||
        (m.purity || '').toLowerCase().includes(q) ||
        (m.notes || '').toLowerCase().includes(q) ||
        (m.profiles?.full_name || '').toLowerCase().includes(q)
      return matchesType && matchesSearch
    })
  }, [movements, search, typeFilter])

  const stockByPurity = useMemo(() => {
    const map = new Map()
    movements.forEach((m) => {
      const p = m.purity || 'unknown'
      if (!map.has(p)) map.set(p, 0)
      const g = Number(m.weight_grams || 0)
      const current = map.get(p)
      if (m.movement_type === 'purchase' || m.movement_type === 'adjustment') {
        map.set(p, current + g)
      } else {
        map.set(p, current - g)
      }
    })
    return Array.from(map.entries())
      .map(([purity, grams]) => ({ purity, grams: Math.round(grams * 1000) / 1000 }))
      .sort((a, b) => b.grams - a.grams)
  }, [movements])

  const totalStock = useMemo(
    () => stockByPurity.reduce((s, r) => s + r.grams, 0),
    [stockByPurity]
  )

  async function confirmDelete() {
    if (!deleting) return
    const { error } = await supabase.from('gold_stock_movements').delete().eq('id', deleting.id)
    if (error) alert(error.message)
    else setMovements((prev) => prev.filter((m) => m.id !== deleting.id))
    setDeleting(null)
  }

  const fmtGrams = (n) => Number(n || 0).toFixed(3) + ' g'
  const fmtDate = (d) => new Date(d).toLocaleString()

  const typeBadge = (type) => {
    const map = {
      purchase: 'bg-green-100 text-green-800',
      sale: 'bg-red-100 text-red-800',
      transfer_out: 'bg-amber-100 text-amber-800',
      adjustment: 'bg-blue-100 text-blue-800',
    }
    return (
      <span
        className={`inline-block px-2 py-0.5 text-xs font-semibold rounded-full ${
          map[type] || 'bg-gray-100 text-gray-700'
        }`}
      >
        {MOVEMENT_LABELS[type] || type}
      </span>
    )
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gold-900">Gold Stock</h2>
          <p className="text-sm text-gold-700">
            {movements.length} movement{movements.length === 1 ? '' : 's'} recorded
          </p>
        </div>
        <button
          onClick={() => setFormOpen(true)}
          className="inline-flex items-center justify-center gap-2 bg-gold-600 hover:bg-gold-700 text-white font-semibold px-4 py-2.5 rounded-lg"
        >
          <Plus size={18} /> Record Movement
        </button>
      </div>

      <div className="mt-4 bg-white rounded-2xl border border-gold-200 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-gold-900">Current stock</h3>
          <span className="text-2xl font-bold text-gold-900">{fmtGrams(totalStock)}</span>
        </div>
        {stockByPurity.length === 0 ? (
          <p className="text-sm text-gold-600">No stock yet. Record a purchase or movement.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {stockByPurity.map((s) => (
              <div key={s.purity} className="bg-gold-50 border border-gold-200 rounded-lg px-3 py-2">
                <p className="text-xs text-gold-600 uppercase">{s.purity}</p>
                <p className={`text-sm font-bold ${s.grams < 0 ? 'text-red-600' : 'text-gold-900'}`}>
                  {fmtGrams(s.grams)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by purity, notes, or user…"
            className="input-gold pl-10"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="input-gold"
        >
          <option value="all">All movements</option>
          <option value="purchase">Purchases</option>
          <option value="sale">Sales</option>
          <option value="transfer_out">Transfers out</option>
          <option value="adjustment">Adjustments</option>
        </select>
      </div>

      <div className="mt-4">
        {loading && (
          <div className="bg-white rounded-2xl border border-gold-200 p-6 text-gold-700">
            Loading stock movements…
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
            {error}
          </div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <div className="bg-white rounded-2xl border border-gold-200 p-10 text-center text-gold-700 text-sm">
            {movements.length === 0 ? 'No movements yet.' : 'No matches.'}
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <>
            <div className="hidden md:block bg-white rounded-2xl border border-gold-200 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gold-100 text-gold-900">
                  <tr>
                    <th className="text-left px-3 py-3 font-semibold">Date</th>
                    <th className="text-left px-3 py-3 font-semibold">Type</th>
                    <th className="text-left px-3 py-3 font-semibold">Purity</th>
                    <th className="text-right px-3 py-3 font-semibold">Weight</th>
                    <th className="text-left px-3 py-3 font-semibold">Notes</th>
                    <th className="text-left px-3 py-3 font-semibold">By</th>
                    {isAdmin && (
                      <th className="text-right px-3 py-3 font-semibold">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => (
                    <tr key={m.id} className="border-t border-gold-100">
                      <td className="px-3 py-3 text-gold-600 text-xs whitespace-nowrap">
                        {fmtDate(m.created_at)}
                      </td>
                      <td className="px-3 py-3">{typeBadge(m.movement_type)}</td>
                      <td className="px-3 py-3 text-gold-800 uppercase">{m.purity}</td>
                      <td
                        className={`px-3 py-3 text-right font-semibold ${
                          m.movement_type === 'purchase' || m.movement_type === 'adjustment'
                            ? 'text-green-700'
                            : 'text-red-600'
                        }`}
                      >
                        {m.movement_type === 'purchase' || m.movement_type === 'adjustment'
                          ? '+'
                          : '−'}
                        {fmtGrams(m.weight_grams)}
                      </td>
                      <td className="px-3 py-3 text-gold-700">{m.notes || '—'}</td>
                      <td className="px-3 py-3 text-gold-700">
                        {m.profiles?.full_name || 'System'}
                      </td>
                      {isAdmin && (
                        <td className="px-3 py-3 text-right">
                          <button
                            onClick={() => setDeleting(m)}
                            className="p-2 rounded-lg hover:bg-red-100 text-red-600"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {filtered.map((m) => (
                <div key={m.id} className="bg-white rounded-2xl border border-gold-200 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {typeBadge(m.movement_type)}
                      <p className="text-xs text-gold-600 mt-1">{fmtDate(m.created_at)}</p>
                    </div>
                    <p
                      className={`font-bold ${
                        m.movement_type === 'purchase' || m.movement_type === 'adjustment'
                          ? 'text-green-700'
                          : 'text-red-600'
                      }`}
                    >
                      {m.movement_type === 'purchase' || m.movement_type === 'adjustment'
                        ? '+'
                        : '−'}
                      {fmtGrams(m.weight_grams)}
                    </p>
                  </div>
                  <p className="mt-2 text-sm text-gold-800">
                    Purity: <span className="uppercase font-semibold">{m.purity}</span>
                  </p>
                  {m.notes && <p className="mt-1 text-sm text-gold-700">{m.notes}</p>}
                  <p className="mt-1 text-xs text-gold-600">
                    By {m.profiles?.full_name || 'System'}
                  </p>
                  {isAdmin && (
                    <button
                      onClick={() => setDeleting(m)}
                      className="mt-3 w-full bg-red-50 hover:bg-red-100 text-red-600 text-sm font-semibold py-2 rounded-lg"
                    >
                      Delete
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {formOpen && (
        <StockMovementForm
          onClose={() => setFormOpen(false)}
          onSaved={load}
          userId={user?.id}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-gold-200 p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-gold-900">Delete stock movement?</h3>
            <p className="text-sm text-gold-700 mt-2">
              This movement will be removed and the stock total will adjust.
            </p>
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setDeleting(null)}
                className="flex-1 border border-gold-300 text-gold-800 font-semibold py-2.5 rounded-lg hover:bg-gold-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StockMovementForm({ onClose, onSaved, userId }) {
  const [movementType, setMovementType] = useState('adjustment')
  const [weightGrams, setWeightGrams] = useState('')
  const [purity, setPurity] = useState('24k')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)

    const { error } = await supabase.from('gold_stock_movements').insert({
      movement_type: movementType,
      weight_grams: Number(weightGrams),
      purity,
      notes: notes.trim() || null,
      created_by: userId,
    })

    setSaving(false)
    if (error) return setError(error.message)
    onSaved?.()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl shadow-xl border border-gold-200 max-h-[92vh] overflow-y-auto overscroll-contain">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gold-100 sticky top-0 bg-white">
          <h3 className="text-lg font-bold text-gold-900">Record Stock Movement</h3>
          <button onClick={onClose} className="text-gold-700 hover:text-gold-900">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 pb-8">
          <Field label="Movement type *">
            <select
              required
              value={movementType}
              onChange={(e) => setMovementType(e.target.value)}
              className="input-gold"
            >
              <option value="adjustment">Adjustment (stock correction)</option>
              <option value="sale">Sale (out)</option>
              <option value="transfer_out">Transfer out (to refinery / another shop)</option>
              <option value="purchase">Purchase (in)</option>
            </select>
          </Field>

          <Field label="Weight (grams) *">
            <input
              required
              type="number"
              step="0.001"
              min="0.001"
              value={weightGrams}
              onChange={(e) => setWeightGrams(e.target.value)}
              className="input-gold"
              placeholder="e.g. 12.500"
            />
          </Field>

          <Field label="Purity *">
            <select value={purity} onChange={(e) => setPurity(e.target.value)} className="input-gold">
              <option value="24k">24k</option>
              <option value="22k">22k</option>
              <option value="21k">21k</option>
              <option value="18k">18k</option>
              <option value="14k">14k</option>
              <option value="unknown">Unknown</option>
              <option value="other">Other</option>
            </select>
          </Field>

          <Field label="Notes">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="input-gold resize-none"
              placeholder="e.g. Sent to refinery, stock count correction…"
            />
          </Field>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="sm:flex-1 border border-gold-300 text-gold-800 font-semibold py-2.5 rounded-lg hover:bg-gold-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="sm:flex-1 bg-gold-600 hover:bg-gold-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg"
            >
              {saving ? 'Saving…' : 'Save Movement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gold-800 mb-1">{label}</span>
      {children}
    </label>
  )
}