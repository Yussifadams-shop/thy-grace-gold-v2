import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { X } from 'lucide-react'

export default function LoanPaymentForm({ loan, remaining, onClose, onSaved }) {
  const { user } = useAuth()
  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10))
  const [method, setMethod] = useState('cash')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setAmount(remaining ? String(remaining.toFixed(2)) : '')
  }, [remaining])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const amt = Number(amount)
    if (amt <= 0) {
      setError('Amount must be greater than zero.')
      return
    }
    if (amt > remaining + 0.01) {
      setError(`Amount cannot exceed remaining balance (GHS ${remaining.toFixed(2)}).`)
      return
    }

    setSaving(true)
    const { error } = await supabase.from('loan_payments').insert({
      loan_id: loan.id,
      amount: amt,
      payment_date: paymentDate,
      method,
      notes: notes.trim() || null,
      created_by: user.id,
    })
    setSaving(false)

    if (error) return setError(error.message)
    onSaved?.()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-gold-200 w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gold-100">
          <h3 className="text-lg font-bold text-gold-900">Record Repayment</h3>
          <button onClick={onClose} className="text-gold-700 hover:text-gold-900">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-gold-50 border border-gold-200 rounded-xl p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gold-700">Remaining balance</span>
              <span className="font-bold text-gold-900">
                GHS {Number(remaining).toFixed(2)}
              </span>
            </div>
          </div>

          <Field label="Amount (GHS) *">
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input-gold"
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Date *">
              <input
                required
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="input-gold"
              />
            </Field>
            <Field label="Method">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="input-gold"
              >
                <option value="cash">Cash</option>
                <option value="momo">Mobile Money</option>
                <option value="gold">Gold</option>
                <option value="bank">Bank</option>
                <option value="other">Other</option>
              </select>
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

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-gold-300 text-gold-800 font-semibold py-2.5 rounded-lg hover:bg-gold-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-gold-600 hover:bg-gold-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg"
            >
              {saving ? 'Saving…' : 'Save Payment'}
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