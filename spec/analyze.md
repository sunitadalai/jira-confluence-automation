# Spec Kit Analysis: Jira Sprint Progress Dashboard

**Reviewed:** 2026-12-17
**Inputs:** [constitution.md](./constitution.md), [specification.md](./specification.md), [clarify.md](./clarify.md), [plan.md](./plan.md), [tasks.md](./tasks.md)
**Overall status:** Initial analysis was completed before owner decisions. The addendum below records the accepted resolutions; implementation is now authorized under T001–T008.

## Post-Approval Addendum

- A-1 is resolved: T001–T008 are complete and the constitution gate passes.
- A-2 is resolved: the approved decisions are recorded in `specification.md`, `clarify.md`, `plan.md`, and `tasks.md`.
- A-3 is resolved in the task breakdown: T016 creates the PostgreSQL snapshot schema; T038 implements atomic successful replacement and stale fallback; T044 validates the database behavior.
- A-4 is resolved by the loopback-only, no-login decision; T015 and T041 implement and test the boundary.
- A-5 is resolved by T021a, which explicitly implements mock mode.
- A-6 is resolved by `spec/research.md`, which records official Jira endpoints and burndown limitations.
- A-7 is addressed by task-specific test acceptance criteria; focused metric and burndown tests remain tests-first.
- A-8 is mitigated by implementing frontend features against the shared API contract and avoiding parallel edits to the same view.
- A-9 is resolved: T044 validates all currently accepted criteria SC-001–SC-010.
- A-10 is addressed by the concrete outcome states and numeric/accessibility criteria in `specification.md`.

The original assessment below documents the earlier draft and is retained for traceability; it is not the current implementation gate.

## 1. Task-by-Task Complexity, Dependencies, and Risks

Complexity is relative to this local, single-user application. Dependencies are expressed as task IDs; “Phase 0 approval” means the relevant product-owner decision must be recorded and accepted before implementation.

| Task | Complexity | Dependencies | Main risks |
|---|---|---|---|
| T001 | High | Owner decision; source requirements | Initially high due to the stack conflict; T001 has since aligned the documents, with drift remaining a future risk. |
| T002 | Medium | Owner decision | Jira-only/read-only assumptions may not match the wider Jira/Confluence project. |
| T003 | High | Owner decision | Database may be unnecessary or required data/retention may be missed; schema churn is likely if undecided. |
| T004 | High | Owner decision; T001 | Incorrect local binding or auth policy could expose Jira data or credentials. |
| T005 | High | Owner decisions; T002 | Unresolved eligibility and metric semantics can produce inconsistent totals and acceptance tests. |
| T006 | High | Owner decisions; T002, T005 | Jira may not expose sufficient active-sprint history; P1 burndown may need revision or removal. |
| T007 | High | Owner decisions; T004, T006 | Retry, mock, refresh, and UX decisions may conflict with no-polling or security requirements. |
| T008 | Medium | T001–T007 | Updating only some documents can leave the specification, plan, and tasks inconsistent. |
| T009 | Low | T008 | Creating code in the wrong workspace location could duplicate the existing training scaffold. |
| T010 | Medium | T009, T001 | Runtime, language, or package-manager choices may be incompatible with the intended environment. |
| T011 | Low | T009, T010 | Frontend scaffolding may drift from the agreed workspace or React version. |
| T012 | Low | T009, T010 | API boot configuration may accidentally bind to an unsafe network interface. |
| T013 | Medium | T010–T012 | Overly broad tooling adds setup burden; incomplete commands make checks unreliable. |
| T014 | Medium | T004, T010 | Incorrect required/optional config or unsafe diagnostics could expose secrets or block startup. |
| T015 | High | T004, T012, T014 | Boundary tests can miss network exposure; authentication may require implementation not specified by this task. |
| T016 | Medium | T003, T010 | Conditional “empty migration baseline” does not implement any approved data persistence; an unused database adds complexity. |
| T017 | Medium | T012, T014 | Error mapping may conceal partial failures or log sensitive Jira data. |
| T018 | High | T004, T014, T017 | Jira auth, rate limits, retries, and external availability make behavior harder to test and operate. |
| T019 | High | T018, T005 | Board-name ambiguity, sprint membership changes, or missed pages can corrupt every metric. |
| T020 | High | T018, T005 | Custom/context-specific fields or ambiguous discovery can select the wrong estimates. |
| T021 | Medium | T019, T020 | A premature or incomplete contract can drift from Jira responses and later burndown needs. |
| T022 | Medium | T005, T013, T021 | Tests can encode the wrong issue rules if Phase 0 decisions are incomplete. |
| T023 | Medium | T022 | Denominator, status-category, or issue-type mistakes directly produce misleading completion values. |
| T024 | Medium | T021, T023 | API response may omit fields, report incomplete data, or leak integration details. |
| T025 | Medium | T011, T021 | UI can misrepresent loading/error/empty states or be inaccessible if acceptance is vague. |
| T026 | Medium | T023–T025 | Frontend tests may only cover the happy path or become brittle against presentation details. |
| T027 | High | T005, T013, T020, T021 | Unresolved sprint commitment and parent/sub-task rules make expected totals unstable. |
| T028 | Medium | T027 | Double-counting, invalid values, or rounding inconsistencies can produce incorrect totals. |
| T029 | Medium | T021, T028 | API and shared types can disagree about field selection or missing-estimate status. |
| T030 | Low | T011, T021 | UI may use inconsistent number formatting or imply a committed-points definition not approved. |
| T031 | Medium | T028–T030 | Tests may not verify override precedence and failure behavior end to end. |
| T032 | High | T006, T013, T018 | Test data is difficult to ground if Jira history is unavailable or scope-change semantics remain open. |
| T033 | High | T032, T018 | Historical API behavior, time zones, and scope changes can invalidate the calculated series. |
| T034 | Medium | T021, T033 | Incorrect timestamps or units in the contract can silently distort the chart. |
| T035 | Medium | T011, T034 | Charts can be inaccessible or visually plausible while semantically wrong. |
| T036 | Medium | T032–T035 | Visual tests may be brittle; fixtures must check data values, not just chart rendering. |
| T037 | Medium | T007, T013, T019, T021 | No-polling and overlapping-request tests can be flaky without a controlled clock/request harness. |
| T038 | High | T019, T037; T016 if persistence is approved | Shared refresh behavior may race, return partial data, or violate the approved stale-data policy. |
| T039 | Medium | T011, T038 | Duplicate clicks and stale UI state may produce confusing refresh behavior. |
| T040 | Medium | T038, T039 | Tests may fail to distinguish an explicit refresh from an automatic request. |
| T041 | High | T015, T018, T038 | Secret-scanning checks may miss leakage channels; auth/binding choices may add unplanned work. |
| T042 | Medium | T025, T030, T035, T039 | Accessibility checks are hard to make objective until the standard and chart alternative are specified. |
| T043 | Low | T010, T012, T013, T016; verify after implementation | Documentation can become stale or accidentally show real credential values. |
| T044 | High | T026, T031, T036, T040–T043 | Live Jira availability and credentials can block smoke tests; a live test must remain read-only and must not expose secrets. |

