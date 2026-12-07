import assert from 'node:assert/strict'
import test from 'node:test'
import { canViewReport, getAccessibleReports, REPORTS } from './reportAccess.js'

test('report cards are individually visible only with their matching permission', () => {
  const user = {
    role_name: 'User',
    permissions: ['reports.active_employees', 'reports.all_employees'],
  }

  assert.deepEqual(
    getAccessibleReports(user).map((report) => report.id),
    ['active-employees', 'all-employees'],
  )
  assert.equal(canViewReport(user, REPORTS[0]), false)
  assert.equal(canViewReport(user, REPORTS[1]), true)
  assert.equal(canViewReport(user, REPORTS[3]), false)
})

test('missing user and missing permissions grant no report access', () => {
  assert.deepEqual(getAccessibleReports(null), [])
  assert.deepEqual(getAccessibleReports({ role_name: 'User', permissions: [] }), [])
})

test('Superadmin can access all four reports', () => {
  assert.equal(getAccessibleReports({ role_name: 'Superadmin' }).length, 4)
})
