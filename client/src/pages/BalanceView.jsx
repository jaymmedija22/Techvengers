import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import '../App.css'
import './BalanceView.css'

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/sales`

function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return '—'
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value))
}

function formatDate(value) {
  if (!value) return '—'
  return new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString()
}

function getBalanceLabel(row) {
  if (!row.balance_is_complete) return 'Incomplete'
  if (Number(row.outstanding_balance) > 0) return 'Outstanding'
  if (Number(row.outstanding_balance) < 0) return 'Credit'
  return Number(row.transaction_count) === 0 ? 'No balance due' : 'Paid'
}

function getBalanceStatusClass(row) {
  if (!row.balance_is_complete) return 'incomplete'
  if (Number(row.outstanding_balance) > 0) return 'outstanding'
  if (Number(row.outstanding_balance) < 0) return 'credit'
  return 'paid'
}

function BalanceView() {
  const { user, loading: authLoading } = useAuth()
  const isSuperadmin = user?.role_name === 'Superadmin'
  const canViewBalances = isSuperadmin ||
    user?.permissions?.includes('payment.view') ||
    user?.permissions?.includes('payment.add')
  const [view, setView] = useState('transactions')
  const [transactions, setTransactions] = useState([])
  const [customers, setCustomers] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchBalances = useCallback(async (signal) => {
    setLoading(true)
    setError('')

    try {
      const [transactionResponse, customerResponse] = await Promise.all([
        fetch(`${API_URL}/balances/transactions`, {
          credentials: 'include',
          signal,
        }),
        fetch(`${API_URL}/balances/customers`, {
          credentials: 'include',
          signal,
        }),
      ])

      const responses = [
        ['transactions', transactionResponse],
        ['customers', customerResponse],
      ]
      const payloads = await Promise.all(responses.map(async ([name, response]) => {
        const contentType = response.headers.get('content-type') || ''
        if (!contentType.includes('application/json')) {
          throw new Error(`The ${name} balance service returned an invalid response.`)
        }

        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.message || `Unable to retrieve ${name} balances.`)
        }
        return data
      }))

      setTransactions(payloads[0].transactions || [])
      setCustomers(payloads[1].customers || [])
    } catch (fetchError) {
      if (fetchError.name !== 'AbortError') {
        setError(fetchError.message || 'Unable to retrieve balances.')
      }
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user || !canViewBalances) return undefined

    const controller = new AbortController()
    // The effect starts an API request; state updates occur while synchronizing fetched data.
    // oxlint-disable-next-line react/set-state-in-effect
    fetchBalances(controller.signal)
    return () => controller.abort()
  }, [user, canViewBalances, fetchBalances])

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return transactions
    return transactions.filter((transaction) => (
      [transaction.transno, transaction.custno, transaction.custname]
        .some((value) => String(value || '').toLowerCase().includes(query))
    ))
  }, [search, transactions])

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return customers
    return customers.filter((customer) => (
      [customer.custno, customer.custname]
        .some((value) => String(value || '').toLowerCase().includes(query))
    ))
  }, [search, customers])

  if (authLoading) {
    return <div className="dashboard-loading">Checking your session...</div>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!canViewBalances) {
    return (
      <main className="sales-access-denied">
        <h1>Payment access required</h1>
        <p>Your account needs View Payments or Record Payment permission to view balances.</p>
        <Link to="/home">Back to dashboard</Link>
      </main>
    )
  }

  const rows = view === 'transactions' ? filteredTransactions : filteredCustomers

  return (
    <div className="dashboard-layout">
      <main className="dashboard-main">
        <div className="dashboard-content sales-content">
          <div className="sales-page-heading">
            <div>
              <span className="sales-eyebrow">PAYMENTS AND RECEIVABLES</span>
              <h1>Balance View</h1>
              <p>Review recorded sales, payments, and outstanding balances.</p>
            </div>
            <div className="sales-header-actions">
              <Link to="/home" className="sales-secondary-button">Dashboard</Link>
              <Link to="/sales" className="sales-secondary-button">Sales</Link>
              <button
                type="button"
                className="sales-primary-button"
                onClick={() => fetchBalances()}
                disabled={loading}
              >
                {loading ? 'Refreshing…' : 'Refresh balances'}
              </button>
            </div>
          </div>

          {error && <div className="sales-alert sales-alert-error" role="alert">{error}</div>}

          <section className="sales-card" aria-label="Sales and customer balances">
            <div className="balance-toolbar">
              <div className="balance-tabs" role="tablist" aria-label="Balance type">
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === 'transactions'}
                  className={view === 'transactions' ? 'balance-tab is-active' : 'balance-tab'}
                  onClick={() => setView('transactions')}
                >
                  Transactions
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === 'customers'}
                  className={view === 'customers' ? 'balance-tab is-active' : 'balance-tab'}
                  onClick={() => setView('customers')}
                >
                  Customers
                </button>
              </div>
              <span className="sales-count">
                {rows.length} {rows.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            <label className="sales-search balance-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={view === 'transactions'
                  ? 'Search transaction or customer...'
                  : 'Search customer...'}
                aria-label={view === 'transactions'
                  ? 'Search transactions by number or customer'
                  : 'Search customers by number or name'}
              />
            </label>

            <div className="sales-table-wrap">
              <table className="sales-table balance-table">
                {view === 'transactions' ? (
                  <>
                    <thead>
                      <tr>
                        <th>TRANSACTION</th>
                        <th>SALES DATE</th>
                        <th>CUSTOMER</th>
                        <th>SALES AMOUNT</th>
                        <th>PAYMENTS RECEIVED</th>
                        <th>OUTSTANDING</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!loading && filteredTransactions.length === 0 ? (
                        <tr><td className="sales-empty" colSpan="7">No transactions found.</td></tr>
                      ) : filteredTransactions.map((transaction) => (
                        <tr key={transaction.transno}>
                          <td><strong className="sales-transaction-number">{transaction.transno}</strong></td>
                          <td>{formatDate(transaction.salesdate)}</td>
                          <td>
                            <strong>{transaction.custname || 'Unknown customer'}</strong>
                            <span className="sales-cell-secondary">{transaction.custno}</span>
                          </td>
                          <td>{formatCurrency(transaction.sales_total)}</td>
                          <td>{formatCurrency(transaction.payments_received)}</td>
                          <td className="balance-amount">{formatCurrency(transaction.outstanding_balance)}</td>
                          <td>
                            <span className={`balance-status balance-status-${transaction.balance_status}`}>
                              {getBalanceLabel(transaction)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </>
                ) : (
                  <>
                    <thead>
                      <tr>
                        <th>CUSTOMER</th>
                        <th>TRANSACTIONS</th>
                        <th>SALES AMOUNT</th>
                        <th>PAYMENTS RECEIVED</th>
                        <th>OUTSTANDING</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!loading && filteredCustomers.length === 0 ? (
                        <tr><td className="sales-empty" colSpan="6">No customers found.</td></tr>
                      ) : filteredCustomers.map((customer) => (
                        <tr key={customer.custno}>
                          <td>
                            <strong>{customer.custname || 'Unnamed customer'}</strong>
                            <span className="sales-cell-secondary">
                              {customer.custno}{customer.is_deleted ? ' · Deleted' : ''}
                            </span>
                          </td>
                          <td>{customer.transaction_count}</td>
                          <td>{formatCurrency(customer.sales_total)}</td>
                          <td>{formatCurrency(customer.payments_received)}</td>
                          <td className="balance-amount">{formatCurrency(customer.outstanding_balance)}</td>
                          <td>
                            <span className={`balance-status balance-status-${getBalanceStatusClass(customer)}`}>
                              {getBalanceLabel(customer)}
                            </span>
                            {customer.incomplete_transaction_count > 0 && (
                              <span className="sales-cell-secondary">
                                {customer.incomplete_transaction_count} incomplete transaction(s)
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </>
                )}
              </table>
            </div>

            <p className="balance-footnote">
              Balances include recorded payments. Incomplete amounts are shown as unavailable rather than estimated.
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}

export default BalanceView
