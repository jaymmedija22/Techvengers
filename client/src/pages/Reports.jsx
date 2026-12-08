import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { canViewReport, getAccessibleReports, REPORTS } from '../reportAccess'
import './Reports.css'

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/reports`

function toDateInputValue(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 10)
}

function getDefaultSalesDates() {
  const today = new Date()
  return {
    startDate: `${today.getFullYear()}-01-01`,
    endDate: toDateInputValue(today),
  }
}

function displayValue(value, key) {
  if (value === null || value === undefined || value === '') return '—'
  if (key === 'is_active') return value ? 'Active' : 'Separated'
  if (key === 'is_deleted') return value ? 'Inactive' : 'Active'
  return String(value)
}

function Reports() {
  const { user, loading } = useAuth()
  const { reportId } = useParams()
  const report = REPORTS.find((item) => item.id === reportId)
  const accessibleReports = getAccessibleReports(user)
  const allowed = canViewReport(user, report)
  const [rows, setRows] = useState([])
  const [loadingReport, setLoadingReport] = useState(false)
  const [error, setError] = useState('')
  const [employeeDraft, setEmployeeDraft] = useState('')
  const [employeeFilter, setEmployeeFilter] = useState('')
  const [salesFilterDraft, setSalesFilterDraft] = useState(() => ({
    ...getDefaultSalesDates(),
    topN: '10',
  }))
  const [salesFilters, setSalesFilters] = useState(() => ({
    ...getDefaultSalesDates(),
    topN: '10',
  }))
  const [filterError, setFilterError] = useState('')

  useEffect(() => {
    if (!report || !allowed) return undefined

    const controller = new AbortController()
    async function fetchReport() {
      setLoadingReport(true)
      setError('')
      setRows([])

      try {
        const query = new URLSearchParams()
        if (report.id === 'employee-job-history' && employeeFilter) {
          query.set('empno', employeeFilter)
        }
        if (report.salesRanking) {
          query.set('startDate', salesFilters.startDate)
          query.set('endDate', salesFilters.endDate)
          query.set('topN', salesFilters.topN)
        }
        const suffix = query.size ? `?${query.toString()}` : ''
        const response = await fetch(`${API_URL}/${report.endpoint}${suffix}`, {
          credentials: 'include',
          signal: controller.signal,
        })
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load this report.')
        }

        setRows(data.rows || [])
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Unable to load this report.')
        }
      } finally {
        if (!controller.signal.aborted) setLoadingReport(false)
      }
    }

    fetchReport()
    return () => controller.abort()
  }, [report, allowed, employeeFilter, salesFilters])

  if (loading) {
    return <main className="reports-loading">Checking your session…</main>
  }
  if (!user) return <Navigate to="/login" replace />
  if (reportId && !report) return <Navigate to="/reports" replace />

  if (report && !allowed) {
    return (
      <main className="reports-shell">
        <header className="reports-topbar">
          <Link className="reports-brand" to="/home">HOPE ERP</Link>
          <Link className="reports-back-link" to="/reports">All reports</Link>
        </header>
        <section className="reports-denied" role="alert">
          <span className="reports-denied-icon" aria-hidden="true">🔒</span>
          <p className="reports-eyebrow">ACCESS RESTRICTED</p>
          <h1>You don’t have access to this report</h1>
          <p>Your account is not assigned the permission required to view {report.title}.</p>
          <Link className="reports-button reports-button-primary" to="/reports">
            View available reports
          </Link>
        </section>
      </main>
    )
  }

  if (!report) {
    return (
      <main className="reports-shell">
        <header className="reports-topbar">
          <Link className="reports-brand" to="/home">
            <span className="reports-brand-mark">H</span>
            HOPE ERP
          </Link>
          <div className="reports-topbar-meta">
            <span>{user.firstname} {user.lastname}</span>
            <span className="reports-role">{user.role_name}</span>
          </div>
        </header>
        <section className="reports-content">
          <div className="reports-heading">
            <div>
              <p className="reports-eyebrow">REPORTING CENTER</p>
              <h1>Reports</h1>
              <p>Choose an authorized report to view, print, or save as PDF.</p>
            </div>
            <Link className="reports-button reports-button-secondary" to="/home">
              ← Dashboard
            </Link>
          </div>

          {accessibleReports.length === 0 ? (
            <section className="reports-denied reports-no-reports" role="status">
              <h2>No reports available</h2>
              <p>Your account has not been granted access to any reports. Contact an administrator if you need access.</p>
            </section>
          ) : (
            <div className="reports-grid">
              {accessibleReports.map((item, index) => (
                <Link
                  className="reports-card"
                  key={item.id}
                  to={`/reports/${item.id}`}
                >
                  <span className={`reports-card-icon reports-icon-${index + 1}`} aria-hidden="true">
                    {['↗', '▦', '↗', '▤', '♙', '▥', '↗'][index]}
                  </span>
                  <h2>{item.title}</h2>
                  <p>{item.description}</p>
                  <span className="reports-card-link">Open report <span aria-hidden="true">→</span></span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    )
  }

  const headings = report.columns
  return (
    <main className="reports-shell">
      <header className="reports-topbar">
        <Link className="reports-brand" to="/home">
          <span className="reports-brand-mark">H</span>
          HOPE ERP
        </Link>
        <div className="reports-topbar-meta">
          <span>{user.firstname} {user.lastname}</span>
          <span className="reports-role">{user.role_name}</span>
        </div>
      </header>

      <section className="reports-content">
        <div className="reports-breadcrumb">
          <Link to="/reports">Reports</Link>
          <span aria-hidden="true">/</span>
          <span>{report.title}</span>
        </div>
        <div className="reports-heading">
          <div>
            <p className="reports-eyebrow">HOPE ERP · REPORT</p>
            <h1>{report.title}</h1>
            <p>{report.description}</p>
          </div>
          <div className="reports-actions">
            <Link className="reports-button reports-button-secondary" to="/reports">
              All reports
            </Link>
            <button
              className="reports-button reports-button-primary"
              onClick={() => window.print()}
              type="button"
              disabled={loadingReport || Boolean(error)}
            >
              <span aria-hidden="true">⎙</span> Print / Save as PDF
            </button>
          </div>
        </div>

        {report.id === 'employee-job-history' && (
          <form
            className="reports-filter"
            onSubmit={(event) => {
              event.preventDefault()
              setEmployeeFilter(employeeDraft.trim().toUpperCase())
            }}
          >
            <label htmlFor="report-empno">Employee number <span>(optional)</span></label>
            <input
              id="report-empno"
              autoComplete="off"
              maxLength={5}
              onChange={(event) => setEmployeeDraft(event.target.value)}
              placeholder="All employees"
              value={employeeDraft}
            />
            <button className="reports-button reports-button-secondary" type="submit">
              Apply filter
            </button>
            {employeeFilter && (
              <button
                className="reports-clear-filter"
                onClick={() => {
                  setEmployeeDraft('')
                  setEmployeeFilter('')
                }}
                type="button"
              >
                Clear
              </button>
            )}
          </form>
        )}

        {report.salesRanking && (
          <form
            className="reports-filter reports-sales-filter"
            onSubmit={(event) => {
              event.preventDefault()
              if (!salesFilterDraft.startDate || !salesFilterDraft.endDate) {
                setFilterError('Choose both a start date and an end date.')
                return
              }
              if (salesFilterDraft.endDate < salesFilterDraft.startDate) {
                setFilterError('The end date must be on or after the start date.')
                return
              }
              if (!/^\d+$/.test(salesFilterDraft.topN) ||
                Number(salesFilterDraft.topN) < 1 ||
                Number(salesFilterDraft.topN) > 100) {
                setFilterError('Top N must be a whole number between 1 and 100.')
                return
              }
              setFilterError('')
              setSalesFilters({ ...salesFilterDraft })
            }}
          >
            <label htmlFor="report-start-date">Date range</label>
            <input
              id="report-start-date"
              type="date"
              onChange={(event) => setSalesFilterDraft((previous) => ({
                ...previous,
                startDate: event.target.value,
              }))}
              value={salesFilterDraft.startDate}
            />
            <span className="reports-filter-range-separator" aria-hidden="true">to</span>
            <label className="reports-visually-hidden" htmlFor="report-end-date">End date</label>
            <input
              id="report-end-date"
              type="date"
              onChange={(event) => setSalesFilterDraft((previous) => ({
                ...previous,
                endDate: event.target.value,
              }))}
              value={salesFilterDraft.endDate}
            />
            <label htmlFor="report-top-n">Top N</label>
            <input
              id="report-top-n"
              className="reports-top-n-input"
              type="number"
              min="1"
              max="100"
              step="1"
              onChange={(event) => setSalesFilterDraft((previous) => ({
                ...previous,
                topN: event.target.value,
              }))}
              value={salesFilterDraft.topN}
            />
            <button className="reports-button reports-button-secondary" type="submit">
              Apply filters
            </button>
            {filterError && <p className="reports-filter-error" role="alert">{filterError}</p>}
          </form>
        )}

        <section className="reports-table-card" aria-label={`${report.title} report results`}>
          <div className="reports-table-heading">
            <div>
              <h2>Report results</h2>
              <p>
                {report.salesRanking
                  ? `Inclusive period: ${salesFilters.startDate} through ${salesFilters.endDate} · Top ${salesFilters.topN}`
                  : 'Generated from the latest available records.'}
              </p>
            </div>
            <span className="reports-count">
              {loadingReport ? 'Loading…' : `${rows.length} ${rows.length === 1 ? (report.salesRanking ? 'ranked result' : 'record') : (report.salesRanking ? 'ranked results' : 'records')}`}
            </span>
          </div>

          {filterError && <p className="reports-error" role="alert">{filterError}</p>}
          {error && <p className="reports-error" role="alert">{error}</p>}
          {loadingReport ? (
            <div className="reports-empty">Loading report data…</div>
          ) : error ? null : rows.length === 0 ? (
            <div className="reports-empty">No records match this report.</div>
          ) : (
            <div className="reports-table-scroll">
              <table className="reports-table">
                <thead>
                  <tr>{headings.map(([key, title]) => <th key={key} scope="col">{title}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.map((row, rowIndex) => (
                    <tr key={`${row.transno || row.empno || row.prodcode || row.custno || 'row'}-${row.effdate || row.price_effdate || row.rank || rowIndex}`}>
                      {headings.map(([key]) => (
                        <td key={key}>{displayValue(row[key], key)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="reports-print-note">
            To save a copy, choose <strong>Save as PDF</strong> in your browser’s print dialog.
          </p>
        </section>
      </section>
    </main>
  )
}

export default Reports
