import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import LoanPaymentForm from './LoanPaymentForm'
import { X, Plus, Trash2 } from 'lucide-react'

export default function LoanDetail({ loan, onClose, onChanged }) {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showPayment, setShowPayment] = useState(false)

  const totalPaid = payments.reduce((s, p) => s + Number(p.amount), 0)
  const balance = Number(loan.amount) - totalPaid
  const isPaid = balance <= 0.01

  async function loadPayments() {
    setLoading(true)
    const { data, error } = await supabase
      .from('loan_payments')
      .select('*')
      .eq('loan_id', loan.id)
      .order('payment_date', { ascending: false })
    if (error) setError(error.message)
    else setPayments(data || [])
    setLoading(false)
  }

  useEffect(() => {
    loadPayments()
  }, [loan.id])

  async function deletePayment(id) {
    if (!confirm('Delete this repayment?')) return
    const { error } = await supabase.from('loan_payments').delete().eq('id', id)
    if (error) {
      alert(error.message)
      return
    }
    loadPayments()
    onChanged?.()
  }

  async function handlePaymentSaved() {
    // After a payment is added, update loan status if fully paid
    const newTotalPaid = payments.reduce((s, p) => s + Number(p.amount), 0)
    // Refresh payment list (parent's onChanged will also reload list)
    await loadPayments()
    onChanged?.()
  }

  const fmtGHS = (n) =>
    'GHS ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-gold-200 w-full max-w-2xl max-h-[92vh] overflow-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gold-100 sticky top-0 bg-white">
          <div>
            <h3 className="text-lg font-bold text-gold-900">Loan Details</h3>
            <p className="text-xs text-gold-700">Loan date: {loan.loan_date}{loan.due_date ? ` • Due: ${loan.due_date}` : ''}</p>
          </div>
          <button onClick={onClose} className="text-gold-700 hover:text-gold-900">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-gold-50 border border-gold-200 rounded-xl p-4 space-y-2">
            <Row label="Loan amount" value={fmtGHS(loan.amount)} bold />
            <Row label="Total paid" value={fmtGHS(totalPaid)} />
            <Row
              label="Balance"
              value={fmtGHS(balance)}
              bold
              tone={isPaid ? 'green' : 'red'}
            />
            {loan.notes && (
              <p className="text-xs text-gold-700 pt-2 border-t border-gold-200">{loan.notes}</p>
            )}
          </div>

          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-gold-900">Repayments ({payments.length})</h4>
            {!isPaid && (
              <button
                onClick={() => setShowPayment(true)}
                className="inline-flex items-center gap-1 bg-gold-600 hover:bg-gold-700 text-white text-sm font-semibold px-3 py-2 rounded-lg"
              >
                <Plus size={16} /> Add Repayment
              </button>
            )}
          </div>

          {loading && <p className="text-sm text-gold-700">Loading repayments…</p>}
          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {!loading && !error && payments.length === 0 && (
            <p className="text-sm text-gold-600 text-center py-6">
              No repayments yet. Click “Add Repayment” when customer pays.
            </p>
          )}

          {payments.length > 0 && (
            <div className="border border-gold-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gold-100 text-gold-900">
                  <tr>
                    <th className="text-left px-3 py-2 font-semibold">Date</th>
                    <th className="text-left px-3 py-2 font-semibold">Method</th>
                    <th className="text-left px-3 py-2 font-semibold">Notes</th>
                    <th className="text-right px-3 py-2 font-semibold">Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-t border-gold-100">
                      <td className="px-3 py-2 text-gold-800">{p.payment_date}</td>
                      <td className="px-3 py-2 text-gold-700 capitalize">{p.method || '—'}</td>
                      <td className="px-3 py-2 text-gold-700">{p.notes || '—'}</td>
                      <td className="px-3 py-2 text-right font-semibold text-gold-900">{fmtGHS(p.amount)}</td>
                      <td className="px-2 py-2 text-right">
                        <button
                          onClick={() => deletePayment(p.id)}
                          className="p-1.5 rounded-lg hover:bg-red-100 text-red-600"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showPayment && (
        <LoanPaymentForm
          loan={loan}
          remaining={Math.max(balance, 0)}
          onClose={() => setShowPayment(false)}
          onSaved={handlePaymentSaved}
        />
      )}
    </div>
  )
}

function Row({ label, value, bold, tone }) {
  const color =
    tone === 'red' ? 'text-red-600' : tone === 'green' ? 'text-green-700' : 'text-gold-900'
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gold-700">{label}</span>
      <span className={`${bold ? 'font-bold' : ''} ${color}`}>{value}</span>
    </div>
  )
}