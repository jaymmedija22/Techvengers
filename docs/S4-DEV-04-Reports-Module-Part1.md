# S4-DEV-04 — Reports Module Part 1

Implements the Product Master List, Active Employees, All Employees, and
Employee Job History reports.

## API and access rights

The authenticated API is mounted at `/api/reports`. Every endpoint checks that
the current account is active and unblocked, then checks the matching,
non-deleted user permission before executing its report query:

| Report | Endpoint | Required right |
| --- | --- | --- |
| Product Master List | `GET /api/reports/product-master-list` | `reports.product_master_list` |
| Active Employees | `GET /api/reports/active-employees` | `reports.active_employees` |
| All Employees | `GET /api/reports/all-employees` | `reports.all_employees` |
| Employee Job History | `GET /api/reports/employee-job-history` | `reports.employee_job_history` |

Employee Job History optionally accepts `?empno=00001`; omit the parameter to
retrieve history for all employees. The value is validated and passed as a
parameterized query value.

The rights are seeded by
`server/db/migrations/0003_create_roles_modules_rights_permissions.sql`. No
additional schema migration is required for a database that has applied that
migration. Superadmins retain the existing application-wide permission
bypass. Other users must receive each report right separately in the User
Management permission assignment screen. A database operator can verify the
catalogue and active assignments with:

```sql
SELECT right_code
FROM public.rights
WHERE right_code IN (
  'reports.product_master_list',
  'reports.active_employees',
  'reports.all_employees',
  'reports.employee_job_history'
)
ORDER BY right_code;

SELECT u.userid, up.right_code
FROM public.user_permission AS up
JOIN public.app_user AS u ON u.userid = up.user_id
WHERE up.is_deleted = FALSE
  AND up.right_code LIKE 'reports.%'
ORDER BY u.userid, up.right_code;
```

The application uses a server-side PostgreSQL connection for report reads;
these endpoints do not use a browser Supabase client or rely on row-level
security policies. Authorization is enforced on the API before report data is
queried. Do not expose these reads through a separate client-side database
credential.

## Data behavior and output

- Product Master List includes active and soft-deleted products with the latest
  active price effective on or before the current database date.
- Active Employees includes records with no separation date.
- All Employees includes active and separated records and exposes a derived
  active/separated status.
- Employee Job History includes each employee's effective date, job,
  department, and salary history.
- Report results are rendered as readable, horizontally scrollable tables.
  The Print / Save as PDF control opens the browser print dialog; select
  **Save as PDF** there. Print styles hide navigation and filter controls and
  repeat a compact table header.

## Validation commands

From `server/`:

```text
npm test
```

From `client/`:

```text
npm test
npm run lint
npm run build
```

The report route tests use an in-memory PostgreSQL-query fixture and do not
connect to or mutate a configured database.
