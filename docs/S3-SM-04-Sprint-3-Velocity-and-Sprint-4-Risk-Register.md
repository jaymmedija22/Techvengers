# HOPE ERP — Sprint 3 Velocity and Sprint 4 Risk Register

**Task ID:** S3-SM-04
**Project:** HOPE ERP
**Team:** Techvengers
**Prepared by:** Jay M — Scrum Master
**Review date:** December 2, 2026
**Status:** Issue-tracker analysis complete; estimates, capacity, and board data need team confirmation

---

## 1. Executive Summary

The latest GitHub issue snapshot shows **25 of 30 Sprint 3 tasks closed** and **5 open**. The Sprint 3 planning register contains **113 proposed story points**, but it explicitly says those estimates are unapproved planning proposals. Applying those proposals to the current issue states gives **97 provisionally completed points** and **16 provisionally remaining points** (85.8% by proposed points); this is not verified actual story-point velocity.

Neither Sprint 2 nor Sprint 3 has a verified, team-approved story-point baseline in the records reviewed. Sprint 2's historical velocity document reports task-count progress at a mid-sprint snapshot, not story points or final sprint throughput. Sprint dates, team capacity, and Project board fields are not confirmed. Sprint 4 commitment should therefore be based on owner-confirmed estimates and availability, not the provisional point total or issue-count percentage alone.

## 2. Sprint 3 Workload and Completion

The issue states and assignees below were reviewed on December 2, 2026. Story-point values come from the Sprint 3 planning notes and remain **proposed**. Closed issue state is used only as a tracker completion signal; it is not independent verification of acceptance or delivery evidence.

| Role | Proposed planned points | Closed issues / proposed points | Open issues / proposed points | Completion by proposed points |
|---|---:|---:|---:|---:|
| Developer | 39 | 8 / 39 | 0 / 0 | 100% |
| Database Administrator | 16 | 6 / 16 | 0 / 0 | 100% |
| UI/UX Designer | 19 | 5 / 19 | 0 / 0 | 100% |
| Tester | 26 | 4 / 18 | 2 / 8 | 69.2% |
| Scrum Master | 13 | 2 / 5 | 3 / 8 | 38.5% |
| **Total** | **113** | **25 / 97** | **5 / 16** | **85.8%** |

**Provisional calculation:** completed proposed points = 39 + 16 + 19 + 18 + 5 = **97**; remaining proposed points = 8 + 8 = **16**; total proposed workload = **113**. Provisional completion = 97 / 113 = **85.8%**.

The five currently open issues are:

