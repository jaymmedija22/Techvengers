import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import './AuditLogViewer.css'

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/audit-logs`
const EMPTY_FILTERS = {
  userId: '',
  action: '',
  module: '',
  startDate: '',
  endDate: '',
  q: '',
}

function formatTimestamp(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function AuditLogViewer() {
  const { user, loading: authLoading } = useAuth()
  const isSuperadmin = user?.role_name === 'Superadmin'
  const [options, setOptions] = useState({ users: [], actions: [], modules: [] })
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS)
  const [entries, setEntries] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 25,
    total: 0,
    totalPages: 0,
  })
  const [optionsLoading, setOptionsLoading] = useState(true)
  const [loadingEntries, setLoadingEntries] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSuperadmin) return undefined

    const controller = new AbortController()
    async function loadOptions() {
      try {
        const response = await fetch(`${API_URL}/options`, {
          credentials: 'include',
          signal: controller.signal,
        })
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.message || 'Unable to load audit log filters.')
        }
        setOptions(data.options)
      } catch (loadError) {
        if (loadError.name !== 'AbortError') {
          setError(loadError.message || 'Unable to load audit log filters.')
        }
      } finally {
        if (!controller.signal.aborted) setOptionsLoading(false)
      }
    }

    loadOptions()
    return () => controller.abort()
  }, [isSuperadmin])

  useEffect(() => {
    if (!isSuperadmin) return undefined

    const controller = new AbortController()
    async function loadEntries() {
      try {
        const query = new URLSearchParams({
          page: String(pagination.page),
          pageSize: String(pagination.pageSize),
        })
        Object.entries(filters).forEach(([key, value]) => {
          if (value) query.set(key, value)
        })

        const response = await fetch(`${API_URL}?${query.toString()}`, {
          credentials: 'include',
          signal: controller.signal,
        })
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.message || 'Unable to retrieve audit log entries.')
        }
        setEntries(data.entries || [])
        setPagination(data.pagination)
      } catch (loadError) {
        if (loadError.name !== 'AbortError') {
          setEntries([])
          setError(loadError.message || 'Unable to retrieve audit log entries.')
        }
      } finally {
        if (!controller.signal.aborted) setLoadingEntries(false)
      }
    }

    loadEntries()
    return () => controller.abort()
  }, [filters, isSuperadmin, pagination.page, pagination.pageSize])

  if (authLoading) {
    return <main className="audit-log-loading">Checking your session…</main>
  }
  if (!user) return <Navigate to="/login" replace />
  if (!isSuperadmin) {
    return (
      <main className="audit-log-shell">
        <section className="audit-log-denied" role="alert">
          <span aria-hidden="true">🔒</span>
          <p className="audit-log-eyebrow">ACCESS RESTRICTED</p>
          <h1>Superadmin access required</h1>
          <p>Only Superadmin users can view audit log records.</p>
          <Link className="audit-log-button audit-log-button-primary" to="/home">
            Back to Dashboard
          </Link>
        </section>
      </main>
    )
  }

  function updateDraft(event) {
    const { name, value } = event.target
    setDraftFilters((previous) => ({ ...previous, [name]: value }))
  }

  function applyFilters(event) {
    event.preventDefault()
    setLoadingEntries(true)
    setError('')
    setPagination((previous) => ({ ...previous, page: 1 }))
    setFilters({ ...draftFilters })
  }

  function clearFilters() {
    setLoadingEntries(true)
    setError('')
    setDraftFilters(EMPTY_FILTERS)
    setPagination((previous) => ({ ...previous, page: 1 }))
    setFilters(EMPTY_FILTERS)
  }

  return (
    <main className="audit-log-shell">
      <header className="audit-log-topbar">
        <Link className="audit-log-brand" to="/home">
          <span className="audit-log-brand-mark">H</span>
          HOPE ERP
        </Link>
        <div className="audit-log-topbar-user">
          <span>{user.firstname} {user.lastname}</span>
          <span className="audit-log-role">{user.role_name}</span>
        </div>
      </header>

      <section className="audit-log-content">
        <div className="audit-log-heading">
          <div>
            <p className="audit-log-eyebrow">SECURITY &amp; ACCOUNTABILITY</p>
            <h1>Audit Log Viewer</h1>
            <p>Review recorded permission changes and who performed them.</p>
          </div>
          <Link className="audit-log-button audit-log-button-secondary" to="/home">
            ← Dashboard
          </Link>
        </div>

        <div className="audit-log-scope-note" role="note">
          This log currently records user permission grants and revocations. Entries are read-only.
        </div>

        {error && <div className="audit-log-error" role="alert">{error}</div>}

        <form className="audit-log-filters" onSubmit={applyFilters}>
          <label>
            <span>Performed by</span>
            <select name="userId" value={draftFilters.userId} onChange={updateDraft} disabled={optionsLoading}>
              <option value="">All users</option>
              {options.users.map((option) => (
                <option key={option.user_id} value={option.user_id}>
                  {option.full_name || option.email || `User ${option.user_id}`}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Action</span>
            <select name="action" value={draftFilters.action} onChange={updateDraft} disabled={optionsLoading}>
              <option value="">All actions</option>
              {options.actions.map((action) => (
                <option key={action} value={action}>{action}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Module</span>
            <select name="module" value={draftFilters.module} onChange={updateDraft} disabled={optionsLoading}>
              <option value="">All modules</option>
              {options.modules.map((module) => (
                <option key={module.module_code} value={module.module_code}>
                  {module.module_name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>From date</span>
            <input type="date" name="startDate" value={draftFilters.startDate} onChange={updateDraft} />
          </label>
          <label>
            <span>To date</span>
            <input
              type="date"
              name="endDate"
              min={draftFilters.startDate || undefined}
              value={draftFilters.endDate}
              onChange={updateDraft}
            />
          </label>
          <label className="audit-log-search">
            <span>Search records</span>
            <input
              type="search"
              name="q"
              maxLength={120}
              placeholder="User, right, action, module…"
              value={draftFilters.q}
              onChange={updateDraft}
            />
          </label>
          <div className="audit-log-filter-actions">
            <button type="submit" className="audit-log-button audit-log-button-primary">
              Apply filters
            </button>
            <button type="button" className="audit-log-button audit-log-button-secondary" onClick={clearFilters}>
              Clear
            </button>
          </div>
        </form>

        <section className="audit-log-table-card" aria-label="Audit log records">
          <div className="audit-log-table-heading">
            <div>
              <h2>Recorded activity</h2>
              <p>{pagination.total.toLocaleString()} matching {pagination.total === 1 ? 'entry' : 'entries'}</p>
            </div>
          </div>
          <div className="audit-log-table-wrap">
            <table className="audit-log-table">
              <thead>
                <tr>
                  <th scope="col">DATE &amp; TIME</th>
                  <th scope="col">PERFORMED BY</th>
                  <th scope="col">ACTION</th>
                  <th scope="col">MODULE</th>
                  <th scope="col">AFFECTED USER / RECORD</th>
                  <th scope="col">DETAILS</th>
                </tr>
              </thead>
              <tbody>
                {loadingEntries ? (
                  <tr><td colSpan={6} className="audit-log-empty">Loading audit records…</td></tr>
                ) : entries.length === 0 ? (
                  <tr><td colSpan={6} className="audit-log-empty">No audit entries match these filters.</td></tr>
                ) : entries.map((entry) => (
                  <tr key={entry.audit_log_id}>
                    <td>{formatTimestamp(entry.changed_at)}</td>
                    <td>
                      <strong>{entry.actor_name || `User ${entry.actor_user_id}`}</strong>
                      {entry.actor_email && <small>{entry.actor_email}</small>}
                    </td>
                    <td>
                      <span className={`audit-log-action audit-log-action-${entry.action_type.toLowerCase()}`}>
                        {entry.action_type}
                      </span>
                    </td>
                    <td>{entry.module_name || entry.module_code || '—'}</td>
                    <td>
                      <strong>{entry.affected_user_name || `User ${entry.affected_record_id}`}</strong>
                      {entry.affected_user_email && <small>{entry.affected_user_email}</small>}
                      <small>Record ID: {entry.affected_record_id}</small>
                    </td>
                    <td>
                      <strong>{entry.action_description || entry.right_code}</strong>
                      {entry.action_description && <small>{entry.right_code}</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="audit-log-pagination">
            <span>
              Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
            </span>
            <div>
              <button
                type="button"
                className="audit-log-button audit-log-button-secondary"
                onClick={() => {
                  setLoadingEntries(true)
                  setPagination((previous) => ({ ...previous, page: previous.page - 1 }))
                }}
                disabled={loadingEntries || pagination.page <= 1}
              >
                Previous
              </button>
              <button
                type="button"
                className="audit-log-button audit-log-button-secondary"
                onClick={() => {
                  setLoadingEntries(true)
                  setPagination((previous) => ({ ...previous, page: previous.page + 1 }))
                }}
                disabled={loadingEntries || pagination.page >= pagination.totalPages}
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </section>
    </main>
  )
}

export default AuditLogViewer
