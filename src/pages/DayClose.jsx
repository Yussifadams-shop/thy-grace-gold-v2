import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { Save, Calendar, CheckCircle2, AlertTriangle } from 'lucide-react'

export default function DayClose() {
  const { user } = useAuth()
  const [closeDate, setCloseDate] = useState(new Date().toISOString().slice(0, 10))
  const [openingCash, setOpeningCash] = useState('')
  const [cashDrops, setCashDrops] = useState('')
  const [countedCash, setCountedCash] = useState('')
  const [notes, setNotes] = useState('')
  const [computed, setComputed] = useState({
    purchases: 0,
    expenses: 0,
    loanRepayments: 0,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [existing, setExisting] = useState(null)
  const [history, setHistory] = useState([])
  const [savedMsg, setSavedMsg] = useState('')

  async function loadDay(date) {
    setLoading(true)
    setError('')
    setExisting(null)
    setSavedMsg('')

    // Fetch cash purchases
    const { data: tx } = await supabase
      .from('transactions')
      .select('paid_amount, payment_method')
      .eq('transaction_date', date)
      .eq('payment_method', 'cash')

    // Fetch cash expenses
    const { data: ex } = await supabase
      .from('expenses')
      .select('amount')
      .eq('expense_date', date)

    // Fetch cash loan repayments
    const { data: lp } = await supabase
      .from('loan_payments')
      .select('amount, method')
      .eq('payment_date', date)
      .eq('method', 'cash')

    const purchases = (tx || []).reduce((s, r) => s + Number(r.paid_amount || 0), 0)
    const expenses = (ex || []).reduce((s, r) => s + Number(r.amount || 0), 0)
    const loanRepayments = (lp || []).reduce((s, r) => s + Number(r.amount || 0), 0)
    setComputed({ purchases, expenses, loanRepayments })

    // Check if this day is already closed
    const { data: close } = await supabase
      .from('daily_closes')
      .select('*')
      .eq('close_date', date)
      .maybeSingle()

    if (close) {
      setExisting(close)
      setOpeningCash(String(close.opening_cash))
      setCashDrops(String(close.cash_drops))
      setCountedCash(String(close.counted_cash))
      setNotes(close.notes || '')
    } else {
      setOpeningCash('')
      setCashDrops('')
      setCountedCash('')
      setNotes('')
    }

    setLoading(false)
  }

  async function loadHistory() {
    const { data } = await supabase
      .from('daily_closes')
      .select('*')
      .order('close_date', { ascending: false })
      .limit(30)
    setHistory(data || [])
  }

  useEffect(() => {
    loadDay(closeDate)
    loadHistory()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closeDate])

  const expected = useMemo(() => {
    const opening = Number(openingCash) || 0
    const drops = Number(cashDrops) || 0
    return opening - computed.purchases - computed.expenses + computed.loanRepayments - drops
  }, [openingCash, cashDrops, computed])

  const variance = useMemo(() => {
    const counted = Number(countedCash) || 0
    return counted - expected
  }, [countedCash, expected])

  async function handleSave() {
    setError('')
    setSavedMsg('')
    setSaving(true)

    const payload = {
      close_date: closeDate,
      opening_cash: Number(openingCash) || 0,
      purchases_paid_cash: computed.purchases,
      expenses_paid_cash: computed.expenses,
      loan_repayments_cash: computed.loanRepayments,
      cash_drops: Number(cashDrops) || 0,
      expected_cash: expected,
      counted_cash: Number(countedCash) || 0,
      variance: variance,
      notes: notes.trim() || null,
      closed_by: user.id,
    }

    let res
    if (existing) {
      res = await supabase.from('daily_closes').update(payload).eq('id', existing.id)
    } else {
      res = await supabase.from('daily_closes').insert(payload)
    }

    setSaving(false)
    if (res.error) {
      setError(res.error.message)
      return
    }
    setSavedMsg('Day close saved successfully.')
    loadDay(closeDate)
    loadHistory()
  }

  const fmt = (n) =>
    'GHS ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gold-900">Day Close</h2>
          <p className="text-sm text-gold-700">Daily cash reconciliation</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar size={18} className="text-gold-600" />
          <input
            type="date"
            value={closeDate}
            onChange={(e) => setCloseDate(e.target.value)}
            className="input-gold"
          />
        </div>
      </div>

      {loading ? (
        <div className="mt-4 bg-white rounded-2xl border border-gold-200 p-6 text-gold-700">
          Loading day data…
        </div>
      ) : (
        <>
          {existing && (
            <div className="mt-4 flex items-center gap-2 bg-green-50 border border-green-200 text-green-800 rounded-xl px-4 py-3 text-sm">
              <CheckCircle2 size={18} />
              This day is already closed. Editing will update the saved record.
            </div>
          )}

          <div className="mt-4 bg-white rounded-2xl border border-gold-200 p-5 space-y-4">
            <h3 className="font-bold text-gold-900">Cash movement — {closeDate}</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gold-800 mb-1">
                  Opening cash (GHS) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={openingCash}
                  onChange={(e) => setOpeningCash(e.target.value)}
                  className="input-gold"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gold-800 mb-1">
                  Cash drops / payouts (GHS)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={cashDrops}
                  onChange={(e) => setCashDrops(e.target.value)}
                  className="input-gold"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="bg-gold-50 border border-gold-200 rounded-xl p-4 space-y-2 text-sm">
              <Row label="Opening cash" value={fmt(openingCash)} />
              <Row label="− Gold purchases paid (cash)" value={fmt(computed.purchases)} negative />
              <Row label="− Expenses paid (cash)" value={fmt(computed.expenses)} negative />
              <Row label="+ Loan repayments (cash)" value={fmt(computed.loanRepayments)} positive />
              <Row label="− Cash drops" value={fmt(cashDrops)} negative />
              <div className="border-t border-gold-300 pt-2 mt-2">
                <Row label="Expected cash in drawer" value={fmt(expected)} bold />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gold-800 mb-1">
                  Counted cash (GHS) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={countedCash}
                  onChange={(e) => setCountedCash(e.target.value)}
                  className="input-gold"
                  placeholder="What you physically counted"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gold-800 mb-1">Variance</label>
                <div
                  className={`input-gold flex items-center font-bold ${
                    variance < 0
                      ? 'text-red-600'
                      : variance > 0
                      ? 'text-amber-700'
                      : 'text-green-700'
                  }`}
                >
                  {fmt(variance)}
                </div>
              </div>
            </div>

            {variance !== 0 && countedCash !== '' && (
              <div
                className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${
                  variance < 0
                    ? 'bg-red-50 border border-red-200 text-red-800'
                    : 'bg-amber-50 border border-amber-200 text-amber-800'
                }`}
              >
                <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                <span>
                  {variance < 0
                    ? `Cash is short by ${fmt(Math.abs(variance))}.`
                    : `Cash is over by ${fmt(variance)}.`}
                </span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gold-800 mb-1">Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="input-gold resize-none"
                placeholder="Optional explanation for any variance"
              />
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}
            {savedMsg && (
              <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                {savedMsg}
              </p>
            )}

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gold-600 hover:bg-gold-700 disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-lg"
            >
              <Save size={18} />
              {saving ? 'Saving…' : existing ? 'Update Close' : 'Save Day Close'}
            </button>
          </div>

          <div className="mt-6">
            <h3 className="font-bold text-gold-900 mb-3">Recent day closes</h3>
            {history.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gold-200 p-6 text-gold-700 text-sm">
                No day closes saved yet.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gold-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gold-100 text-gold-900">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold">Date</th>
                      <th className="text-right px-3 py-2 font-semibold">Opening</th>
                      <th className="text-right px-3 py-2 font-semibold">Expected</th>
                      <th className="text-right px-3 py-2 font-semibold">Counted</th>
                      <th className="text-right px-3 py-2 font-semibold">Variance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h) => (
                      <tr key={h.id} className="border-t border-gold-100">
                        <td className="px-3 py-2 text-gold-800 whitespace-nowrap">{h.close_date}</td>
                        <td className="px-3 py-2 text-right text-gold-700">{fmt(h.opening_cash)}</td>
                        <td className="px-3 py-2 text-right text-gold-700">{fmt(h.expected_cash)}</td>
                        <td className="px-3 py-2 text-right text-gold-700">{fmt(h.counted_cash)}</td>
                        <td
                          className={`px-3 py-2 text-right font-semibold ${
                            Number(h.variance) < 0
                              ? 'text-red-600'
                              : Number(h.variance) > 0
                              ? 'text-amber-700'
                              : 'text-green-700'
                          }`}
                        >
                          {fmt(h.variance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function Row({ label, value, bold, negative, positive }) {
  const color = negative
    ? 'text-red-600'
    : positive
    ? 'text-green-700'
    : 'text-gold-900'
  return (
    <div className="flex justify-between">
      <span className="text-gold-700">{label}</span>
      <span className={`${bold ? 'font-bold' : ''} ${color}`}>{value}</span>
    </div>
  )
}