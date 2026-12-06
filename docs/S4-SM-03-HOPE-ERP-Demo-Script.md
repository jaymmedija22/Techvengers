# HOPE ERP — Sprint 4 Demo Script

**Task:** S4-SM-03 (#212)
**Audience:** Techvengers team / Sprint 4 review
**Suggested duration:** 15–20 minutes, plus questions
**Demo state:** **Rehearsal outline; implementation, environment, and test readiness are not yet confirmed.**
**Companion gate:** [Sprint 4 Release Checklist](S4-SM-03-Release-Checklist.md)

## 1. Demo purpose and readiness

Demonstrate the end-to-end sales workflow in a clear, repeatable sequence:
locate a customer, create a sale, manage line items, record a payment, verify
balances and reports, review audit evidence, then demonstrate authorized soft
delete and restore. Show expected behavior as well as a permission-denied
example. Keep the walkthrough in a non-production environment using synthetic
records only.

This is a script, not proof that the screens or capabilities have passed.
Sprint 4 developer issues #221–#226, UI/UX issues #203/#205/#206/#208/#209,
database review #202, and test issues #215–#220 are open in the December 6
tracker snapshot. Rehearse only after the relevant owners confirm a testable
build and data. If a step is not implemented or does not behave as expected,
say so, record the defect, and skip rather than implying success.

### Entry checks (before presenters join)

- [ ] Release checklist gates and open risks have been reviewed.
- [ ] Demo build, commit/version, environment, and reset plan are recorded.
- [ ] Database is disposable/non-production and can be restored/reset safely.
- [ ] Migration/rebuild and backup/restore checks have owner evidence; do not
  claim these merely because scripts are present.
- [ ] Synthetic fixture data is loaded and expected outputs below match the
  configured tax/discount/currency rules.
- [ ] Demo-only accounts are provisioned through the approved setup flow;
  credentials are delivered out of band and never shown or shared in the
  script.
- [ ] Authorized and unauthorized permission checks have been rehearsed.
- [ ] Presenter has a fallback screenshot/build note, but labels it clearly if
  it substitutes for a live step.
- [ ] No customer names, employee salary details, real contacts, tokens, or
  secrets appear in the environment or shared screen.

## 2. Demo preparation

### Accounts

Use the team's actual configured role names and verify rights before the
session. The labels below are placeholders, not assertions about configured
application roles and not credentials:

| Account label | Use |
|---|---|
| `DEMO-SALES-OPERATOR` | Sales list, new sale, line items, and payment. |
| `DEMO-REPORTS-READER` | Reports and balance view, if that role exists. |
| `DEMO-SUPERADMIN` | Audit viewer and authorized soft delete/restore, only if mapped to the configured Superadmin rights. |
| `DEMO-UNAUTHORIZED-USER` | Verify denied access; do not grant rights for the demo. |

If distinct account types are unsupported, use approved non-production test
accounts and state their actual permissions. Do not share a password in the
meeting or commit one to Git.

### Synthetic data fixture

Use a demo-only customer `DEMO-CUST-001` (“HOPE Demo Customer”) and product
`DEMO-PROD-001` (“HOPE Demo Item”). Use fictional/no personal contact data.
Create a valid price-history entry of `40.00` effective on the sale date,
then create a sale with quantity `3`. With no tax/discount, the expected line
amount and sale total are `120.00`. Record a valid payment of `50.00`;
expected paid amount is `50.00` and outstanding is `70.00`.

If the configured rules impose tax, discount, rounding, currency, or
effective-date restrictions, have the developer/database owner define and
recalculate the expected values before rehearsal. Keep an existing
no-payment transaction if available to demonstrate a full outstanding
balance, but do not add unscripted records to production.

### Expected output conventions

- The application assigns a unique transaction number; show that generated
  value in the walkthrough.
- Totals and balances use the app's configured currency/format. The arithmetic
  in this script assumes no tax or discount: `3 × 40.00 = 120.00`,
  `120.00 − 50.00 = 70.00`.
- Report row counts and rankings depend on fixture contents and date range.
  State the actual fixture/filter and reconcile shown results with database
  data; do not promise a specific ranking if other records are present.
- Audit entries should show the permitted actor, action, module/record, and
  timestamp according to the actual viewer.

## 3. Workflow-sequenced walkthrough

### 0. Welcome and state the boundaries (1 minute)

**Presenter:** “This is the Sprint 4 HOPE ERP workflow in a non-production
environment. We are using fictional demo records. Tracker status and verified
release evidence are summarized in the companion checklist. We will call out
anything still pending rather than treating an open task as complete.”

Show the build/version, environment label, and the synthetic-data notice.
Do not show environment variables, database URLs, passwords, reset tokens, or
private employee information.

**Expected:** Audience can identify the environment and build; no secret or
real-person data is exposed.

### 1. Sales list and search (1–2 minutes)

1. Sign in as `DEMO-SALES-OPERATOR`.
2. Open the Sales List.
3. Search for `DEMO-CUST-001` or the prepared transaction if this screen
   supports search.
4. Point out the generated transaction number column and visible status/date
   fields, without exposing unrelated records.

**Expected:** Authorized user sees the permitted list, the fixture is
searchable, and search results match the fixture. The sales header/list is
issue #186 (tracker closed); confirm the current integrated UI before
describing it as accepted.

### 2. Create a new sale (2 minutes)

1. Choose New Sale.
2. Select `DEMO-CUST-001`, enter the agreed transaction date, and save the
   header.
3. Show the generated transaction number.
4. If the system validates required fields, briefly show a safe validation
   message only if pre-rehearsed; do not create a broken record in shared data.

**Expected:** A valid sale header is created once, associated with the demo
customer, and assigned a unique transaction number. Duplicate submission
should not create an unintended duplicate sale. Stop and record a defect if
the header cannot be saved or access is improperly granted/denied.

### 3. Add and verify sale details (2 minutes)

1. Open the new transaction and add `DEMO-PROD-001`.
2. Set quantity to `3` and select/confirm the valid effective price of
   `40.00`.
3. Save, then reopen or refresh the detail to show persistence.
4. Point out the line amount and transaction total.

**Expected:** Line amount `120.00`; sale total `120.00` under the fixture
assumptions. Invalid quantity/price should be safely rejected with clear
feedback. This work maps to #221 and remains unverified in tracker status.

### 4. Record a payment (2 minutes)

1. Open the payment entry for the transaction.
2. Enter payment `50.00` on a valid date and save once.
3. Refresh/reopen the payment history and show the persisted payment.
4. If a negative test has been pre-approved in the disposable fixture, show a
   rejected zero/negative/over-limit value and explain the actual rule.

**Expected:** One payment of `50.00` is persisted and linked to this sale; a
duplicate click does not create an unintended second payment. Do not assume
overpayment is disallowed unless business rules confirm it. Payment feature
#222 is open/unverified.

### 5. Verify transaction and customer balances (1–2 minutes)

1. Open the transaction balance view.
2. Open the customer balance view.
3. Reconcile the total, payment total, and outstanding amount.

**Expected:** Transaction total `120.00`, paid `50.00`, outstanding `70.00`
under the simple fixture assumptions. Customer balance includes the
transaction according to documented business rules. If the app differs,
capture the displayed result and create a defect; do not edit the expected
result during the presentation. Feature #225 remains open/unverified although
the base DBA balance-view issue #190 is tracker-closed.

### 6. Reports Module (2–3 minutes)

1. Sign in with an authorized reporting identity (or show reports to the
   operator only if its actual permissions permit it).
2. Open the relevant sales report and set a date range that includes the
   fixture date.
3. Show the product master report and employee reports (active/all and job
   history) only with approved non-sensitive/demo data.
4. Show top customers, top products, and top sales reports and their filters.
5. Point out how the demo sale/payment contributes to results where the
   report's definition includes it.

**Expected:** Seven planned reports are available per #192/#223/#224:
product master list, active employees, all employees, employee job history,
top customers, top products, and top sales. Filters/rankings match fixture
data. Do not disclose salary or other restricted employee data. Reports
implementation and tests (#223/#224/#217) are not verified as complete.

### 7. Audit Log Viewer (1–2 minutes)

1. Sign in as an identity confirmed to have Superadmin audit permission.
2. Open the audit viewer; filter by the demo actor/action/module/time if
   supported.
3. Locate the sale/payment events created in this walkthrough.
4. Show the result is read-only and contains only appropriately permitted
   audit data.

**Expected:** Appropriate audit rows and filters are visible to the authorized
identity; unauthorized identity cannot browse them and cannot change audit
records. The query #200 is tracker-closed, but the planning notes identify no
S4-DEV-08 implementation issue. Confirm the viewer's owner, issue, UI, and
acceptance evidence before presenting it as a delivered feature.

### 8. Soft delete and restore (2 minutes)

1. Confirm the sales operator cannot perform soft delete unless its configured
   permission explicitly allows it.
2. Sign in as the authorized administrator and soft-delete the demo
   transaction using the application's supported action.
3. Refresh the default list and show that the transaction is hidden or marked
   deleted according to the product behavior.
4. Open the restore path, restore the transaction, and verify it returns with
   its line/payment relationships intact.
5. Recheck audit history for delete/restore events.

**Expected:** Deletion is soft, authorized, and reversible; related records
are preserved. A user without the required right is denied. Do not directly
delete parent/child database records as a demo shortcut. DBA rules #201 are
tracker-closed, but developer workflow #226 and test #218 remain
unverified.

### 9. Permission-denied check and close (1 minute)

1. Sign in as `DEMO-UNAUTHORIZED-USER` or a verified least-privilege role.
2. Attempt one safe restricted action (for example audit access or a
   delete/restore control) without changing data.
3. Show the denial and sign out.
4. Summarize observed behavior, open issues, and the current release decision.

**Expected:** Access is denied at the server/API boundary as well as hidden or
disabled in the UI when appropriate. No restricted data is returned. If only
the UI hides the action but the service allows it, record a release-blocking
security defect and stop the demo. Do not perform intrusive or destructive
tests on a shared or production environment.

## 4. Presenter notes and fallback

- If a feature is missing, unstable, or not owner-confirmed, say: “This
  capability is planned for Sprint 4, but is not verified for release. We
  have recorded the gap in the release checklist/issue.” Do not simulate
  success with edited screenshots.
- If live demo environment fails, show a clearly labeled prerecorded or
  captured artifact only if it exists and is approved; state its build/date
  and that it is not a live verification.
- Record audience questions as follow-up items with an owner and issue link.
- Avoid customer deletion or database reset during the session; perform data
  cleanup afterward using the approved reset procedure.

## 5. Post-demo review

- [ ] Record demo build/commit, environment, presenters, date, and actual
  completed steps in issue #212 or the Sprint 4 review report.
- [ ] Record failures, unexpected outputs, and permission findings as issues;
  include sanitized evidence and severity.
- [ ] Confirm the demo data was restored/reset and no credential or personal
  data was exposed.
- [ ] Review remaining release gates with developer, DBA, UI/UX, tester, and
  Scrum Master.
- [ ] Record a team decision (GO / NO-GO), approvers, unresolved risk
  acceptance, and follow-up owners in #214.

**Current status:** This workflow is ready for team rehearsal after owners
confirm build, data, and access readiness. It is not a test result or release
approval.
