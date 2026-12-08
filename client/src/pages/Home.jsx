
import { useEffect, useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { getAccessibleReports } from '../reportAccess'

function Home() {
  const { user, loading, logout } = useAuth()
  const [error, setError] = useState('')
  const [customerStats, setCustomerStats] = useState(null)
  const [productStats, setProductStats] = useState(null)
  const [salesStats, setSalesStats] = useState(null)

  useEffect(() => {
    if (!user) return

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

    async function fetchStats(path) {
      const response = await fetch(`${apiUrl}/${path}/stats`, {
        credentials: 'include',
      })
      const contentType = response.headers.get('content-type') || ''
      if (!contentType.includes('application/json')) {
        throw new Error(`${path} totals service returned an invalid response.`)
      }

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || `Unable to retrieve ${path} totals.`)
      }

      return data.stats
    }

    async function fetchDashboardStats() {
      const results = await Promise.allSettled([
        fetchStats('customers'),
        fetchStats('products'),
        fetchStats('sales'),
      ])
      const [customers, products, sales] = results

      if (customers.status === 'fulfilled') setCustomerStats(customers.value)
      if (products.status === 'fulfilled') setProductStats(products.value)
      if (sales.status === 'fulfilled') setSalesStats(sales.value)

      const failures = results
        .filter((result) => result.status === 'rejected')
        .map((result) => result.reason.message)
      setError(failures.join(' '))
    }

    fetchDashboardStats()
  }, [user])

  async function handleLogout() {
    try {
      setError('')
      await logout()
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) {
    return <div className="dashboard-loading">Checking your session...</div>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  const fullName = `${user.firstname} ${user.lastname}`
  const initial = user.firstname?.charAt(0).toUpperCase() || 'U'
  const isAdmin = ['Admin', 'Superadmin'].includes(user.role_name)
  const canViewJobs =
    user.role_name === 'Superadmin' ||
    user.permissions?.includes('jobs.view')
  const canViewDepartments =
    user.role_name === 'Superadmin' ||
    user.permissions?.includes('departments.view')
  const canViewEmployees =
    user.role_name === 'Superadmin' ||
    user.permissions?.includes('employees.view')
  const canViewJobHistory =
    user.role_name === 'Superadmin' ||
    user.permissions?.includes('job_history.view')
  const canViewSales =
    user.role_name === 'Superadmin' ||
    user.permissions?.includes('sales.view')
  const canAddSales =
    user.role_name === 'Superadmin' ||
    user.permissions?.includes('sales.add')
  const canViewBalances =
    user.role_name === 'Superadmin' ||
    user.permissions?.includes('payment.view') ||
    user.permissions?.includes('payment.add')
  const canViewReports = getAccessibleReports(user).length > 0
  const canViewAuditLog = user.role_name === 'Superadmin'

  const modules = [
    { name: 'Customer', icon: '👥', target: '/customers' },
    { name: 'Products', icon: '📦', target: '/products' },
    ...(canViewJobs ? [{ name: 'Jobs', icon: '💼', target: '/jobs' }] : []),
    ...(canViewDepartments
      ? [{ name: 'Departments', icon: '🏢', target: '/departments' }]
      : []),
    ...(canViewEmployees
      ? [{ name: 'Employees', icon: '👤', target: '/employees' }]
      : []),
    ...(canViewJobHistory
      ? [{ name: 'Job History', icon: '🗂️', target: '/job-history' }]
      : []),
    { name: 'Human Resources', icon: '👨‍💼', target: '#human-resources' },
    ...(canViewSales || canAddSales
      ? [{ name: 'Sales', icon: '📈', target: '/sales' }]
      : []),
    ...(canViewBalances
      ? [{ name: 'Balances', icon: '💰', target: '/balances' }]
      : []),
    ...(canViewReports ? [{ name: 'Reports', icon: '📊', target: '/reports' }] : []),
    ...(canViewAuditLog
      ? [{ name: 'Audit Log', icon: '🧾', target: '/audit-logs' }]
      : []),
  ]

  const actions = [
    { name: 'View Customer', icon: '👥', target: '/customers' },
    { name: 'Manage Products', icon: '📦', target: '/products' },
    ...(canViewJobs
      ? [{ name: 'Manage Jobs', icon: '💼', target: '/jobs' }]
      : []),
    ...(canViewDepartments
      ? [{ name: 'Manage Departments', icon: '🏢', target: '/departments' }]
      : []),
    ...(canViewEmployees
      ? [{ name: 'Manage Employees', icon: '👤', target: '/employees' }]
      : []),
    ...(canViewJobHistory
      ? [{ name: 'Manage Job History', icon: '🗂️', target: '/job-history' }]
      : []),
    { name: 'Human Resources', icon: '👨‍💼', target: '#human-resources' },
    ...(canViewSales || canAddSales
      ? [{ name: 'Sales List', icon: '📈', target: '/sales' }]
      : []),
    ...(canViewReports ? [{ name: 'Reports', icon: '📊', target: '/reports' }] : []),
    ...(isAdmin
      ? [{ name: 'Manage Users', icon: '🔐', target: '/users' }]
      : []),
    ...(canViewAuditLog
      ? [{ name: 'Audit Log Viewer', icon: '🧾', target: '/audit-logs' }]
      : []),
  ]

  return (
    <div className="dashboard-layout">

      {/* LEFT SIDEBAR */}
      <aside className="dashboard-sidebar">

        <div className="dashboard-brand">
          <div className="dashboard-brand-icon">H</div>
          <span>Hope, Inc. ERP</span>
        </div>

        <nav className="sidebar-navigation">
          <a href="/home" className="sidebar-link active">
            Dashboard
          </a>
        </nav>

        {isAdmin && (
          <div className="sidebar-admin-section">
            <span className="sidebar-section-label">ADMINISTRATOR</span>
            <Link to="/users" className="sidebar-link">
              User Management
            </Link>
            {canViewAuditLog && (
              <Link to="/audit-logs" className="sidebar-link">
                Audit Log Viewer
              </Link>
            )}
          </div>
        )}

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{initial}</div>
            <div className="sidebar-user-info">
              <strong>{fullName}</strong>
              <span>{user.role_name}</span>
            </div>
          </div>

          <button className="sidebar-logout" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </aside>

      {/* MAIN DASHBOARD */}
      <main className="dashboard-main">

        {/* TOP NAVIGATION */}
        <header className="dashboard-topbar">

          <nav className="top-navigation">
            {modules.map((module) =>
              module.target.startsWith('/') ? (
                <Link key={module.name} to={module.target}>
                  {module.name}
                </Link>
              ) : (
                <a key={module.name} href={module.target}>
                  {module.name}
                </a>
              )
            )}
          </nav>

          <span className="topbar-role">
            {user.role_name?.toUpperCase()}
          </span>

        </header>

        <div className="dashboard-content">

          {error && (
            <p className="dashboard-error" role="alert">
              {error}
            </p>
          )}

          {/* WELCOME BANNER */}
          <section className="dashboard-welcome">
            <h1>Welcome back, {user.firstname}!</h1>
            <p>
              You have full system access. You can manage all modules
              and assign roles to any user.
            </p>
          </section>

          {/* STATISTICS */}
          <section className="dashboard-stats">

            <div className="dashboard-stat-card">
              <div className="stat-details">
                <span>Total Customers</span>
                <strong>{customerStats?.total ?? '—'}</strong>
                <small>{customerStats ? `${customerStats.deleted} Inactive` : 'Loading...'}</small>
              </div>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-details">
                <span>Products</span>
                <strong>{productStats?.active ?? '—'}</strong>
                <small>Active products</small>
              </div>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-details">
                <span>Sales Transactions</span>
                <strong>{salesStats?.non_deleted_transactions ?? '—'}</strong>
                <small>Non-deleted transactions</small>
              </div>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-details">
                <span>Revenue (Since 2010)</span>
                <strong>
                  {salesStats
                    ? new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: 'USD',
                        maximumFractionDigits: 2,
                      }).format(Number(salesStats.revenue_all_time))
                    : '—'}
                </strong>
                <small>Complete sales totals</small>
              </div>
            </div>

          </section>

          {/* QUICK ACTIONS */}
          <section className="quick-actions-section" id="quick-actions">

            <h2>Quick Actions</h2>

           <div className="quick-actions-grid">
  {actions.map((action) =>
    action.target.startsWith('/') ? (
      <Link
        to={action.target}
        className="quick-action-card"
        key={action.name}
      >
        <span>{action.icon}</span>
        {action.name}
      </Link>
    ) : (
      <a
        href={action.target}
        className="quick-action-card"
        key={action.name}
      >
        <span>{action.icon}</span>
        {action.name}
      </a>
    )
  )}
</div>

          </section>

        </div>
      </main>
    </div>
  )
}

export default Home
