export const REPORTS = [
  {
    id: 'top-customers',
    title: 'Top Customers',
    description: 'Rank customers by completed transaction totals within a date range.',
    permission: 'reports.top_customers',
    endpoint: 'top-customers',
    salesRanking: true,
    columns: [
      ['rank', 'Rank'],
      ['custno', 'Customer no.'],
      ['custname', 'Customer'],
      ['transaction_count', 'Transactions'],
      ['total_sales', 'Total sales'],
    ],
  },
  {
    id: 'top-products',
    title: 'Top Products',
    description: 'Rank products by snapshot-priced line sales within a date range.',
    permission: 'reports.top_products',
    endpoint: 'top-products',
    salesRanking: true,
    columns: [
      ['rank', 'Rank'],
      ['prodcode', 'Product code'],
      ['product_description', 'Product'],
      ['quantity_sold', 'Quantity sold'],
      ['transaction_count', 'Transactions'],
      ['total_sales', 'Total sales'],
    ],
  },
  {
    id: 'top-sales',
    title: 'Top Sales',
    description: 'Rank completed sales transactions by total sale amount.',
    permission: 'reports.top_sales',
    endpoint: 'top-sales',
    salesRanking: true,
    columns: [
      ['rank', 'Rank'],
      ['transno', 'Transaction no.'],
      ['salesdate', 'Sales date'],
      ['custname', 'Customer'],
      ['salesperson_name', 'Salesperson'],
      ['line_item_count', 'Lines'],
      ['sales_total', 'Transaction total'],
    ],
  },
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
