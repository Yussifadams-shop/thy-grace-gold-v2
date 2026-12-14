import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { X } from 'lucide-react'

export default function AddUserForm({ onClose, onSaved }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('agent')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)

    const { data, error } = await supabase.functions.invoke('create-user', {
      body: {
        email: email.trim(),
        password,
        full_name: fullName.trim(),
        role,
      },
    })

    setSaving(false)

    if (error) {
      setError(error.message || 'Failed to create user')
      return
    }
    if (data?.error) {
      setError(data.error)
      return
    }

    setSuccess('User created successfully!')
    onSaved?.()
    setTimeout(() => onClose?.(), 800)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl shadow-xl border border-gold-200 max-h-[92vh] overflow-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gold-100 sticky top-0 bg-white">
          <h3 className="text-lg font-bold text-gold-900">Add User</h3>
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
              placeholder="e.g. Ama Darko"
            />
          </Field>

          <Field label="Email *">
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-gold"
              placeholder="agent@thygrace.com"
            />
          </Field>

          <Field label="Temporary Password *">
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-gold"
              placeholder="At least 6 characters"
            />
          </Field>

          <Field label="Role *">
            <select value={role} onChange={(e) => setRole(e.target.value)} className="input-gold">
              <option value="agent">Agent</option>
              <option value="admin">Admin</option>
            </select>
          </Field>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {success && (
            <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
              {success}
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
              {saving ? 'Creating…' : 'Create User'}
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