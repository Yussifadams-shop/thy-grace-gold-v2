import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { X } from 'lucide-react'

export default function CustomerForm({ customer, onClose, onSaved }) {
  const { user } = useAuth()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [idNumber, setIdNumber] = useState('')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isEdit = Boolean(customer)

  useEffect(() => {
    if (customer) {
      setFullName(customer.full_name || '')
      setPhone(customer.phone || '')
      setIdNumber(customer.id_number || '')
      setAddress(customer.address || '')
      setNotes(customer.notes || '')
    }
  }, [customer])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)

    const payload = {
      full_name: fullName.trim(),
      phone: phone.trim() || null,
      id_number: idNumber.trim() || null,
      address: address.trim() || null,
      notes: notes.trim() || null,
    }

    let res
    if (isEdit) {
      res = await supabase.from('customers').update(payload).eq('id', customer.id)
    } else {
      res = await supabase.from('customers').insert({ ...payload, created_by: user.id })
    }

    setSaving(false)

    if (res.error) {
      setError(res.error.message)
      return
    }

    onSaved?.()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-gold-200 w-full max-w-lg max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gold-100">
          <h3 className="text-lg font-bold text-gold-900">
            {isEdit ? 'Edit Customer' : 'Add Customer'}
          </h3>
          <button onClick={onClose} className="text-gold-700 hover:text-gold-900">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <Field label="Full Name *">
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-gold"
              placeholder="e.g. Kofi Mensah"
            />
          </Field>

          <Field label="Phone">
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-gold"
              placeholder="e.g. 024 123 4567"
            />
          </Field>

          <Field label="ID Number (Ghana Card etc.)">
            <input
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              className="input-gold"
              placeholder="GHA-XXXXXXXXX-X"
            />
          </Field>

          <Field label="Address">
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input-gold"
              placeholder="Town / area"
            />
          </Field>

          <Field label="Notes">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="input-gold resize-none"
              placeholder="Any extra info…"
            />
          </Field>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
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
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Customer'}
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