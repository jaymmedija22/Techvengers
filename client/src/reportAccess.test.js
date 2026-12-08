import assert from 'node:assert/strict'
import test from 'node:test'
import { canViewReport, getAccessibleReports, REPORTS } from './reportAccess.js'

test('report cards are individually visible only with their matching permission', () => {
  const user = {
    role_name: 'User',
    permissions: ['reports.top_customers', 'reports.active_employees', 'reports.all_employees'],
  }

  assert.deepEqual(
    getAccessibleReports(user).map((report) => report.id),
    ['top-customers', 'active-employees', 'all-employees'],
  )
  assert.equal(canViewReport(user, REPORTS.find((report) => report.id === 'top-products')), false)
  assert.equal(canViewReport(user, REPORTS.find((report) => report.id === 'active-employees')), true)
  assert.equal(canViewReport(user, REPORTS.find((report) => report.id === 'top-sales')), false)
})

test('missing user and missing permissions grant no report access', () => {
  assert.deepEqual(getAccessibleReports(null), [])
  assert.deepEqual(getAccessibleReports({ role_name: 'User', permissions: [] }), [])
})

test('Superadmin can access all seven reports', () => {
  assert.equal(getAccessibleReports({ role_name: 'Superadmin' }).length, 7)
})
