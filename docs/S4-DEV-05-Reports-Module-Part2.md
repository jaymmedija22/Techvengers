# S4-DEV-05 — Reports Module Part 2

Adds individually permissioned Top Customers, Top Products, and Top Sales
reports to the shared reports center. Each report supports an inclusive date
range and a validated Top N limit (1–100; defaults to 10 in the API).

## Ranking and total definitions

- **Top Customers** ranks customers by the sum of completed transaction totals.
  `transaction_count` counts transactions, not line items.
- **Top Products** ranks products by completed sales-line amount, with quantity
  sold as the secondary ranking and product code as the deterministic tie-break.
- **Top Sales** ranks individual completed transactions by their transaction
  total, then newest sales date, then transaction number.
- All three use immutable `unitprice` snapshots and the line amounts exposed by
  `vw_sales_line_amounts` (the sales detail and payment model introduced for
  S4). Amounts are accumulated in exact cents. These are **gross sales totals**:
  recorded payments and outstanding balances do not reduce a sale's ranking.
- Soft-deleted sales and soft-deleted sale lines are excluded. Sales with no
  active detail lines, or incomplete active line amounts/quantities, are not
  included in customer or transaction rankings. Top Products skips incomplete
  lines rather than treating an unknown line amount as zero.
- Start and end dates are required ISO dates (`YYYY-MM-DD`); both endpoints are
  included. The API applies `salesdate >= startDate` and
  `salesdate < endDate + 1 day`, validates calendar dates and rejects reversed
  ranges. `topN` must be a whole number from 1 through 100.

These definitions follow the ranking intent in
`server/db/documentation/S4-DBA-03-report-queries.sql` while ensuring the active
sale-line filters account for soft deletes. Ties are resolved consistently:
customer number, product sales then quantity then product code, and sales
total then newest date then transaction number.

## Access rights and migration

| Report | Endpoint | Required right |
| --- | --- | --- |
| Top Customers | `GET /api/reports/top-customers` | `reports.top_customers` |
| Top Products | `GET /api/reports/top-products` | `reports.top_products` |
| Top Sales | `GET /api/reports/top-sales` | `reports.top_sales` |

The three rights are already inserted by
`server/db/migrations/0003_create_roles_modules_rights_permissions.sql`; no
additional rights or schema migration is necessary. The UI lists only reports
whose individual right is assigned, and the API independently checks the
matching active, non-deleted user permission before validating filters or
querying sales data. Superadmins retain the existing report-access bypass.

## Isolated browser demo

The demo API uses only the synthetic fixtures in
`server/scripts/reportsDemoServer.js`. It replaces the database module before
loading report routes, has a fixed synthetic demo identity, and does not read
`DATABASE_URL`, open a PostgreSQL connection, or change records. Run it in one
terminal:

```text
node server/scripts/reportsDemoServer.js
```

In another terminal, start the client with the demo API explicitly configured:

```powershell
$env:VITE_API_URL = 'http://localhost:3001/api'
npm run dev -- --host localhost
```

Open `/reports` and select a Top report; sample dates are in 2026. Do not use
the production server or a real database for this demo.

## Validation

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
