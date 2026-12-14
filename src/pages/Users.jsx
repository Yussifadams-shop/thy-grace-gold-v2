import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import AddUserForm from '../components/AddUserForm'
import { Search, Shield, UserX, UserCheck, ShieldAlert, Plus } from 'lucide-react'

export default function Users() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [addOpen, setAddOpen] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setUsers(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return users
    return users.filter(
      (u) =>
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
    )
  }, [users, search])

  async function toggleActive(u) {
    if (u.id === currentUser.id) return alert("You can't deactivate your own account.")
    const next = !u.is_active
    if (!confirm(`${next ? 'Reactivate' : 'Deactivate'} ${u.full_name || u.email}?`)) return

    setBusyId(u.id)
    const { error } = await supabase.from('profiles').update({ is_active: next }).eq('id', u.id)
    setBusyId(null)

    if (error) alert(error.message)
    else setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, is_active: next } : x)))
  }

  async function toggleRole(u) {
    if (u.id === currentUser.id) return alert("You can't change your own role.")
    const next = u.role === 'admin' ? 'agent' : 'admin'
    if (!confirm(`Make ${u.full_name || u.email} an ${next}?`)) return

    setBusyId(u.id)
    const { error } = await supabase.from('profiles').update({ role: next }).eq('id', u.id)
    setBusyId(null)

    if (error) alert(error.message)
    else setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, role: next } : x)))
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gold-900">Users</h2>
          <p className="text-sm text-gold-700">
            {users.length} user{users.length === 1 ? '' : 's'} • Manage roles and access
          </p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center justify-center gap-2 bg-gold-600 hover:bg-gold-700 text-white font-semibold px-4 py-2.5 rounded-lg"
        >
          <Plus size={18} /> Add User
        </button>
      </div>

      <div className="mt-4 relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email…"
          className="input-gold pl-10"
        />
      </div>

      <div className="mt-4">
        {loading && (
          <div className="bg-white rounded-2xl border border-gold-200 p-6 text-gold-700">
            Loading users…
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
            {error}
          </div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <div className="bg-white rounded-2xl border border-gold-200 p-10 text-center text-gold-700 text-sm">
            {users.length === 0 ? 'No users yet.' : 'No matches.'}
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <>
            {/* Desktop table */}
            <div className="hidden md:block bg-white rounded-2xl border border-gold-200 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gold-100 text-gold-900">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Name</th>
                    <th className="text-left px-4 py-3 font-semibold">Email</th>
                    <th className="text-left px-4 py-3 font-semibold">Role</th>
                    <th className="text-left px-4 py-3 font-semibold">Status</th>
                    <th className="text-right px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => {
                    const isSelf = u.id === currentUser.id
                    const busy = busyId === u.id
                    return (
                      <tr key={u.id} className="border-t border-gold-100">
                        <td className="px-4 py-3 font-medium text-gold-900">
                          {u.full_name || '—'}
                          {isSelf && (
                            <span className="ml-2 text-xs bg-gold-200 text-gold-800 px-2 py-0.5 rounded-full">
                              you
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gold-700">{u.email || '—'}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full ${
                              u.role === 'admin'
                                ? 'bg-gold-200 text-gold-900'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {u.role === 'admin' && <Shield size={12} />}
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {u.is_active ? (
                            <span className="text-green-700 text-xs font-semibold">Active</span>
                          ) : (
                            <span className="text-red-600 text-xs font-semibold">Inactive</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              onClick={() => toggleRole(u)}
                              disabled={isSelf || busy}
                              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold rounded-lg border border-gold-300 text-gold-800 hover:bg-gold-50 disabled:opacity-40"
                            >
                              <ShieldAlert size={14} />
                              {u.role === 'admin' ? 'Make agent' : 'Make admin'}
                            </button>
                            <button
                              onClick={() => toggleActive(u)}
                              disabled={isSelf || busy}
                              className={`inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold rounded-lg disabled:opacity-40 ${
                                u.is_active
                                  ? 'border border-red-300 text-red-700 hover:bg-red-50'
                                  : 'border border-green-300 text-green-700 hover:bg-green-50'
                              }`}
                            >
                              {u.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                              {u.is_active ? 'Deactivate' : 'Reactivate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden space-y-3">
              {filtered.map((u) => {
                const isSelf = u.id === currentUser.id
                const busy = busyId === u.id
                return (
                  <div key={u.id} className="bg-white rounded-2xl border border-gold-200 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-gold-900 truncate">
                          {u.full_name || '—'}
                          {isSelf && (
                            <span className="ml-2 text-xs bg-gold-200 text-gold-800 px-2 py-0.5 rounded-full">
                              you
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gold-600 truncate">{u.email || '—'}</p>
                      </div>
                      <span
                        className={`inline-block px-2 py-0.5 text-xs font-semibold rounded-full ${
                          u.role === 'admin'
                            ? 'bg-gold-200 text-gold-900'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>
                    <p className="mt-2 text-xs">
                      {u.is_active ? (
                        <span className="text-green-700 font-semibold">Active</span>
                      ) : (
                        <span className="text-red-600 font-semibold">Inactive</span>
                      )}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => toggleRole(u)}
                        disabled={isSelf || busy}
                        className="flex-1 text-xs font-semibold px-2 py-2 rounded-lg border border-gold-300 text-gold-800 hover:bg-gold-50 disabled:opacity-40"
                      >
                        {u.role === 'admin' ? 'Make agent' : 'Make admin'}
                      </button>
                      <button
                        onClick={() => toggleActive(u)}
                        disabled={isSelf || busy}
                        className={`flex-1 text-xs font-semibold px-2 py-2 rounded-lg disabled:opacity-40 ${
                          u.is_active
                            ? 'border border-red-300 text-red-700 hover:bg-red-50'
                            : 'border border-green-300 text-green-700 hover:bg-green-50'
                        }`}
                      >
                        {u.is_active ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {addOpen && (
        <AddUserForm
          onClose={() => setAddOpen(false)}
          onSaved={load}
        />
      )}
    </div>
  )
}