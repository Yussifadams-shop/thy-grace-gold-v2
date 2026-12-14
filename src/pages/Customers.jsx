import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import CustomerForm from '../components/CustomerForm'
import { Plus, Search, Pencil, Trash2, Phone, IdCard, MapPin } from 'lucide-react'

export default function Customers() {
  const { isAdmin } = useAuth()
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  async function loadCustomers() {
    setLoading(true)
    setError('')
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setCustomers(data || [])
    setLoading(false)
  }

  useEffect(() => {
    loadCustomers()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return customers
    return customers.filter((c) =>
      [c.full_name, c.phone, c.id_number, c.address]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    )
  }, [customers, search])

  function openAdd() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(c) {
    setEditing(c)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleting) return
    const { error } = await supabase.from('customers').delete().eq('id', deleting.id)
    if (error) alert(error.message)
    else setCustomers((prev) => prev.filter((c) => c.id !== deleting.id))
    setDeleting(null)
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gold-900">Customers</h2>
          <p className="text-sm text-gold-700">
            {customers.length} customer{customers.length === 1 ? '' : 's'} on record
          </p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 bg-gold-600 hover:bg-gold-700 text-white font-semibold px-4 py-2.5 rounded-lg"
        >
          <Plus size={18} /> Add Customer
        </button>
      </div>

      <div className="mt-4 relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, phone, ID, or address…"
          className="input-gold pl-10"
        />
      </div>

      <div className="mt-4">
        {loading && (
          <div className="bg-white rounded-2xl border border-gold-200 p-6 text-gold-700">
            Loading customers…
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
              {customers.length === 0 ? 'No customers yet' : 'No matches'}
            </p>
            <p className="text-sm text-gold-600 mt-1">
              {customers.length === 0
                ? 'Click “Add Customer” to create the first one.'
                : 'Try a different search term.'}
            </p>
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
                    <th className="text-left px-4 py-3 font-semibold">Phone</th>
                    <th className="text-left px-4 py-3 font-semibold">ID Number</th>
                    <th className="text-left px-4 py-3 font-semibold">Address</th>
                    <th className="text-left px-4 py-3 font-semibold">Added</th>
                    {isAdmin && (
                      <th className="text-right px-4 py-3 font-semibold">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.id} className="border-t border-gold-100">
                      <td className="px-4 py-3 font-medium text-gold-900">{c.full_name}</td>
                      <td className="px-4 py-3 text-gold-700">{c.phone || '—'}</td>
                      <td className="px-4 py-3 text-gold-700">{c.id_number || '—'}</td>
                      <td className="px-4 py-3 text-gold-700">{c.address || '—'}</td>
                      <td className="px-4 py-3 text-gold-600 text-xs whitespace-nowrap">
                        {c.created_at ? new Date(c.created_at).toLocaleString() : '—'}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              onClick={() => openEdit(c)}
                              className="p-2 rounded-lg hover:bg-gold-100 text-gold-700"
                              title="Edit"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              onClick={() => setDeleting(c)}
                              className="p-2 rounded-lg hover:bg-red-100 text-red-600"
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden space-y-3">
              {filtered.map((c) => (
                <div key={c.id} className="bg-white rounded-2xl border border-gold-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-gold-900 truncate">{c.full_name}</p>
                      <div className="mt-1 space-y-1 text-sm text-gold-700">
                        {c.phone && (
                          <p className="flex items-center gap-1.5">
                            <Phone size={14} /> {c.phone}
                          </p>
                        )}
                        {c.id_number && (
                          <p className="flex items-center gap-1.5">
                            <IdCard size={14} /> {c.id_number}
                          </p>
                        )}
                        {c.address && (
                          <p className="flex items-center gap-1.5">
                            <MapPin size={14} /> {c.address}
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-gold-500 mt-1">
                        Added {c.created_at ? new Date(c.created_at).toLocaleString() : '—'}
                      </p>
                    </div>
                    {isAdmin && (
                      <div className="flex flex-col gap-1">
                        <button
                          onClick={() => openEdit(c)}
                          className="p-2 rounded-lg bg-gold-50 text-gold-700"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => setDeleting(c)}
                          className="p-2 rounded-lg bg-red-50 text-red-600"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {formOpen && (
        <CustomerForm
          customer={editing}
          onClose={() => setFormOpen(false)}
          onSaved={loadCustomers}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-gold-200 p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-gold-900">Delete customer?</h3>
            <p className="text-sm text-gold-700 mt-2">
              <strong>{deleting.full_name}</strong> will be permanently removed. This cannot be
              undone.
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