- [S3-TST-05 (#170) — Regression Test of Sprints 1–2](https://github.com/jaymmedija22/Techvengers/issues/170), assigned to Kenchie (`1stNPC`), proposed 5 points.
- [S3-TST-06 (#171) — Bug Reports and Fix Verification](https://github.com/jaymmedija22/Techvengers/issues/171), assigned to Kenchie (`1stNPC`), proposed 3 points.
- [S3-SM-03 (#163) — Mid-Sprint Check and Impediment Log](https://github.com/jaymmedija22/Techvengers/issues/163), assigned to Jay M (`jaymmedija22`), proposed 2 points.
- [S3-SM-04 (#164) — Update Velocity and Sprint 4 Risk Register](https://github.com/jaymmedija22/Techvengers/issues/164), assigned to Jay M (`jaymmedija22`), proposed 3 points.
- [S3-SM-05 (#165) — Sprint 3 Review and Retrospective Report](https://github.com/jaymmedija22/Techvengers/issues/165), assigned to Jay M (`jaymmedija22`), proposed 3 points.

The remaining testing tasks are important validation work: do not infer regression coverage or defect closure from the completed feature issues. Scrum Master review and retrospective work also remain open.

## 3. Velocity History and Comparison

| Sprint | Recorded plan/baseline | Recorded completion | Interpretation |
|---|---|---|---|
| Sprint 2 | 30 tasks in the historical velocity document; no approved story-point plan recorded. | The document records 14/30 tasks (46.67%) as a mid-sprint snapshot. Current Sprint 2 issue states are closed, but a final sprint-end snapshot or completion date was not established from that report. | Historical **task-count** progress only; not story-point velocity and not a reliable final Sprint 2 throughput baseline. |
| Sprint 3 | 30 issues and 113 proposed points in the planning notes; points and commitment were not recorded as team-approved. | 25/30 issues closed. Applying the proposed values yields 97/113 points provisionally closed. | Issue-count completion is 83.3%; estimated point completion is 85.8%. Neither is verified actual story-point velocity. |

**Conclusion:** Actual Sprint 3 story points completed and a valid Sprint 2-to-Sprint 3 story-point comparison **cannot be calculated from the available records**. The 97-point figure is a status-weighted sum of unapproved estimates and must not be reported as actual velocity. The prior Sprint 2 document explicitly used task counts because the team was not using story points at that time.

To establish usable velocity, confirm the agreed Sprint 3 estimate for each issue, confirm which closed tasks satisfy the team's Definition of Done, capture Sprint 3's actual end date, and record the team's capacity and any scope changes. Preserve this report as provisional until that reconciliation is complete.

## 4. Capacity and Performance Observations

- All eight Developer issues, six DB Admin issues, and five UI/UX issues are closed in GitHub; validate their accepted deliverables and any review findings before forecasting follow-up work.
- Four of six Tester issues are closed. Regression testing and bug reporting/fix verification remain open and are material to release confidence.
- Two of five Scrum Master issues are closed; velocity/risk and review/retrospective reporting are still open.
- Sprint dates and individual availability/capacity were not supplied in the planning record. Do not assume the same capacity for Sprint 4.
- The planning notes name Macline as DB Admin, but the current Sprint 3 issue assignments show `FrancisOlinares` on the six DB Admin tasks. Confirm the correct Sprint 4 owner and availability with the team before assigning work.
- Current issue records do not contain owner progress updates newer than November 24. Follow up with the owners rather than inferring reasons for open work from age alone.

## 5. Sprint 4 Risk Register

Likelihood and impact use a qualitative scale: **Low**, **Medium**, **High**. Ratings are planning assessments based on current evidence, not confirmed incidents. Reassess with the team during Sprint 4 planning.

| ID | Risk | Likelihood | Impact | Owner | Mitigation / monitoring |
|---|---|---|---|---|---|
| R4-01 | Sprint 4 commitment is based on provisional rather than approved estimates, with no confirmed sprint dates or capacity. | High | High | Jay M — Scrum Master; all task owners provide estimates/availability | Confirm sprint dates, leave/vacation and role availability, estimate backlog items with the team, and commit using demonstrated throughput only after a Definition-of-Done check. Track scope changes explicitly. |
| R4-02 | Sprint 1–2 regression tests and Sprint 3 defect verification remain open, leaving existing modules or fixes insufficiently validated. | High | High | Kenchie (`1stNPC`) — Tester; Sean (`tito-mo-sean`) — Developer | Close or explicitly carry these issues with agreed owners and acceptance criteria; prioritize authentication, permissions, customer/product workflows, and documented fix retests before release. |
| R4-03 | HR job-history or salary information is exposed to users without the intended View Job History permission, or permission behavior regresses. | Medium | High | Sean — Developer; Kenchie — Tester; DB Admin | Retain least-privilege checks at the server/API boundary; test authorized and unauthorized roles on profile, history, and salary paths; require regression coverage for permission changes. |
| R4-04 | HR data integrity or recovery gaps appear after schema/data changes, including employee/job relationships, duplicate effective dates, delete behavior, or backup restoration. | Medium | High | Confirm DB Admin assignment (issue assignee currently `FrancisOlinares`; planning notes name Macline) | Verify migrations and constraints against representative data; run documented backup-and-restore validation; retain a tested rollback/recovery procedure and make verification evidence accessible. |
| R4-05 | Project board status, estimate, or priority fields diverge from GitHub issue states, obscuring workload and velocity. | High | Medium | Jay M — Scrum Master; authorized Project maintainer | Obtain Project read/write access or assign a board maintainer; reconcile issue state, sprint, owner, estimate, and priority at planning and each progress check. |
| R4-06 | Sprint 4 work is delayed by unclear DB Admin ownership or cross-role handoffs. | Medium | Medium | Jay M — Scrum Master; DB Admin and Developer owners | Confirm the DB Admin assignee and capacity, make dependencies explicit, agree handoff dates, and raise blockers as soon as the dependent task is at risk. |
| R4-07 | Usability findings from the completed UI/UX review are not triaged, or feedback is not converted into actionable follow-up work. | Medium | Medium | Ace (`aldtaf`) — UI/UX Designer; Sean — Developer | Review the usability findings with the team; classify each as accepted, deferred, or rejected with rationale; create and prioritize follow-up issues for accepted changes. |

## 6. Sprint 4 Planning Recommendations

1. **Do not plan against “97 actual points.”** First validate/re-estimate the current Sprint 3 register with the team; keep the provisional estimate separate from measured velocity.
2. **Use a capacity-based commitment.** Confirm sprint dates, availability by role, and planned non-sprint work, then select a small coherent set of Sprint 4 outcomes with explicit acceptance criteria.
3. **Resolve remaining validation work.** Obtain Kenchie's update on #170 and #171; decide whether those tasks can be completed before Sprint 3 closes or need explicit Sprint 4 backlog items with owners and estimates.
4. **Protect the HR permission and data-integrity paths.** Include automated/manual checks for role access, salary/history visibility, effective dates, delete constraints, and recovery where relevant to selected Sprint 4 scope.
5. **Confirm DB Admin assignment.** Reconcile `FrancisOlinares` issue ownership with the planning document's “Macline” entry and confirm actual availability.
6. **Keep the Project board and issue tracker aligned.** The current CLI token lacks `read:project`, so the board could not be inspected or updated for this report. Ask an authorized maintainer to reconcile Sprint 3 statuses and make the Sprint 4 board the source of current commitment.
7. **Measure consistently next sprint.** Record approved story points at planning, capture additions/removals, and count only work accepted under the Definition of Done at sprint close. Record per-sprint capacity and use multiple completed sprints before treating velocity as a forecasting baseline.

## 7. Communication and Confirmation Needed

This report is prepared for the team and will be linked from [S3-SM-04 (#164)](https://github.com/jaymmedija22/Techvengers/issues/164). Before using the figures for a Sprint 4 commitment, ask the team to confirm:

- Whether the proposed Sprint 3 story points are accepted as retrospective estimates, or replace them with actual planning estimates.
- Whether all 25 closed issues meet the Definition of Done and which tasks were completed within the Sprint 3 timebox.
- Actual Sprint 3 dates, team capacity, absences, and scope changes.
- The open testing work's remaining effort, findings, and disposition.
- The DB Admin's correct assignee and Sprint 4 availability.
- Project board estimates, priorities, and status after an authorized board review.

---

**Velocity result:** Actual story-point velocity is not available; **97/113 points (85.8%) is provisional only**.
**Risk result:** Seven Sprint 4 risks recorded with qualitative likelihood, impact, owners, and mitigations.
**Review status:** Shared report prepared; team confirmation and Project board reconciliation remain outstanding.