## 2. Cross-Artifact Gaps and Contradictions

### A-1. The implementation gate is still open — Blocking

`plan.md` marks the constitution check **HOLD**, and `tasks.md` correctly blocks implementation until the remaining Phase 0 tasks T002–T008 are complete. T001 has resolved C-1 and aligned the stack references; the other Phase 0 decisions remain open.

**Impact:** T009 and all later implementation work are not ready to start. Treat the task list as a conditional plan, not an authorized build backlog.

### A-2. T008 does not update all dependent artifacts — Blocking

T008 updates the specification, clarification report, constitution, and possibly `REQUIREMENTS.md`, but does not require updating `plan.md` or `tasks.md`. Both contain assumptions and conditional work derived from the current unresolved version.

**Impact:** The constitution check, task dependencies, acceptance criteria, project structure, and conditional database/mock work could remain stale after decisions are approved.

**Recommended correction:** Make T008 explicitly regenerate/review `plan.md` and `tasks.md` against the approved specification and re-run this analysis before implementation.

### A-3. PostgreSQL usage is not backed by implementation tasks — High

The constitution requires PostgreSQL 15 and migrations. `plan.md` and T016 make database setup conditional, while T003 says to amend the baseline if no persistence is needed. If persistence is approved, no task defines the data model, repositories, concrete migrations, transactions, retention/cleanup, or persistence tests.

**Impact:** The plan can satisfy “database starts” while omitting the actual persistence behavior the owner approves.

**Recommended correction:** Add conditional data-model, repository, migration, retention, and integration-test tasks, or explicitly amend the constitution and remove unused database work.

### A-4. Authentication may be approved without an implementation task — High

T004 asks whether backend authentication is required. T015 says to enforce the access boundary, and T041 tests it, but neither explicitly implements an authentication mechanism if the owner chooses authentication rather than loopback-only binding.

**Impact:** A Phase 0 answer can make later tasks impossible to complete as written.

**Recommended correction:** Add a conditional task for the approved authentication/authorization mechanism, session/token lifecycle, and tests; otherwise require and test loopback-only binding.

### A-5. Mock-data implementation is missing if approved — Medium

