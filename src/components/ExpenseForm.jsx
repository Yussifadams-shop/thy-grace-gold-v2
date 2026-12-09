import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { X } from 'lucide-react'

export default function ExpenseForm({ expense, onClose, onSaved }) {
  const { user } = useAuth()
  const [categories, setCategories] = useState([])
  const [categoryId, setCategoryId] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [paidTo, setPaidTo] = useState('')
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isEdit = Boolean(expense)

  useEffect(() => {
    supabase
      .from('expense_categories')
      .select('id, name')
      .order('name')
      .then(({ data }) => setCategories(data || []))
  }, [])

  useEffect(() => {
    if (expense) {
      setCategoryId(expense.category_id || '')
      setAmount(String(expense.amount ?? ''))
      setDescription(expense.description || '')
      setPaidTo(expense.paid_to || '')
      setExpenseDate(expense.expense_date || new Date().toISOString().slice(0, 10))
    }
  }, [expense])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)

    const payload = {
      category_id: categoryId,
      amount: Number(amount),
      description: description.trim() || null,
      paid_to: paidTo.trim() || null,
      expense_date: expenseDate,
    }

    let res
    if (isEdit) {
      res = await supabase.from('expenses').update(payload).eq('id', expense.id)
    } else {
      res = await supabase.from('expenses').insert({ ...payload, created_by: user.id })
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
            {isEdit ? 'Edit Expense' : 'New Expense'}
          </h3>
          <button onClick={onClose} className="text-gold-700 hover:text-gold-900">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <Field label="Category *">
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="input-gold"
            >
              <option value="">— Select category —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Amount (GHS) *">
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
            <Field label="Date *">
              <input
                required
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="input-gold"
              />
            </Field>
          </div>

          <Field label="Paid to">
            <input
              value={paidTo}
              onChange={(e) => setPaidTo(e.target.value)}
              className="input-gold"
              placeholder="e.g. Landlord, ECG, Staff name"
            />
          </Field>

          <Field label="Description">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="input-gold resize-none"
              placeholder="Optional details"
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
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Expense'}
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