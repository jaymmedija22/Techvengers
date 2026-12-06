# HOPE ERP — Sprint 4 Release Checklist

**Task:** S4-SM-03 (#212)
**Project:** HOPE ERP — Techvengers
**Prepared by:** Jay M — Scrum Master
**Sprint window:** December 5–8, 2026 (per S4-SM-01 planning notes)
**Tracker snapshot checked:** December 6, 2026
**Release state:** **NOT READY / evidence incomplete** — this document is a release gate and handoff, not a claim that the release has passed.

## 1. Purpose and evidence rules

Use this checklist to decide whether the Sprint 4 build is safe to demonstrate
and release. The current issue status is taken from the GitHub Sprint 4 issue
list on December 6, 2026. A closed issue is a tracker signal only; it does not
prove that every acceptance criterion, test, or reviewer sign-off passed.
An open issue does not establish that work has started, failed, or is blocked.

This checkout contains the Sprint 4 planning notes and the mid-sprint
tracker/impediment report. No owner confirmations, test execution results,
release build evidence, or Sprint 4 UI/UX handoff files were available in the
reviewed repository/tracker evidence. Update this document only when an owner
provides evidence; include a link, test run, PR, or dated confirmation.

### Status key

- **Tracker closed** — issue is closed in GitHub; acceptance evidence still
  needs review.
- **Open — unverified** — issue is open; whether work is started or complete
  is unknown from available evidence.
- **Not verified** — artifact, environment, test result, or approval has not
  been confirmed.
- **Blocked / risk** — use only for a concrete blocker or documented risk;
  include an owner and next action.

## 2. Sprint 4 deliverable status

| Area | Issue(s) | Current evidence/status | Release evidence still required |
|---|---|---|---|
| Sales list and new-sale header | [#186 S4-DEV-01](https://github.com/jaymmedija22/Techvengers/issues/186) | **Tracker closed** | Confirm usable integrated build, transaction number, search, validation, and role access. |
| Sale details / line items | [#221 S4-DEV-02](https://github.com/jaymmedija22/Techvengers/issues/221) | **Open — unverified** | Add/edit/remove line item checks, quantity/price validation, persisted line amount and total. |
| Payment recording | [#222 S4-DEV-03](https://github.com/jaymmedija22/Techvengers/issues/222) | **Open — unverified** | Valid and invalid payment cases, persistence, date/amount rules, permissions, and balance update. |
| Reports, part 1 | [#223 S4-DEV-04](https://github.com/jaymmedija22/Techvengers/issues/223) | **Open — unverified** | Product master list, active/all employees, employee job-history report; data and access checks. |
| Reports, part 2 | [#224 S4-DEV-05](https://github.com/jaymmedija22/Techvengers/issues/224) | **Open — unverified** | Top customers/products/sales, filter and date-range checks, ranking and empty-result checks. |
| Transaction/customer balances | [#225 S4-DEV-06](https://github.com/jaymmedija22/Techvengers/issues/225) | **Open — unverified** | Verify sales, payments, outstanding amount, multiple payments, and no-payment cases. |
| Sales soft delete / restore | [#226 S4-DEV-07](https://github.com/jaymmedija22/Techvengers/issues/226) | **Open — unverified** | Authorization, hidden/restored state, preservation of child records, and audit evidence. |
| Sales totals and line amounts | [#188 S4-DBA-01](https://github.com/jaymmedija22/Techvengers/issues/188) | **Tracker closed** | Reconcile query output with the integrated application and test fixture. |
| Payment balance view | [#190 S4-DBA-02](https://github.com/jaymmedija22/Techvengers/issues/190) | **Tracker closed** | Verify against no-payment, partial-payment, and multiple-payment records. |
| Report queries | [#192 S4-DBA-03](https://github.com/jaymmedija22/Techvengers/issues/192) | **Tracker closed** | Compare all seven report results with representative fixture data and app output. |
| Audit query with filters | [#200 S4-DBA-04](https://github.com/jaymmedija22/Techvengers/issues/200) | **Tracker closed** | Verify permitted audit viewer path, filter behavior, sort order, and read-only access. |
| Sales delete rules | [#201 S4-DBA-05](https://github.com/jaymmedija22/Techvengers/issues/201) | **Tracker closed** | Confirm database protections and application soft-delete/restore behavior together. |
| Final database review | [#202 S4-DBA-06](https://github.com/jaymmedija22/Techvengers/issues/202) | **Open — unverified** | Rebuild from migrations, verify schema/seed, run backup and restore, record results. |
| UI/UX wireframes: sales, payment/balance, reports/audit | [#203](https://github.com/jaymmedija22/Techvengers/issues/203), [#205](https://github.com/jaymmedija22/Techvengers/issues/205), [#206](https://github.com/jaymmedija22/Techvengers/issues/206) | **Open — unverified**; no Sprint 4 handoff files were found in `docs/` | Designer link/handoff, validation/error/empty states, review by developer/tester. |
| High-fidelity mockups and handoff | [#208 S4-UIX-04](https://github.com/jaymmedija22/Techvengers/issues/208) | **Open — unverified** | Link final mockups/specification and show matching implemented screens. |
| UI consistency/usability pass | [#209 S4-UIX-05](https://github.com/jaymmedija22/Techvengers/issues/209) | **Open — unverified** | Record responsive, keyboard, contrast, wording, layout, and resolved-finding review. |
| Sales / price-as-of-date tests | [#215 S4-TST-01](https://github.com/jaymmedija22/Techvengers/issues/215) | **Open — unverified** | Executed cases, actual results, defects and retests. |
| Payment / balance tests | [#216 S4-TST-02](https://github.com/jaymmedija22/Techvengers/issues/216) | **Open — unverified** | Executed positive, negative, balance, and permission cases. |
| Seven report tests | [#217 S4-TST-03](https://github.com/jaymmedija22/Techvengers/issues/217) | **Open — unverified** | Results for all seven reports, filters, rankings, access, and export (if supported). |
| End-to-end workflow test | [#218 S4-TST-04](https://github.com/jaymmedija22/Techvengers/issues/218) | **Open — unverified** | Sale → lines → payment → balance → reports/audit → delete/restore result. |
| Full regression | [#219 S4-TST-05](https://github.com/jaymmedija22/Techvengers/issues/219) | **Open — unverified** | Regression coverage for previous sprint modules, linked defects, and retests. |
| Final test sign-off | [#220 S4-TST-06](https://github.com/jaymmedija22/Techvengers/issues/220) | **Open — unverified** | Dated tester recommendation, open defect list, residual-risk acceptance. |
| Sprint planning / board work | [#210 S4-SM-01](https://github.com/jaymmedija22/Techvengers/issues/210) | **Tracker closed** | Planning notes are in `docs/S4-SM-01-Sprint-4-Planning-Notes.md`; board synchronization is separately unverified. |
| Mid-sprint check / impediments | [#211 S4-SM-02](https://github.com/jaymmedija22/Techvengers/issues/211) | **Tracker closed** | Report is in `docs/S4-SM-04-Mid-Sprint-Check-and-Impediment-Log.md`; it records owner updates/board sync as outstanding. |
| Release checklist and demo | [#212 S4-SM-03](https://github.com/jaymmedija22/Techvengers/issues/212) | **Open — this documentation is prepared on the named feature branch; PR/acceptance pending** | Team review, merge/push, and evidence-backed updates to each gate. |
| Peer evaluations | [#213 S4-SM-04](https://github.com/jaymmedija22/Techvengers/issues/213); [form and collection instructions](./S4-SM-04-Final-Peer-Evaluation-Form.md) | **Open — form prepared; team setup/collection unverified** | Complete through the team-agreed, access-controlled process; do not put private evaluations in this release doc. |
| Final review / retrospective / report | [#214 S4-SM-05](https://github.com/jaymmedija22/Techvengers/issues/214) | **Open — unverified** | Record accepted outcomes, retrospective actions, and owners after release review. |

**Tracker count at snapshot:** 29 Sprint 4 issues; 8 closed and 21 open.
Those counts include planning/checkpoint/release coordination tasks as well as
feature work. No automated test pass or owner acceptance should be inferred
from the count.

## 3. Release gates

Mark each gate **PASS** only when its evidence link and reviewer/date are
recorded. Otherwise leave **PENDING**. If an issue is found, link it and state
the severity, owner, mitigation, and retest plan. Never mark a critical defect
as accepted without an explicit release decision from the authorized team.

| Gate | Checks / evidence required | Owner(s) to confirm | State |
|---|---|---|---|
| Scope and implementation | Reconcile every applicable item in section 2 with the accepted issue/PR and a testable build. Resolve the untracked audit-viewer implementation scope noted below. | Sean, Jay | PENDING |
| Basic feature testing | Review S4-TST-01 through S4-TST-03 case results; require actual pass/fail, build/commit, environment, evidence, and defect links. | Kenchie | PENDING |
| End-to-end and regression | Review S4-TST-04/#218 and S4-TST-05/#219, including retests and prior sprint smoke/regression coverage. | Kenchie, Sean | PENDING |
| Test sign-off | Require S4-TST-06/#220 with explicit recommendation and unresolved-risk disposition. | Kenchie | PENDING |
| Defects / release blockers | Triage all open defects. Confirm zero unresolved release-blocking/critical defects, or document an explicit authorized no-go/exception decision and mitigation. No current critical-bug count is evidenced. | Kenchie, Sean, Jay | PENDING |
| Migrations / schema | Confirm required migrations are versioned, ordered, reviewed, and reproducibly applied to a clean authorized test database; verify migration record and schema. | Francis | PENDING |
| Database integrity | Verify keys/constraints, sales totals, payments/balances, audit behavior, and delete restrictions with representative data. | Francis, Kenchie | PENDING |
| Backup / restore | Review `server/db/scripts/backup.ps1`, `restore.ps1`, and `test-restore-local.ps1`; execute in a disposable/authorized environment, verify restored records/schema, and attach dated log/result. Do not test by overwriting production. | Francis | PENDING |
| Access controls | Test allowed and denied roles for sales create/edit/payment, balances, reports, delete/restore, and audit. Verify server/API enforcement, not only hidden UI controls; confirm least privilege and no unauthorized data access. | Sean, Francis, Kenchie | PENDING |
| UI/UX | Review designer's linked Sprint 4 wireframes/mockups against built UI; cover responsive layout, labels, validation, focus/keyboard, loading/empty/error/success states, and usability findings. | Ace, Sean, Kenchie | PENDING |
| Demo environment / data | Use a clean, stable, non-production environment, synthetic records, working authorized demo accounts, and a reset/cleanup plan. | Sean, Francis, Kenchie | PENDING |
| Operational readiness | Confirm configuration uses the approved secret store/local environment, no secrets are committed, logs are usable, and rollback/recovery contact is known. | Sean, Francis | PENDING |
| Final review / decision | Team reviews evidence and open risks; record GO / NO-GO, attendees/approvers, decision timestamp, and follow-up owners in issue #214 or review report. | Jay and team | PENDING |

### Existing technical assets (presence is not execution evidence)

- Sales-related migrations are present in `server/db/migrations/`: `0024_sales_transaction_numbers_and_view_permission.sql`,
  `0025_sales_line_amounts_and_totals.sql`, `0026_sales_payment_balances.sql`,
  `0027_report_query_indexes.sql`, `0028_audit_log_viewer_indexes.sql`, and
  `0029_sales_child_delete_restrictions.sql`.
- Migration runner is documented in `server/README.md` and invoked from
  `server/` using `npm run migrate`. Migrations have **not** been independently
  executed or verified for this checklist.
- Backup/restore-related scripts are present at
  `server/db/scripts/backup.ps1`, `restore.ps1`, and
  `test-restore-local.ps1`. Their presence does **not** prove a successful
  backup, restore, or data-integrity check.
- Relevant SQL deliverables are present under
  `server/db/documentation/` (S4-DBA-01 through -03) and
  `server/db/queries/audit_log_viewer.sql`; integrated app behavior remains a
  separate gate.

## 4. Known gaps, risks, and blockers

1. **Implementation and test evidence is incomplete.** At the current tracker
   snapshot, the developer issues #221–#226, final DB review #202, all UI/UX
   issues #203/#205/#206/#208/#209, and all test issues #215–#220 remain open.
   The open state does not establish progress or failure; ask each owner for
   the missing evidence.
2. **Audit viewer scope/ownership needs confirmation.** Sprint planning notes
   say issue descriptions refer to “S4-DEV-08: Audit Log Viewer for
   Superadmin,” but no S4-DEV-08 implementation issue appears in the 29-issue
   Sprint 4 list. DBA query #200 is closed; that does not verify the viewer
   UI/implementation. Team must link its actual implementation/acceptance
   evidence, create and assign missing work, or explicitly confirm scope
   removal before sign-off.
3. **Project board synchronization remains unverified.** The mid-sprint report
   records that the available GitHub CLI token lacked Project scopes and board
   synchronization was not performed. Reconcile cards/columns with an
   authorized Project maintainer; do not infer board status from issue state.
4. **No confirmed critical bug count or final test recommendation is
   available.** The tester must report defects, severity, fixes, retests, and
   residual risk in #215–#220. Do not say “no critical bugs” until this is
   checked.
5. **DB readiness is not established by checked-in files alone.** Migration
   files and backup/restore scripts exist, but clean rebuild, applied schema,
   backup, restore, and restored-data validation are not evidenced here.
6. **Access and UI/UX acceptance are pending.** No role-by-role permission
   results, designer approval, or Sprint 4 UI/UX handoff is in the reviewed
   artifact set.

The mid-sprint report states there were no *tracker-reported* technical
impediments at its review snapshot. Treat this as “no technical blocker
confirmed in that evidence,” not proof that no blocker exists. Board access is
a documented coordination/access gap; audit-viewer ownership is an open
scope risk.

## 5. Safe demo identities and synthetic data

Never put live passwords, database URLs, tokens, real customer information, or
personal data in this document, source control, screenshots, or issue comments.
Provision accounts through the team's approved setup flow and deliver any
one-time secrets out of band. Do not reuse a team member's account.

Prepare these **demo-only** identities before the session; substitute the
actual configured role names after checking the environment's permissions:

| Demo identity (label only; no password stored here) | Intended use |
|---|---|
| `DEMO-SALES-OPERATOR` | Authorized sales workflow: list, create sale, manage lines, record payment. |
| `DEMO-REPORTS-READER` | Read-only report and balance access, if supported by configured rights. |
| `DEMO-SUPERADMIN` | Audit log access and authorized delete/restore administration. Use only if this is the configured Superadmin role. |
| `DEMO-UNAUTHORIZED-USER` | Negative permission tests. It must not be granted access merely to make the walkthrough convenient. |

Before presentation, verify all identities exist and have least-privilege
permissions; test both permitted and denied operations. If the application
does not support a separate reports-reader or demo account, use an approved
test role and record the actual role mapping rather than inventing one.

Create synthetic fixture records in a disposable/demo environment only:

| Fixture | Suggested value / expected result |
|---|---|
| Customer | `DEMO-CUST-001` — “HOPE Demo Customer”; fictional contact details only, or leave optional contact fields blank. |
| Product | `DEMO-PROD-001` — “HOPE Demo Item”; add a valid price-history entry effective on the chosen transaction date. |
| Transaction | Create one sale using the demo customer and product, quantity `3`, unit price `40.00`, no discount/tax unless required by the configured rules. Expected line amount and sale total: `120.00` (currency units). |
| Payment | Record one valid payment of `50.00` against that transaction. Expected paid amount: `50.00`; outstanding balance: `70.00`. |
| Reports | Ensure the fixture date falls inside the selected report filter; expected report rows/rankings must match the synthetic database contents. |
| Audit | Expected events include sale create/update, payment entry, and authorized soft delete/restore, with actor/action/time/module details available to permitted viewer. |

If the system applies taxes, discounts, rounding, currency rules, or status
constraints, ask the owner to set a compatible fixture and write down the
recomputed expected values before the demo. Avoid editing production or shared
team data. Agree who resets demo data after the session.

## 6. Team-ready confirmation and release decision

The checklist is prepared, but team coordination and acceptance have not been
claimed. Use this sequence to close the evidence gaps:

1. **Developer (Sean):** update #221–#226 with implementation/PR/build links,
   remaining work, role behavior, and any known defects. Confirm where the
   audit viewer is implemented and resolve the missing #DEV-08 reference.
2. **DB Administrator (Francis):** update #202 with applied migration list,
   clean rebuild results, integrity checks, backup/restore commands and
   sanitized evidence, and any recovery limitations.
3. **UI/UX (Ace):** link #203/#205/#206 wireframes and #208 handoff; report
   #209 usability/responsive findings and acceptance.
4. **Tester (Kenchie):** record actual test results in #215–#219 and submit
   recommendation/defect disposition in #220. Include build/commit, test
   environment, pass/fail, and retest evidence.
5. **Scrum Master / Project maintainer:** confirm board synchronization
   through someone with Project access, collect missing owner statements,
   and link this document from #212. Do not disclose private evaluation data
   in this release checklist.
6. **Final review:** the team reviews this document and the demo script,
   checks each gate and unresolved risk, records named approvers and a dated
   GO/NO-GO in #214, and assigns follow-up actions. On NO-GO, state what
   blocks release and the next review time.
7. **Share and preserve:** merge the approved documentation PR into the
   team's shared branch; verify the files are accessible in the repository
   before announcing completion. A local branch or pushed branch alone is
   not team acceptance.

### Sign-off record (complete during the actual review)

| Role | Reviewer | Decision / evidence link | Date |
|---|---|---|---|
| Developer | Pending | Pending | Pending |
| Database Administrator | Pending | Pending | Pending |
| UI/UX Designer | Pending | Pending | Pending |
| Tester | Pending | Pending | Pending |
| Scrum Master / release decision | Pending | Pending | Pending |

**Current recommendation:** **NO-GO for a release claim at this snapshot.**
Proceed with a controlled demo rehearsal only after the environment/data and
access gates are safe; do not present any unverified capability as accepted.
Change this recommendation only after the team records evidence and decision.

---

**Related document:** [HOPE ERP Sprint 4 Demo Script](S4-SM-03-HOPE-ERP-Demo-Script.md)
**Related planning:** [Sprint 4 Planning Notes](S4-SM-01-Sprint-4-Planning-Notes.md)
**Related checkpoint:** [Sprint 4 Progress Check and Impediment Log](S4-SM-04-Mid-Sprint-Check-and-Impediment-Log.md)