T007 asks whether mock-data mode is in scope and T008 can approve it, but no task implements a user-selectable mock mode. Jira fixtures and mocked API responses in test tasks are not equivalent to a mock mode available to the dashboard user.

**Recommended correction:** If accepted, add a separate task/story for selecting and presenting mock data without live Jira credentials. If not accepted, remove it from mandatory scope.

### A-6. Spec Kit design artifacts are incomplete or implicit — Medium

The plan does not define whether a research record, data model, API contract artifact, or quickstart is required. T006's burndown feasibility research is recorded only by updating the specification, and T021 creates shared code contracts without a preceding reviewed API contract artifact. If persistence is approved, there is no data-model artifact.

**Impact:** Important decisions may be difficult to review independently of implementation.

**Recommended correction:** Decide which artifacts are needed after Phase 0. At minimum, record Jira burndown API feasibility and the normalized API contract; add a data model if persisted data is approved. A separate quickstart can be omitted if `README.md` covers the same purpose.

### A-7. The task list's test-order statement is not consistently followed — Medium

`tasks.md` says test tasks precede implementation tasks. User-story calculations and refresh have explicit tests-first tasks, but foundational work such as T018–T021 combines implementation and tests in acceptance criteria; T024's route tests are not a preceding task either.

**Impact:** The backlog does not consistently express its stated test-first sequencing, and test effort can be overlooked.

**Recommended correction:** Either add separate tests-first tasks for foundational Jira/config/contract work or revise the task-format note and specify that those tests are delivered within the implementation task.

### A-8. Parallel markers are not supported by precise file boundaries — Medium

T025 and T030 are marked parallel but both target `apps/web/src/features/sprint-dashboard/`. Their descriptions do not identify separate files or a stable interface. T011/T012 are better isolated, but root workspace edits may still be shared.

**Impact:** Parallel contributors may edit the same files or conflict over shared API contracts.

**Recommended correction:** Keep the markers only after naming non-overlapping files and confirming the shared contract is stable; otherwise remove `[P]`.

### A-9. Success criteria may drift after de-scoping — Medium

T006 permits the burndown to be explicitly descoped, but T044 still requires SC-001 through SC-007. A decision to remove or redefine a feature may alter which success criteria remain accepted.

**Impact:** The release gate can require a removed feature or fail to reflect an approved revised spec.

**Recommended correction:** T008 should version the accepted success criteria, and T044 should test the criteria accepted in the final specification rather than the original fixed ID range.

### A-10. Some acceptance criteria rely on undefined wording — Medium

Several criteria use “approved,” “actionable,” “clear,” “complete,” or “accessible” without a direct measurable reference. These are reasonable placeholders while Phase 0 is open, but are not independently verifiable yet.

**Impact:** Different reviewers may mark the same task differently.

**Recommended correction:** Replace these terms with the exact behavior, observable response/state, or selected accessibility/performance check in the updated specification before implementation.

## 3. Task-List Quality Findings

- **Dependencies are mostly phase-level rather than task-level.** For example, T019 should explicitly depend on the Jira client and agreed issue-selection rules; T021 should depend on T019/T020; and UI tasks should identify the API contract they consume.
- **T016's “empty migration baseline” is premature if the data model is unknown.** Keep it as database connectivity only until persistence entities and retention are approved.
- **T018–T021 combine several substantial outcomes.** Jira authentication/client behavior, board/sprint lookup, pagination, field discovery, and normalized contracts are distinct failure domains and may need smaller tasks once the decisions are settled.
- **T044's live smoke test has an external dependency.** Provide a mocked acceptance suite as the required gate and treat live Jira verification as a separate, credential-protected manual check with an explicit skip reason when unavailable.
- **T015/T041 should test the selected access mode, not both alternatives.** If the decision is loopback-only, authentication/session tasks are unnecessary; if authentication is selected, implementation tasks are missing.
- **Task estimates assume no team size or schedule.** Complexity labels below are relative technical complexity only; they are not duration estimates.

## 4. Per-Task Assessment Completion

All tasks T001–T044 are assessed in Section 1. Complexity is not the same as priority or calendar duration. High-complexity tasks are concentrated in specification decisions, Jira API completeness, story-point semantics, burndown history, security, and final integration because they depend on external data or unresolved product choices.

## 5. Recommended Order of Action

1. Complete the remaining Phase 0 tasks T002–T008 and keep the constitution, source requirements, specification, plan, and tasks aligned.
2. Resolve the conditional persistence, authentication, and mock-mode branches before accepting T016, T015/T041, or the absence of mock implementation tasks.
3. Add any required research/data-model/API-contract artifacts and refine task-level dependencies and parallel file boundaries.
4. Start setup only after the plan gate passes; keep the Jira API smoke test read-only and separate from the mandatory mocked test suite.
