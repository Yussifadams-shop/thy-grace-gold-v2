import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import { FileSpreadsheet, FileText } from 'lucide-react'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export default function Reports() {
  const today = new Date().toISOString().slice(0, 10)
  const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString().slice(0, 10)

  const [type, setType] = useState('transactions')
  const [fromDate, setFromDate] = useState(firstOfMonth)
  const [toDate, setToDate] = useState(today)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')

    let query
    if (type === 'transactions') {
      query = supabase
        .from('transactions')
        .select('*, customers(full_name, phone)')
        .gte('transaction_date', fromDate)
        .lte('transaction_date', toDate)
        .order('transaction_date', { ascending: false })
    } else if (type === 'expenses') {
      query = supabase
        .from('expenses')
        .select('*, expense_categories(name)')
        .gte('expense_date', fromDate)
        .lte('expense_date', toDate)
        .order('expense_date', { ascending: false })
    } else {
      query = supabase
        .from('loans')
        .select('*, customers(full_name, phone)')
        .gte('loan_date', fromDate)
        .lte('loan_date', toDate)
        .order('loan_date', { ascending: false })
    }

    const { data, error } = await query
    if (error) setError(error.message)
    else setRows(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, fromDate, toDate])

  const summary = useMemo(() => {
    if (type === 'transactions') {
      return {
        count: rows.length,
        rows: [
          { label: 'Total weight (g)', value: rows.reduce((s, r) => s + Number(r.weight_grams || 0), 0).toFixed(3) },
          { label: 'Total value (GHS)', value: rows.reduce((s, r) => s + Number(r.total_amount || 0), 0).toFixed(2) },
          { label: 'Total paid (GHS)', value: rows.reduce((s, r) => s + Number(r.paid_amount || 0), 0).toFixed(2) },
          { label: 'Outstanding balance (GHS)', value: rows.reduce((s, r) => s + Number(r.balance || 0), 0).toFixed(2) },
        ],
      }
    }
    if (type === 'expenses') {
      return {
        count: rows.length,
        rows: [
          { label: 'Total expenses (GHS)', value: rows.reduce((s, r) => s + Number(r.amount || 0), 0).toFixed(2) },
        ],
      }
    }
    return {
      count: rows.length,
      rows: [
        { label: 'Total loaned (GHS)', value: rows.reduce((s, r) => s + Number(r.amount || 0), 0).toFixed(2) },
        { label: 'Active loans', value: rows.filter((r) => r.status === 'active').length },
      ],
    }
  }, [rows, type])

  function exportExcel() {
    let sheetRows = []
    let sheetName = 'Report'

    if (type === 'transactions') {
      sheetName = 'Transactions'
      sheetRows = rows.map((r) => ({
        Date: r.transaction_date,
        Customer: r.customers?.full_name || '',
        Phone: r.customers?.phone || '',
        'Weight value': r.weight_value,
        Unit: r.weight_unit,
        'Weight (g)': Number(r.weight_grams).toFixed(3),
        Purity: r.purity,
        'Rate per gram': r.rate_per_gram,
        'Total (GHS)': r.total_amount,
        'Paid (GHS)': r.paid_amount,
        'Balance (GHS)': r.balance,
        'Payment method': r.payment_method,
        Notes: r.notes || '',
      }))
    } else if (type === 'expenses') {
      sheetName = 'Expenses'
      sheetRows = rows.map((r) => ({
        Date: r.expense_date,
        Category: r.expense_categories?.name || '',
        'Paid to': r.paid_to || '',
        Description: r.description || '',
        'Amount (GHS)': r.amount,
      }))
    } else {
      sheetName = 'Loans'
      sheetRows = rows.map((r) => ({
        'Loan date': r.loan_date,
        'Due date': r.due_date || '',
        Customer: r.customers?.full_name || '',
        Phone: r.customers?.phone || '',
        'Amount (GHS)': r.amount,
        Status: r.status,
        Notes: r.notes || '',
      }))
    }

    const wb = XLSX.utils.book_new()

    const summaryRows = [
      ['THY GRACE GOLD BUYING AGENT'],
      [`${sheetName} Report`],
      [`Period: ${fromDate} to ${toDate}`],
      [],
      ...summary.rows.map((s) => [s.label, s.value]),
    ]
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows)
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary')

    const wsDetail = XLSX.utils.json_to_sheet(sheetRows)
    XLSX.utils.book_append_sheet(wb, wsDetail, sheetName)

    const filename = `ThyGrace-${sheetName}-${fromDate}-to-${toDate}.xlsx`
    XLSX.writeFile(wb, filename)
  }

  function exportPdf() {
    const doc = new jsPDF()
    const title = type === 'transactions' ? 'Transactions' : type === 'expenses' ? 'Expenses' : 'Loans'

    // Header
    doc.setFillColor(133, 77, 14) // gold-800
    doc.rect(0, 0, 210, 28, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text('THY GRACE GOLD BUYING AGENT', 14, 12)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text(`${title} Report`, 14, 18)
    doc.text(`Period: ${fromDate} to ${toDate}`, 14, 23)

    doc.setTextColor(0, 0, 0)

    // Summary table
    autoTable(doc, {
      startY: 34,
      head: [['Summary', '']],
      body: summary.rows.map((s) => [s.label, s.value]),
      theme: 'grid',
      headStyles: { fillColor: [234, 179, 8], textColor: [66, 32, 6] },
      bodyStyles: { fontSize: 10 },
      columnStyles: { 1: { halign: 'right' } },
      margin: { left: 14, right: 14 },
    })

    // Detail table
    let head, body
    if (type === 'transactions') {
      head = [['Date', 'Customer', 'Weight', 'Rate/g', 'Total', 'Paid', 'Balance']]
      body = rows.map((r) => [
        r.transaction_date,
        r.customers?.full_name || '',
        `${Number(r.weight_value).toFixed(3)} ${r.weight_unit}`,
        Number(r.rate_per_gram).toFixed(2),
        Number(r.total_amount).toFixed(2),
        Number(r.paid_amount).toFixed(2),
        Number(r.balance).toFixed(2),
      ])
    } else if (type === 'expenses') {
      head = [['Date', 'Category', 'Paid to', 'Description', 'Amount']]
      body = rows.map((r) => [
        r.expense_date,
        r.expense_categories?.name || '',
        r.paid_to || '',
        r.description || '',
        Number(r.amount).toFixed(2),
      ])
    } else {
      head = [['Loan date', 'Due', 'Customer', 'Amount', 'Status']]
      body = rows.map((r) => [
        r.loan_date,
        r.due_date || '',
        r.customers?.full_name || '',
        Number(r.amount).toFixed(2),
        r.status,
      ])
    }

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 8,
      head,
      body,
      theme: 'striped',
      headStyles: { fillColor: [133, 77, 14], textColor: [255, 255, 255] },
      styles: { fontSize: 8 },
      margin: { left: 14, right: 14 },
    })

    // Footer
    const pageCount = doc.getNumberOfPages()
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i)
      doc.setFontSize(8)
      doc.setTextColor(120, 120, 120)
      doc.text(
        `Generated on ${new Date().toLocaleString()}  •  Page ${i} of ${pageCount}`,
        14,
        doc.internal.pageSize.height - 8
      )
    }

    doc.save(`ThyGrace-${title}-${fromDate}-to-${toDate}.pdf`)
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gold-900">Reports</h2>
          <p className="text-sm text-gold-700">Export financial data as Excel or PDF</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={exportExcel}
            disabled={loading || rows.length === 0}
            className="inline-flex items-center justify-center gap-2 bg-gold-600 hover:bg-gold-700 disabled:opacity-60 text-white font-semibold px-4 py-2.5 rounded-lg"
          >
            <FileSpreadsheet size={18} /> Export Excel
          </button>
          <button
            onClick={exportPdf}
            disabled={loading || rows.length === 0}
            className="inline-flex items-center justify-center gap-2 bg-gold-800 hover:bg-gold-900 disabled:opacity-60 text-white font-semibold px-4 py-2.5 rounded-lg"
          >
            <FileText size={18} /> Export PDF
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="block">
          <span className="block text-sm font-medium text-gold-800 mb-1">Report type</span>
          <select value={type} onChange={(e) => setType(e.target.value)} className="input-gold">
            <option value="transactions">Transactions</option>
            <option value="expenses">Expenses</option>
            <option value="loans">Loans</option>
          </select>
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-gold-800 mb-1">From</span>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="input-gold" />
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-gold-800 mb-1">To</span>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="input-gold" />
        </label>
      </div>

      <div className="mt-4 bg-white rounded-2xl border border-gold-200 p-5">
        <h3 className="font-bold text-gold-900 mb-3">
          Summary — {summary.count} record{summary.count === 1 ? '' : 's'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {summary.rows.map((s) => (
            <div key={s.label} className="flex justify-between bg-gold-50 border border-gold-200 rounded-lg px-3 py-2">
              <span className="text-sm text-gold-700">{s.label}</span>
              <span className="text-sm font-bold text-gold-900">{s.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {loading && (
          <div className="bg-white rounded-2xl border border-gold-200 p-6 text-gold-700">Loading…</div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>
        )}
        {!loading && !error && rows.length === 0 && (
          <div className="bg-white rounded-2xl border border-gold-200 p-10 text-center text-gold-700 text-sm">
            No records in this period.
          </div>
        )}
        {!loading && rows.length > 0 && (
          <div className="bg-white rounded-2xl border border-gold-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gold-100 text-gold-900">
                <tr>
                  <th className="text-left px-3 py-2 font-semibold">Date</th>
                  <th className="text-left px-3 py-2 font-semibold">
                    {type === 'expenses' ? 'Category' : 'Customer'}
                  </th>
                  <th className="text-right px-3 py-2 font-semibold">Amount (GHS)</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 100).map((r) => (
                  <tr key={r.id} className="border-t border-gold-100">
                    <td className="px-3 py-2 text-gold-800 whitespace-nowrap">
                      {type === 'expenses' ? r.expense_date : type === 'loans' ? r.loan_date : r.transaction_date}
                    </td>
                    <td className="px-3 py-2 text-gold-800">
                      {type === 'expenses' ? r.expense_categories?.name || '—' : r.customers?.full_name || '—'}
                    </td>
                    <td className="px-3 py-2 text-right font-medium text-gold-900">
                      {Number(type === 'transactions' ? r.total_amount : r.amount || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 100 && (
              <p className="text-xs text-gold-600 px-3 py-2 border-t border-gold-100">
                Showing first 100 of {rows.length} — the export contains all rows.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}