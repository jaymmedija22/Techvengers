import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import '../App.css'
import './SalesList.css'

const API_URL = 'http://localhost:3000/api/sales'
const EMPTY_FORM = { salesDate: '', custNo: '', empNo: '' }
const EMPTY_DETAIL_FORM = { prodCode: '', quantity: '1' }

function getLocalDate() {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

function formatDate(value) {
  if (!value) return '—'
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString()
}

function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return '—'
  return Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function SalesList() {
  const { user, loading: authLoading } = useAuth()
  const isSuperadmin = user?.role_name === 'Superadmin'
  const canViewSales = isSuperadmin || user?.permissions?.includes('sales.view')
  const canAddSale = isSuperadmin || user?.permissions?.includes('sales.add')
  const canViewDetails = isSuperadmin || user?.permissions?.includes('sale_details.view')
  const canAddDetail = isSuperadmin || user?.permissions?.includes('sale_details.add')
  const canEditDetail = isSuperadmin || user?.permissions?.includes('sale_details.edit')
  const canDeleteDetail = isSuperadmin || user?.permissions?.includes('sale_details.delete')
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
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [selectedSale, setSelectedSale] = useState(null)
  const [saleDetails, setSaleDetails] = useState([])
  const [detailProducts, setDetailProducts] = useState([])
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailSaving, setDetailSaving] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [detailForm, setDetailForm] = useState(EMPTY_DETAIL_FORM)
  const [editingProductCode, setEditingProductCode] = useState('')
  const [editingQuantity, setEditingQuantity] = useState('')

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

  async function loadSaleDetails(transno, { loadProducts = false } = {}) {
    const requests = [
      fetch(`${API_URL}/${encodeURIComponent(transno)}/details`, {
        credentials: 'include',
      }),
    ]
    if (loadProducts && canAddDetail) {
      requests.push(fetch(`${API_URL}/${encodeURIComponent(transno)}/details/options`, {
        credentials: 'include',
      }))
    }

    const responses = await Promise.all(requests)
    const data = await Promise.all(responses.map((response) => response.json()))
    if (!responses[0].ok) {
      throw new Error(data[0].message || 'Unable to retrieve sale details.')
    }
    setSelectedSale(data[0].sale)
    setSaleDetails(data[0].details || [])

    if (responses[1]) {
      if (!responses[1].ok) {
        throw new Error(data[1].message || 'Unable to load product options.')
      }
      setDetailProducts(data[1].products || [])
    }
  }

  async function openSaleDetails(sale) {
    setSelectedSale(sale)
    setSaleDetails([])
    setDetailProducts([])
    setDetailError('')
    setDetailForm(EMPTY_DETAIL_FORM)
    setEditingProductCode('')
    setDetailModalOpen(true)
    setDetailLoading(true)
    try {
      await loadSaleDetails(sale.transno, { loadProducts: true })
    } catch (loadError) {
      setDetailError(loadError.message || 'Unable to retrieve sale details.')
    } finally {
      setDetailLoading(false)
    }
  }

  async function refreshSaleDetails() {
    if (!selectedSale) return
    await loadSaleDetails(selectedSale.transno, { loadProducts: true })
  }

  async function submitNewDetail(event) {
    event.preventDefault()
    setDetailError('')
    if (!detailForm.prodCode || !detailForm.quantity) {
      setDetailError('Select a product and enter a quantity greater than zero.')
      return
    }

    setDetailSaving(true)
    try {
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(selectedSale.transno)}/details`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(detailForm),
        },
      )
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to add the sale item.')

      setDetailForm(EMPTY_DETAIL_FORM)
      await refreshSaleDetails()
      setSuccess(data.message || 'Sale item added successfully.')
    } catch (saveError) {
      setDetailError(saveError.message || 'Unable to add the sale item.')
    } finally {
      setDetailSaving(false)
    }
  }

  async function saveDetailQuantity(prodcode) {
    setDetailError('')
    setDetailSaving(true)
    try {
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(selectedSale.transno)}/details/${encodeURIComponent(prodcode)}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantity: editingQuantity }),
        },
      )
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to update the sale item.')

      setEditingProductCode('')
      setEditingQuantity('')
      await refreshSaleDetails()
      setSuccess(data.message || 'Sale item updated successfully.')
    } catch (saveError) {
      setDetailError(saveError.message || 'Unable to update the sale item.')
    } finally {
      setDetailSaving(false)
    }
  }

  async function removeDetail(prodcode) {
    if (!window.confirm(`Remove ${prodcode} from ${selectedSale.transno}?`)) return
    setDetailError('')
    setDetailSaving(true)
    try {
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(selectedSale.transno)}/details/${encodeURIComponent(prodcode)}`,
        { method: 'DELETE', credentials: 'include' },
      )
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to remove the sale item.')

      await refreshSaleDetails()
      setSuccess(data.message || 'Sale item removed successfully.')
    } catch (removeError) {
      setDetailError(removeError.message || 'Unable to remove the sale item.')
    } finally {
      setDetailSaving(false)
    }
  }

  function closeDetailsModal() {
    if (detailSaving) return
    setDetailModalOpen(false)
    setSelectedSale(null)
    setSaleDetails([])
    setDetailError('')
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
                    {canViewDetails && <th>ACTIONS</th>}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={canViewDetails ? 5 : 4} className="sales-empty">
                        Loading sales transactions…
                      </td>
                    </tr>
                  ) : sales.length === 0 ? (
                    <tr>
                      <td colSpan={canViewDetails ? 5 : 4} className="sales-empty">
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
                        {canViewDetails && (
                          <td>
                            <button
                              type="button"
                              className="sales-row-action"
                              onClick={() => openSaleDetails(sale)}
                            >
                              Manage items
                            </button>
                          </td>
                        )}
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

      {detailModalOpen && selectedSale && (
        <div className="sales-modal-overlay">
          <section
            className="sales-modal sales-details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sale-details-title"
          >
            <div className="sales-modal-heading">
              <div>
                <span className="sales-eyebrow">TRANSACTION ITEMS</span>
                <h2 id="sale-details-title">Sale {selectedSale.transno}</h2>
                <p>
                  {formatDate(selectedSale.salesdate)} · {selectedSale.custname || selectedSale.custno}
                </p>
              </div>
              <button
                type="button"
                className="sales-modal-close"
                onClick={closeDetailsModal}
                aria-label="Close sale details"
                disabled={detailSaving}
              >
                ×
              </button>
            </div>

            {detailError && (
              <div className="sales-alert sales-alert-error" role="alert">
                {detailError}
              </div>
            )}

            {detailLoading ? (
              <p className="sales-options-loading">Loading sale items…</p>
            ) : (
              <>
                <div className="sales-detail-table-wrap">
                  <table className="sales-table sales-detail-table">
                    <thead>
                      <tr>
                        <th>PRODUCT</th>
                        <th>QUANTITY</th>
                        <th>UNIT PRICE</th>
                        <th>PRICE DATE</th>
                        <th>LINE AMOUNT</th>
                        {(canEditDetail || canDeleteDetail) && <th>ACTIONS</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {saleDetails.length === 0 ? (
                        <tr>
                          <td
                            colSpan={(canEditDetail || canDeleteDetail) ? 6 : 5}
                            className="sales-empty"
                          >
                            No items have been added to this sale.
                          </td>
                        </tr>
                      ) : saleDetails.map((detail) => (
                        <tr key={detail.prodcode}>
                          <td>
                            <strong>{detail.product_description || detail.prodcode}</strong>
                            <span className="sales-cell-secondary">{detail.prodcode}</span>
                          </td>
                          <td>
                            {editingProductCode === detail.prodcode ? (
                              <input
                                className="sales-inline-quantity"
                                type="number"
                                min="0.01"
                                max="99999999.99"
                                step="0.01"
                                value={editingQuantity}
                                onChange={(event) => setEditingQuantity(event.target.value)}
                                aria-label={`Quantity for ${detail.prodcode}`}
                              />
                            ) : detail.quantity}
                          </td>
                          <td>{formatCurrency(detail.unitprice)}</td>
                          <td>{formatDate(detail.price_effdate)}</td>
                          <td>{formatCurrency(detail.line_amount)}</td>
                          {(canEditDetail || canDeleteDetail) && (
                            <td className="sales-detail-actions">
                              {editingProductCode === detail.prodcode ? (
                                <>
                                  <button
                                    type="button"
                                    className="sales-row-action"
                                    onClick={() => saveDetailQuantity(detail.prodcode)}
                                    disabled={detailSaving}
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    className="sales-row-action sales-row-action-muted"
                                    onClick={() => setEditingProductCode('')}
                                    disabled={detailSaving}
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  {canEditDetail && (
                                    <button
                                      type="button"
                                      className="sales-row-action"
                                      onClick={() => {
                                        setEditingProductCode(detail.prodcode)
                                        setEditingQuantity(String(detail.quantity))
                                      }}
                                      disabled={detailSaving}
                                    >
                                      Edit quantity
                                    </button>
                                  )}
                                  {canDeleteDetail && (
                                    <button
                                      type="button"
                                      className="sales-row-action sales-row-action-danger"
                                      onClick={() => removeDetail(detail.prodcode)}
                                      disabled={detailSaving}
                                    >
                                      Remove
                                    </button>
                                  )}
                                </>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="sales-total-row">
                  <span>
                    {selectedSale.line_item_count || 0} {Number(selectedSale.line_item_count) === 1 ? 'item' : 'items'}
                    {!selectedSale.total_is_complete && ' · Incomplete pricing'}
                  </span>
                  <strong>{formatCurrency(selectedSale.sales_total)}</strong>
                </div>

                {canAddDetail && (
                  <form className="sales-add-detail-form" onSubmit={submitNewDetail}>
                    <h3>Add sale item</h3>
                    <label className="sales-form-field">
                      <span>Product <b>*</b></span>
                      <select
                        value={detailForm.prodCode}
                        onChange={(event) => setDetailForm((previous) => ({
                          ...previous,
                          prodCode: event.target.value,
                        }))}
                        required
                      >
                        <option value="">Select a product</option>
                        {detailProducts
                          .filter((product) => !saleDetails.some((line) => line.prodcode === product.prodcode))
                          .map((product) => {
                            const hasPrice = product.unitprice !== null &&
                              product.unitprice !== undefined
                            return (
                              <option
                                key={product.prodcode}
                                value={product.prodcode}
                                disabled={!hasPrice}
                              >
                                {product.prodcode} — {product.description || 'Product'} · {hasPrice
                                  ? `${formatCurrency(product.unitprice)} effective ${formatDate(product.price_effdate)}`
                                  : 'No applicable price'}
                              </option>
                            )
                          })}
                      </select>
                    </label>
                    <label className="sales-form-field">
                      <span>Quantity <b>*</b></span>
                      <input
                        type="number"
                        min="0.01"
                        max="99999999.99"
                        step="0.01"
                        value={detailForm.quantity}
                        onChange={(event) => setDetailForm((previous) => ({
                          ...previous,
                          quantity: event.target.value,
                        }))}
                        required
                      />
                    </label>
                    <button
                      type="submit"
                      className="sales-primary-button"
                      disabled={detailSaving || detailProducts.every((product) => (
                        product.unitprice === null ||
                        product.unitprice === undefined ||
                        saleDetails.some((line) => line.prodcode === product.prodcode)
                      ))}
                    >
                      {detailSaving ? 'Saving…' : 'Add item'}
                    </button>
                  </form>
                )}
              </>
            )}

            <div className="sales-modal-actions">
              <button
                type="button"
                className="sales-secondary-button"
                onClick={closeDetailsModal}
                disabled={detailSaving}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default SalesList
