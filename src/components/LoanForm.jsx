import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { X } from 'lucide-react'

export default function LoanForm({ loan, onClose, onSaved }) {
  const { user } = useAuth()
  const [customers, setCustomers] = useState([])
  const [customerId, setCustomerId] = useState('')
  const [amount, setAmount] = useState('')
  const [loanDate, setLoanDate] = useState(new Date().toISOString().slice(0, 10))
  const [dueDate, setDueDate] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isEdit = Boolean(loan)

  useEffect(() => {
    supabase
      .from('customers')
      .select('id, full_name, phone')
      .order('full_name')
      .then(({ data }) => setCustomers(data || []))
  }, [])

  useEffect(() => {
    if (loan) {
      setCustomerId(loan.customer_id || '')
      setAmount(String(loan.amount ?? ''))
      setLoanDate(loan.loan_date || new Date().toISOString().slice(0, 10))
      setDueDate(loan.due_date || '')
      setNotes(loan.notes || '')
    }
  }, [loan])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)

    const payload = {
      customer_id: customerId,
      amount: Number(amount),
      loan_date: loanDate,
      due_date: dueDate || null,
      notes: notes.trim() || null,
    }

    let res
    if (isEdit) {
      res = await supabase.from('loans').update(payload).eq('id', loan.id)
    } else {
      res = await supabase.from('loans').insert({ ...payload, created_by: user.id })
    }

    setSaving(false)
    if (res.error) return setError(res.error.message)
    onSaved?.()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-gold-200 w-full max-w-lg max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gold-100">
          <h3 className="text-lg font-bold text-gold-900">
            {isEdit ? 'Edit Loan' : 'New Loan'}
          </h3>
          <button onClick={onClose} className="text-gold-700 hover:text-gold-900">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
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
                  {c.full_name}{c.phone ? ` (${c.phone})` : ''}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Loan amount (GHS) *">
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input-gold"
              placeholder="0.00"
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Loan date *">
              <input
                required
                type="date"
                value={loanDate}
                onChange={(e) => setLoanDate(e.target.value)}
                className="input-gold"
              />
            </Field>
            <Field label="Due date">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="input-gold"
              />
            </Field>
          </div>

          <Field label="Notes">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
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
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Loan'}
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