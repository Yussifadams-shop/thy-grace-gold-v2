import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { X } from 'lucide-react'

const UNIT_TO_GRAMS = { g: 1, lb: 453.59237, tola: 11.6638 }

export default function TransactionForm({ transaction, onClose, onSaved }) {
  const { user } = useAuth()
  const [customers, setCustomers] = useState([])
  const [customerId, setCustomerId] = useState('')
  const [weightValue, setWeightValue] = useState('')
  const [weightUnit, setWeightUnit] = useState('g')
  const [purity, setPurity] = useState('unknown')
  const [ratePerGram, setRatePerGram] = useState('')
  const [paidAmount, setPaidAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [notes, setNotes] = useState('')
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().slice(0, 10)
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isEdit = Boolean(transaction)

  useEffect(() => {
    supabase
      .from('customers')
      .select('id, full_name, phone')
      .order('full_name')
      .then(({ data }) => setCustomers(data || []))
  }, [])

  useEffect(() => {
    if (transaction) {
      setCustomerId(transaction.customer_id || '')
      setWeightValue(String(transaction.weight_value ?? ''))
      setWeightUnit(transaction.weight_unit || 'g')
      setPurity(transaction.purity || 'unknown')
      setRatePerGram(String(transaction.rate_per_gram ?? ''))
      setPaidAmount(String(transaction.paid_amount ?? ''))
      setPaymentMethod(transaction.payment_method || 'cash')
      setNotes(transaction.notes || '')
      setTransactionDate(
        transaction.transaction_date || new Date().toISOString().slice(0, 10)
      )
    }
  }, [transaction])

  const computed = useMemo(() => {
    const wv = Number(weightValue) || 0
    const rate = Number(ratePerGram) || 0
    const grams = wv * (UNIT_TO_GRAMS[weightUnit] || 1)
    const total = grams * rate
    const paid = Number(paidAmount) || 0
    return {
      grams,
      total: Math.round(total * 100) / 100,
      balance: Math.round((total - paid) * 100) / 100,
    }
  }, [weightValue, weightUnit, ratePerGram, paidAmount])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)

    const payload = {
      customer_id: customerId,
      weight_value: Number(weightValue),
      weight_unit: weightUnit,
      weight_grams: computed.grams,
      purity,
      rate_per_gram: Number(ratePerGram),
      total_amount: computed.total,
      paid_amount: Number(paidAmount) || 0,
      balance: computed.balance,
      payment_method: paymentMethod,
      notes: notes.trim() || null,
      transaction_date: transactionDate,
    }

    let res
    if (isEdit) {
      res = await supabase.from('transactions').update(payload).eq('id', transaction.id)
    } else {
      res = await supabase
        .from('transactions')
        .insert({ ...payload, created_by: user.id })
    }

    setSaving(false)
    if (res.error) return setError(res.error.message)
    onSaved?.()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-2xl sm:rounded-2xl rounded-t-2xl shadow-xl border border-gold-200 max-h-[92vh] overflow-y-auto overscroll-contain">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gold-100 sticky top-0 bg-white">
          <h3 className="text-lg font-bold text-gold-900">
            {isEdit ? 'Edit Transaction' : 'New Gold Purchase'}
          </h3>
          <button onClick={onClose} className="text-gold-700 hover:text-gold-900">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 pb-8">
          <Field label="Customer *">
            <select
              required
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="input-gold"
            >
              <option value="">— Select customer —</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name}
                  {c.phone ? ` (${c.phone})` : ''}
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Weight *">
              <input
                required
                type="number"
                step="0.001"
                min="0.001"
                value={weightValue}
                onChange={(e) => setWeightValue(e.target.value)}
                className="input-gold"
                placeholder="e.g. 2.5"
              />
            </Field>
            <Field label="Unit *">
              <select
                value={weightUnit}
                onChange={(e) => setWeightUnit(e.target.value)}
                className="input-gold"
              >
                <option value="g">Grams (g)</option>
                <option value="lb">Pounds (lb)</option>
                <option value="tola">Tola</option>
              </select>
            </Field>
            <Field label="Purity">
              <select
                value={purity}
                onChange={(e) => setPurity(e.target.value)}
                className="input-gold"
              >
                <option value="unknown">Unknown</option>
                <option value="24k">24k</option>
                <option value="22k">22k</option>
                <option value="21k">21k</option>
                <option value="18k">18k</option>
                <option value="14k">14k</option>
                <option value="other">Other</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Rate per gram (GHS) *">
              <input
                required
                type="number"
                step="0.01"
                min="0"
                value={ratePerGram}
                onChange={(e) => setRatePerGram(e.target.value)}
                className="input-gold"
                placeholder="e.g. 500"
              />
            </Field>
            <Field label="Amount paid (GHS)">
              <input
                type="number"
                step="0.01"
                min="0"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="input-gold"
                placeholder="0.00"
              />
            </Field>
          </div>

          <div className="bg-gold-50 border border-gold-200 rounded-xl p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-gold-700">Weight in grams</span>
              <span className="font-semibold text-gold-900">
                {computed.grams.toFixed(3)} g
              </span>
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-gold-700">Total value</span>
              <span className="font-semibold text-gold-900">
                GHS {computed.total.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-gold-700">Balance</span>
              <span
                className={`font-semibold ${
                  computed.balance > 0 ? 'text-red-600' : 'text-green-700'
                }`}
              >
                GHS {computed.balance.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Payment method">
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="input-gold"
              >
                <option value="cash">Cash</option>
                <option value="momo">Mobile Money</option>
                <option value="bank">Bank Transfer</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Date *">
              <input
                required
                type="date"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="input-gold"
              />
            </Field>
          </div>

          <Field label="Notes">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="input-gold resize-none"
              placeholder="Optional"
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
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Save Transaction'}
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