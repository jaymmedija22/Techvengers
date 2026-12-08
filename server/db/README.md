# HOPE ERP database indexes and recovery

## Sales transaction deletion rules

Migration `0029_sales_child_delete_restrictions.sql` makes the existing
`salesdetail.transno` and `payment.transno` foreign keys explicitly
`ON DELETE RESTRICT`. Their previous PostgreSQL default was `NO ACTION`;
neither relationship cascades, and permanent deletion of a referenced sale is
rejected immediately. The sales primary key and existing child-key indexes
support these integrity checks.

The migration adds `sales.is_deleted` and `sales.deleted_at` for soft-delete
and restore workflows. A check constraint requires the timestamp to be null
for active sales and present for soft-deleted sales. Soft deletion and restore
are updates to the sales row only: detail and payment rows and their foreign
keys remain unchanged. No existing sales or child rows are deleted or rewritten
by the migration.

## Sale-detail price snapshots

Migration `0030_salesdetail_price_snapshots.sql` backfills each existing
sale-detail line from the active price history applicable on its sale date,
then replaces the `(transno, prodcode)` primary key with a generated
`sale_detail_id`. It intentionally aborts with sample transaction/product
codes if any line has no valid historical price; reconcile those rows before
retrying rather than applying a guessed snapshot. The migration changes only
the sales-detail schema and its price snapshots; it does not change sales,
payments, or price history. `vw_sales_line_amounts` and `vw_sales_totals` are
recreated to calculate amounts and totals from the stored per-line snapshots.
Multiple lines for the same product in a sale are supported, and quantity
edits retain the line's saved unit price.

Run `verification/0029_sales_delete_rules.sql` against a non-production
database with representative sales, details, and payments. It checks the
installed FK actions and orphan conditions, attempts permanent deletes of
referenced sales, exercises soft delete and restore, and checks that an
unreferenced sale can be deleted. Synthetic deletion scenarios run against
temporary tables, and the script rolls back all changes. The script does not
add application/API routes.

## Superadmin audit log viewer

The read-only Superadmin viewer is available at `/audit-logs`; its API is
`GET /api/audit-logs` and `GET /api/audit-logs/options`. The API checks the
current active database role on every request and rejects users other than
Superadmins. The entries endpoint supports actor user ID, action, module,
inclusive start date, inclusive end date, free-text search, and bounded
pagination. It never writes to the audit table.

The shared query in `queries/audit_log_viewer.sql` documents the underlying
read model. Its parameters are:

1. Actor user ID (`integer`, optional)
2. Action (`text`, optional; for example, `GRANTED` or `REVOKED`)
3. Module code (`text`, optional; for example, `hr`)
4. Inclusive start timestamp (`timestamptz`, optional)
5. Exclusive end timestamp (`timestamptz`, optional)
6. Sort direction (`ASC` or `DESC`, optional; defaults to `DESC`)

Use an exclusive end timestamp so adjacent date ranges do not overlap; for a
date-only end selection, pass midnight at the start of the following day.
Unknown sort values fall back to descending order. The query always applies a
stable audit ID tie-breaker. It does not insert, update, or delete records.

The current `audit_log` schema records permission grants and revocations and
does not contain previous/updated value columns. The query returns `NULL` for
those two fields instead of inferring values that were never recorded. It
identifies the affected record using `target_user_id` and resolves the module
through the audited right when the corresponding catalogue rows are present;
left joins preserve audit events if catalogue data is later unavailable.
Migration `0028_audit_log_viewer_indexes.sql` adds indexes for time-range,
actor, and right/module filtering.

The current `audit_log` table contains permission grants and revocations only.
The viewer labels the audited right and its module as the activity details;
it does not imply that unrelated application activities are recorded. The
query itself does not grant access to users; API authorization is mandatory.

## HR index review

Employee, department, and job identifiers are already primary keys. Job history
already has a primary key on `(empno, jobcode, effdate)`, a unique
`(empno, effdate)` index for the one-entry-per-day rule and employee timeline,
and indexes on `jobcode` and `deptcode` for foreign-key checks. Those indexes
also support the profile and timeline joins; do not add duplicate B-tree
indexes for the same leading columns.

Migration `0023_hr_search_indexes.sql` adds PostgreSQL trigram GIN indexes for
the `%term%` searches in the employee listing: employee number and names,
combined employee name, and job/department codes and labels. Existing primary
keys remain the indexes for exact ID lookups and joins. Trigram indexes improve
substring matching with terms of at least three characters; very small tables
may correctly continue to use sequential scans.

On an authorized non-production database, capture plans before and after the
index migration:

```powershell
cd server
# Set HOPE_BACKUP_DATABASE_URL through the approved secret manager in this process.
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
. .\db\scripts\_load-postgres-connection.ps1
$databaseName = Set-HopePostgresConnectionFromEnvironment -EnvironmentVariable HOPE_BACKUP_DATABASE_URL
psql --no-psqlrc --set ON_ERROR_STOP=1 --file .\db\verification\0023_hr_index_explain.sql --dbname "$databaseName"
npm run migrate
psql --no-psqlrc --set ON_ERROR_STOP=1 --file .\db\verification\0023_hr_index_explain.sql --dbname "$databaseName"
```

