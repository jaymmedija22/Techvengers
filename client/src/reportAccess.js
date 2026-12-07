export const REPORTS = [
  {
    id: 'product-master-list',
    title: 'Product Master List',
    description: 'Browse product details, availability, and current pricing.',
    permission: 'reports.product_master_list',
    endpoint: 'product-master-list',
    columns: [
      ['prodcode', 'Product code'],
      ['description', 'Description'],
      ['unit', 'Unit'],
      ['unitprice', 'Current price'],
      ['price_effdate', 'Price effective'],
      ['is_deleted', 'Record status'],
    ],
  },
  {
    id: 'active-employees',
    title: 'Active Employees',
    description: 'Review current employees and their employment details.',
    permission: 'reports.active_employees',
    endpoint: 'active-employees',
    columns: [
      ['empno', 'Employee no.'],
      ['firstname', 'First name'],
      ['lastname', 'Last name'],
      ['gender', 'Gender'],
      ['birthdate', 'Birth date'],
      ['hiredate', 'Hire date'],
    ],
  },
  {
    id: 'all-employees',
    title: 'All Employees',
    description: 'View active and separated employees in one register.',
    permission: 'reports.all_employees',
    endpoint: 'all-employees',
    columns: [
      ['empno', 'Employee no.'],
      ['firstname', 'First name'],
      ['lastname', 'Last name'],
      ['gender', 'Gender'],
      ['birthdate', 'Birth date'],
      ['hiredate', 'Hire date'],
      ['sepdate', 'Separation date'],
      ['is_active', 'Status'],
    ],
  },
  {
    id: 'employee-job-history',
    title: 'Employee Job History',
    description: 'Review historical job, department, and salary assignments.',
    permission: 'reports.employee_job_history',
    endpoint: 'employee-job-history',
    columns: [
      ['empno', 'Employee no.'],
      ['firstname', 'First name'],
      ['lastname', 'Last name'],
      ['effdate', 'Effective date'],
      ['jobcode', 'Job code'],
      ['jobdesc', 'Job title'],
      ['deptcode', 'Department code'],
      ['deptname', 'Department'],
      ['salary', 'Salary'],
    ],
  },
]

export function canViewReport(user, report) {
  return Boolean(
    user &&
      report &&
      (user.role_name === 'Superadmin' ||
        user.permissions?.includes(report.permission)),
  )
}

export function getAccessibleReports(user) {
  return REPORTS.filter((report) => canViewReport(user, report))
}
