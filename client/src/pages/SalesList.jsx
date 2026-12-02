import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import '../App.css'
import './SalesList.css'

const API_URL = 'http://localhost:3000/api/sales'
const EMPTY_FORM = { salesDate: '', custNo: '', empNo: '' }

function getLocalDate() {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

function formatDate(value) {
  if (!value) return '—'
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString()
}

function SalesList() {
  const { user, loading: authLoading } = useAuth()
  const isSuperadmin = user?.role_name === 'Superadmin'
  const canViewSales = isSuperadmin || user?.permissions?.includes('sales.view')
  const canAddSale = isSuperadmin || user?.permissions?.includes('sales.add')
  const canAccessSales = canViewSales || canAddSale

  const [sales, setSales] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [customers, setCustomers] = useState([])
  const [employees, setEmployees] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [optionsLoading, setOptionsLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const fetchSales = useCallback(async (signal) => {
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('q', search.trim())

      const response = await fetch(
        `${API_URL}${params.size ? `?${params.toString()}` : ''}`,
        { credentials: 'include', signal },
      )
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to retrieve sales.')
      }

      setSales(data.sales || [])
    } catch (fetchError) {
      if (fetchError.name !== 'AbortError') {
        setSales([])
        setError(fetchError.message || 'Unable to retrieve sales.')
      }
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [search])

  useEffect(() => {
    const controller = new AbortController()
    if (!authLoading && user && canViewSales) {
      // Fetching here synchronizes the displayed results with auth and search state.
      // oxlint-disable-next-line react/set-state-in-effect -- Fetch state updates happen after the API request resolves.
      fetchSales(controller.signal)
    }
    return () => controller.abort()
  }, [authLoading, user, canViewSales, fetchSales])

  async function openNewSale() {
    setForm({ ...EMPTY_FORM, salesDate: getLocalDate() })
    setFormError('')
    setError('')
    setSuccess('')
    setCustomers([])
    setEmployees([])
    setModalOpen(true)
    setOptionsLoading(true)

    try {
      const response = await fetch(`${API_URL}/options`, {
        credentials: 'include',
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load sale options.')
      }

      setCustomers(data.customers || [])
      setEmployees(data.employees || [])
    } catch (optionsError) {
      setFormError(optionsError.message || 'Unable to load sale options.')
    } finally {
      setOptionsLoading(false)
    }
  }

  function closeModal() {
    if (saving) return
    setModalOpen(false)
    setForm(EMPTY_FORM)
    setFormError('')
  }

  function handleFormChange(event) {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setSuccess('')

    if (!form.salesDate || !form.custNo || !form.empNo) {
      setFormError('Sales date, customer, and salesperson are required.')
      return
    }

    setSaving(true)

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to create the sale.')
      }

      setModalOpen(false)
      setForm(EMPTY_FORM)
      setSuccess(data.message || `Sale ${data.sale.transno} created successfully.`)
      if (canViewSales) {
        setLoading(true)
        await fetchSales()
      }
    } catch (saveError) {
      setFormError(saveError.message || 'Unable to create the sale.')
    } finally {
      setSaving(false)
    }
  }

  if (authLoading) {
    return <div className="dashboard-loading">Checking your session...</div>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!canAccessSales) {
    return (
      <main className="sales-access-denied">
        <h1>Sales access required</h1>
        <p>Your account does not have permission to view sales transactions.</p>
        <Link to="/home">Back to dashboard</Link>
      </main>
    )
  }

  return (
    <div className="dashboard-layout">
      <main className="dashboard-main">
        <div className="dashboard-content sales-content">
          <div className="sales-page-heading">
            <div>
              <span className="sales-eyebrow">TRANSACTION MANAGEMENT</span>
              <h1>Sales</h1>
              <p>View and start customer sales transactions.</p>
            </div>
            <div className="sales-header-actions">
              <Link to="/home" className="sales-secondary-button">
                Dashboard
              </Link>
              {canAddSale && (
                <button
                  type="button"
                  className="sales-primary-button"
                  onClick={openNewSale}
                >
                  <span aria-hidden="true">＋</span> New Sale
                </button>
              )}
            </div>
          </div>

          {success && (
            <div className="sales-alert sales-alert-success" role="status">
              {success}
            </div>
          )}
          {error && (
            <div className="sales-alert sales-alert-error" role="alert">
              {error}
            </div>
          )}

          {canViewSales ? (
          <section className="sales-card" aria-labelledby="sales-list-heading">
            <div className="sales-card-heading">
              <div>
                <h2 id="sales-list-heading">Sales List</h2>
                <p>Search by transaction, customer, or salesperson.</p>
              </div>
              <span className="sales-count">
                {sales.length} {sales.length === 1 ? 'transaction' : 'transactions'}
              </span>
            </div>

            <label className="sales-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setLoading(true)
                  setError('')
                }}
                placeholder="Search sales..."
                aria-label="Search sales by transaction, customer, or salesperson"
              />
            </label>

            <div className="sales-table-wrap">
              <table className="sales-table">
                <thead>
                  <tr>
                    <th>TRANSACTION NO.</th>
                    <th>SALES DATE</th>
                    <th>CUSTOMER</th>
                    <th>SALESPERSON</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4" className="sales-empty">
                        Loading sales transactions…
                      </td>
                    </tr>
                  ) : sales.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="sales-empty">
                        {search ? 'No matching sales found.' : 'No sales transactions found.'}
                      </td>
                    </tr>
                  ) : (
                    sales.map((sale) => (
                      <tr key={sale.transno}>
                        <td>
                          <span className="sales-transaction-number">
                            {sale.transno}
                          </span>
                        </td>
                        <td>{formatDate(sale.salesdate)}</td>
                        <td>
                          <strong>{sale.custname || 'Unknown customer'}</strong>
                          <span className="sales-cell-secondary">{sale.custno}</span>
                        </td>
                        <td>
                          {`${sale.firstname || ''} ${sale.lastname || ''}`.trim() ||
                            sale.empno}
                          <span className="sales-cell-secondary">{sale.empno}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
          ) : (
            <section className="sales-card sales-create-only" role="status">
              <h2>Sales list access is not assigned</h2>
              <p>
                You can create a sale, but need the View Sales permission to view
                existing transactions.
              </p>
            </section>
          )}
        </div>
      </main>

      {modalOpen && (
        <div className="sales-modal-overlay">
          <section
            className="sales-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-sale-title"
          >
            <div className="sales-modal-heading">
              <div>
                <span className="sales-eyebrow">SALES TRANSACTION</span>
                <h2 id="new-sale-title">New Sale</h2>
                <p>Create a sales header to begin a transaction.</p>
              </div>
              <button
                type="button"
                className="sales-modal-close"
                onClick={closeModal}
                aria-label="Close new sale form"
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {formError && (
                <div className="sales-alert sales-alert-error" role="alert">
                  {formError}
                </div>
              )}

              <div className="sales-number-preview">
                <span className="sales-number-icon" aria-hidden="true">#</span>
                <div>
                  <span>Transaction number</span>
                  <strong>Generated automatically when saved</strong>
                </div>
              </div>

              {optionsLoading ? (
                <p className="sales-options-loading">Loading customers and salespeople…</p>
              ) : (
                <>
                  <label className="sales-form-field">
                    <span>Sales date <b>*</b></span>
                    <input
                      type="date"
                      name="salesDate"
                      value={form.salesDate}
                      onChange={handleFormChange}
                      required
                    />
                  </label>

                  <label className="sales-form-field">
                    <span>Customer <b>*</b></span>
                    <select
                      name="custNo"
                      value={form.custNo}
                      onChange={handleFormChange}
                      required
                    >
                      <option value="">Select a customer</option>
                      {customers.map((customer) => (
                        <option key={customer.custno} value={customer.custno}>
                          {customer.custno} — {customer.custname}
                        </option>
                      ))}
                    </select>
                    {customers.length === 0 && (
                      <small>No active customers are available.</small>
                    )}
                  </label>

                  <label className="sales-form-field">
                    <span>Salesperson <b>*</b></span>
                    <select
                      name="empNo"
                      value={form.empNo}
                      onChange={handleFormChange}
                      required
                    >
                      <option value="">Select a salesperson</option>
                      {employees.map((employee) => (
                        <option key={employee.empno} value={employee.empno}>
                          {employee.empno} — {employee.firstname} {employee.lastname}
                        </option>
                      ))}
                    </select>
                    {employees.length === 0 && (
                      <small>No active employees are available.</small>
                    )}
                  </label>
                </>
              )}

              <div className="sales-modal-actions">
                <button
                  type="button"
                  className="sales-secondary-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="sales-primary-button"
                  disabled={
                    saving ||
                    optionsLoading ||
                    customers.length === 0 ||
                    employees.length === 0
                  }
                >
                  {saving ? 'Saving…' : 'Create Sale'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default SalesList