Compare execution time, buffers, and chosen scan/index nodes for the same
queries. The script also lists the HR indexes. Record the results against a
representative data volume; a tiny development fixture is not evidence of
production-scale latency. Migration 0023 runs `ANALYZE` on the affected tables
after index creation.

### Development-database observations

The configured development database had 40 employees, 68 job-history records,
22 jobs, and 12 departments at test time. The employee-only substring search
was a sequential scan before and after the migration: one run measured 0.94 ms
before and 0.23 ms after, but this tiny, cache-sensitive sample does not
demonstrate a reliable index speedup. The full joined listing query measured
0.99 ms after migration and also used sequential scans, which PostgreSQL
correctly prefers for these small tables. An eligibility check confirmed the
employee trigram indexes can serve a bitmap index plan. Re-run the documented
before/after procedure against production-like data before claiming a
performance improvement.

## Backup

Install PostgreSQL client tools (`pg_dump`, `pg_restore`, and `psql`) whose
major version is compatible with the database server. Set
`HOPE_BACKUP_DATABASE_URL` in the current PowerShell process through the team's
approved secret-management method. The connection URL is read from the process
environment and is not placed in the command line or printed by the script.

```powershell
# Set HOPE_BACKUP_DATABASE_URL through the approved secret manager in this process.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\db\scripts\backup.ps1
```

The script writes a timestamped custom-format dump and a SHA-256 sidecar under
`server/db/backups/`. The folder is git-ignored. The archive includes the
`public` schema objects and records used by HOPE ERP, including migrations,
application tables, and session data. PostgreSQL cluster-wide roles and server
configuration are managed separately and are not part of a database dump.
Keep backup files in approved encrypted, access-controlled storage; do not
commit them. Supabase-managed `auth` records are not included; use the approved
Supabase recovery process separately when full sign-in recovery is required.

## Restore to a disposable database

Restore is deliberately restricted to a newly created, empty, non-production
database whose name includes `test`, `sandbox`, `restore`, `local`, or `dev`.
Names containing `prod`, `production`, or `live` are rejected. The script
requires explicit disposable-target confirmation, verifies the archive
checksum and format, and checks for existing public objects before restoring.
After confirmation, it preserves the target's default `public` schema,
installs the required `pg_trgm` extension, and omits the archive's duplicate
`public` schema definition. It never uses `--clean` or drops existing objects.
The public-schema archive contains a foreign key to Supabase-managed
`auth.users`; a real restore target must provide that schema and its referenced
user records. The local disposable test creates only a minimal `auth.users(id)`
reference table and matching IDs so it can verify the foreign key. It does not
back up or restore Supabase authentication records and cannot verify sign-in.
The archive's object restore runs in one transaction and verifies essential HR
tables, row counts, and employee/auth references afterward.

For a local restore test, run the helper below. It asks for the local
PostgreSQL `postgres` password through a hidden prompt, creates a uniquely
named temporary database from `template0`, restores and verifies the backup,
then drops only that temporary database. It does not alter the local `postgres`
database or any shared database. Type `RESTORE` at the explicit confirmation.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\db\scripts\test-restore-local.ps1 -BackupFile .\db\backups\hope-erp-20261124T091057729Z.dump
```

For a team-managed test server instead, set
`HOPE_RESTORE_DATABASE_URL` and `HOPE_RESTORE_TARGET_IS_DISPOSABLE=YES` in the
process environment using the approved secret manager, then run `restore.ps1`
directly. Never paste connection URLs or passwords into chat or source control.

`-Confirm` prompts for one more explicit confirmation. A non-empty or
unrecognized database target is rejected before restore. Use a fresh database
for every recovery test; do not point this script at a production, shared
development, or otherwise active database. Restore with the same or a newer
PostgreSQL major version than the backup source.

The restore script verifies the presence of the employee, department, job,
job-history, and app-user tables; it checks the required app-user and job-history
foreign keys and validates employee/auth references. It prints restored row
counts. Verify additional application-specific objects and sign-in behavior in
the disposable environment before accepting a recovery test.

### Recovery verification status

The PowerShell scripts passed parser checks, and connection-string handling was
tested without printing credentials. `pg_dump` 17.12 created a non-empty
custom-format backup and SHA-256 sidecar from the authorized development
database. On 2026-11-24, the local isolated restore completed successfully on
PostgreSQL 17.12; it restored 40 employees, 12 departments, 22 jobs, and 68 job
history rows, verified HR and auth references, and removed its temporary
database. The local test used eight placeholder auth IDs in a minimal stub;
Supabase auth records and actual sign-in recovery remain outside this backup
and were not tested.
