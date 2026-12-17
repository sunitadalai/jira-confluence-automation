# Tasks: Jira Sprint Progress Dashboard

**Input**: [specification.md](./specification.md), [plan.md](./plan.md), [clarify.md](./clarify.md)  
**Status**: Draft — implementation tasks are blocked until the Phase 0 decisions are approved and the specification is updated.

## Task Format

- `[ ] Txxx` identifies an incomplete task.
- `[P]` marks work that can proceed in parallel after its stated prerequisites.
- `[US1]` through `[US4]` map implementation tasks to the user stories in `specification.md`.
- Every task includes acceptance criteria. Test tasks are listed before the implementation tasks they verify.

## Phase 0: Resolve Specification and Security Gates

**Purpose**: Resolve the open questions before architecture and implementation decisions are made.

**Gate**: Complete T001–T008 and obtain project-owner approval before starting Phase 1.

- [ ] T001 Reconcile the technology baseline in `REQUIREMENTS.md`, `spec/constitution.md`, and `spec/specification.md`.
  - **Acceptance criteria**: All three documents identify the same authoritative stack, or `REQUIREMENTS.md` is explicitly marked superseded; the owner approves the decision.

- [ ] T002 Confirm the feature boundary in `spec/specification.md`: Jira-only versus Jira plus Confluence, read-only versus write operations, and what is deferred to later features.
  - **Acceptance criteria**: In-scope and out-of-scope sections agree with the constitution and have explicit owner approval.

- [ ] T003 Decide what PostgreSQL 15 stores, its retention period, and whether any Jira data is cached or snapshotted; update `spec/constitution.md` or `spec/specification.md` if the baseline needs revision.
  - **Acceptance criteria**: The documents name each persisted data category and retention rule, or explicitly state that this feature persists no data and record how the database baseline is satisfied or amended.

- [ ] T004 Define the local access boundary and Jira authentication/configuration contract in `spec/specification.md`.
  - **Acceptance criteria**: The decision states loopback-only versus authenticated access, Jira authentication method, required configuration keys, `.env` handling, and behavior for missing or invalid values.

- [ ] T005 Finalize issue eligibility and story-point rules in `spec/specification.md`.
  - **Acceptance criteria**: The rules define board/sprint membership, duplicate board-name handling, Epic/sub-task point inclusion, committed-points meaning, missing/invalid estimates, status-category handling, zero-issue output, and numeric precision.

- [ ] T006 Define burndown behavior and confirm its data source in `spec/specification.md`.
  - **Acceptance criteria**: The decision records the work unit, history source, interval, time zone, working-day and scope-change rules, and missing-history behavior; if Jira cannot provide the required data, the owner explicitly descopes or revises the chart requirement.

- [ ] T007 Resolve the remaining behavior and quality questions in `spec/specification.md`: field detection, refresh failures, mock mode, API errors/retries, accessibility, and any performance or volume targets.
  - **Acceptance criteria**: Each item in `clarify.md` that affects implementation has an approved answer or is explicitly deferred; FR-018 is removed from mandatory requirements unless mock mode is approved.

- [ ] T008 Update `spec/specification.md`, `spec/clarify.md`, and, where needed, `spec/constitution.md` and `REQUIREMENTS.md` to reflect the approved decisions.
  - **Acceptance criteria**: No blocking open question contradicts a MUST requirement; success criteria are testable; the owner approves the updated specification and the constitution check in `plan.md` can pass.

## Phase 1: Setup

**Purpose**: Establish a reproducible workspace and application scaffolding. Depends on completion of Phase 0.

- [ ] T009 Create the source directories from `spec/plan.md`: `apps/web/`, `apps/api/`, `packages/shared/`, `tests/fixtures/jira/`, and the approved `db/` layout if persistence is in scope.
  - **Acceptance criteria**: The repository contains only the approved application structure; application source is not placed in training/report directories.

- [ ] T010 Initialize the root workspace in `package.json` and pin the approved Node.js runtime and package manager in the repository's runtime configuration.
  - **Acceptance criteria**: A clean install succeeds from the documented root command; the required runtime and package-manager versions are explicit and consistent with Phase 0 decisions.

- [ ] T011 [P] Scaffold the React 18/Vite application in `apps/web/`.
  - **Acceptance criteria**: The frontend starts locally and builds successfully using documented workspace scripts; no Jira credentials are present in its source or generated assets.

- [ ] T012 [P] Scaffold the Node.js/Express API in `apps/api/`.
  - **Acceptance criteria**: The API starts locally, exposes the agreed health check, and has documented start/build scripts without making Jira requests during startup.

- [ ] T013 Configure linting, formatting, and the selected unit/integration test runners in the root workspace and relevant `apps/*` projects.
  - **Acceptance criteria**: The documented lint, format-check, and test commands run from a clean install and return nonzero when a check fails.

## Phase 2: Foundational Backend and Integration

**Purpose**: Build shared configuration, error handling, and the Jira data-access boundary before user-story UI work.

- [ ] T014 Implement validated backend configuration in `apps/api/src/config/` and add safe placeholders to `.env.example`.
  - **Acceptance criteria**: Required and optional settings match the approved contract; invalid/missing values produce actionable errors; actual secrets are never included in error output.

- [ ] T015 Enforce the approved local access boundary in `apps/api/src/` and configure ignored local secrets in `.gitignore`.
  - **Acceptance criteria**: Automated checks prove the service follows the approved loopback/authentication policy; `.env` and local data are ignored; secrets do not appear in client responses or repository files.

- [ ] T016 [P] Add PostgreSQL 15 Docker startup, connection configuration, and migration tooling only if T003 approves persistence.
  - **Acceptance criteria**: When persistence is approved, the database starts with the documented command, readiness is checked, and an empty migration baseline applies; otherwise the task is recorded as not applicable and no unused schema is added.

- [ ] T017 Implement shared request validation, error mapping, and redacted logging in `apps/api/src/errors/` and API middleware.
  - **Acceptance criteria**: Invalid input and Jira failures map to documented error responses; logs contain enough context to diagnose failures but never credentials or unnecessary personal data.

- [ ] T018 Implement the server-side Jira client in `apps/api/src/jira/`.
  - **Acceptance criteria**: Credentials are attached only by the backend; request timeouts and the approved bounded retry rules are enforced; unit tests use mocked responses and no live secrets.

- [ ] T019 Implement board resolution, active-sprint lookup, and complete issue pagination in `apps/api/src/jira/` and the sprint data service.
  - **Acceptance criteria**: Tests cover board ID/name resolution, no active sprint, multiple result pages, and incomplete/error responses; incomplete results are never returned as complete success.

- [ ] T020 Implement story-points field discovery and configured override handling in `apps/api/src/jira/`.
  - **Acceptance criteria**: Tests verify the approved detection rule, override precedence, and outcomes for missing, ambiguous, invalid, and inaccessible fields.

- [ ] T021 Define and test the normalized sprint-data/API contract in `packages/shared/` and `apps/api/tests/`.
  - **Acceptance criteria**: The contract represents the approved board, sprint, issue type, status category, estimates, and any approved burndown data; contract tests reject malformed or incomplete payloads.

## Phase 3: User Story 1 — View Active Sprint Progress (P1)

**Goal**: Show eligible issue totals, completed issues, and overall completion. Depends on Phase 2.

**Independent test**: Load a controlled sprint fixture and compare the displayed counts and percentage with hand-calculated values.

- [ ] T022 [US1] Write metric unit tests in `apps/api/tests/metrics/` for the approved issue-count rules.
  - **Acceptance criteria**: Tests cover Done-category statuses with different names, Epics, sub-tasks, ordinary issues, zero eligible issues, and each approved status edge case; tests fail before the metric implementation is added.

- [ ] T023 [US1] Implement issue eligibility and completion calculations in `apps/api/src/metrics/`.
  - **Acceptance criteria**: Results match the approved rules and fixture calculations exactly; no invalid percentage or divide-by-zero result is produced.

- [ ] T024 [US1] Expose the issue-progress response through the agreed route in `apps/api/src/routes/`.
  - **Acceptance criteria**: Route tests verify the response shape, complete active-sprint scope, and documented error behavior without returning Jira credentials.

- [ ] T025 [P] [US1] Build the issue-progress view in `apps/web/src/features/sprint-dashboard/`.
  - **Acceptance criteria**: The view displays total issues, completed issues, and percentage with semantic labels and the approved loading, empty, and error states.

- [ ] T026 [US1] Add frontend/API acceptance tests in `apps/web/tests/` and `apps/api/tests/` for the issue-progress journey.
  - **Acceptance criteria**: Fixture-driven tests verify the rendered counts and percentage for the approved inclusion rules and pass without live Jira access.

## Phase 4: User Story 2 — Compare Story Points (P1)

**Goal**: Show committed and completed point totals. Depends on T005, T020, T021, and Phase 2.

**Independent test**: Use a fixture with known point estimates and verify the selected field and displayed totals.

- [ ] T027 [US2] Write point-calculation tests in `apps/api/tests/metrics/`.
  - **Acceptance criteria**: Tests cover the agreed commitment definition, issue-type eligibility, Done-category completion, scope changes, fractional/missing values, and invalid estimates; tests fail before implementation.

- [ ] T028 [US2] Implement committed and completed point calculations in `apps/api/src/metrics/`.
  - **Acceptance criteria**: Fixture totals exactly match the approved point rules; missing or invalid values follow the approved policy and do not produce invalid totals.

- [ ] T029 [US2] Add point totals to the API response in `apps/api/src/routes/` and the shared contract in `packages/shared/`.
  - **Acceptance criteria**: Contract and route tests verify both totals, selected field identity where approved, and consistent error behavior when field resolution fails.

- [ ] T030 [P] [US2] Render story-point progress in `apps/web/src/features/sprint-dashboard/`.
  - **Acceptance criteria**: The UI labels committed and completed totals unambiguously, follows the approved numeric formatting, and communicates missing estimates as decided.

- [ ] T031 [US2] Add acceptance tests for story-point progress in `apps/web/tests/` and `apps/api/tests/`.
  - **Acceptance criteria**: Automatic discovery and override cases render the exact expected totals; field-resolution failures do not show fabricated or stale values as current.

## Phase 5: User Story 3 — Inspect the Sprint Burndown (P1)

**Goal**: Show an accurate, accessible burndown based on the approved history source. Depends on T006 and Phase 2.

**Independent test**: Compare chart and text-summary values against a reviewed time-series fixture.

- [ ] T032 [US3] Add burndown fixture and calculation tests in `apps/api/tests/burndown/`.
  - **Acceptance criteria**: Fixtures cover the approved interval, work unit, time zone, non-working days, scope changes, reopened work, and missing-history behavior; tests fail before implementation.

- [ ] T033 [US3] Implement burndown history retrieval and transformation in `apps/api/src/jira/` and `apps/api/src/metrics/`.
  - **Acceptance criteria**: The returned series matches the approved definition and fixture values; unavailable history returns an explicit unavailable result rather than generated values.

- [ ] T034 [US3] Add the burndown series to the API/shared contract in `apps/api/src/routes/` and `packages/shared/`.
  - **Acceptance criteria**: Contract tests validate timestamps, units, and values; malformed or incomplete history cannot be presented as a valid complete series.

- [ ] T035 [US3] Render the chart and its accessible equivalent in `apps/web/src/features/sprint-dashboard/`.
  - **Acceptance criteria**: The visual chart follows the approved rules and has a keyboard/screen-reader-accessible text summary; unavailable history is clearly identified.

- [ ] T036 [US3] Add burndown acceptance tests in `apps/web/tests/` and `apps/api/tests/burndown/`.
  - **Acceptance criteria**: The known-series fixture renders the expected values and unavailable-history scenarios never display fabricated points.

## Phase 6: User Story 4 — Refresh Current Sprint Data (P2)

**Goal**: Fetch on page load and refresh only on explicit user action. Depends on T007, T019, and the dashboard data contract.

**Independent test**: Change the mocked Jira response between requests and verify the dashboard updates only after explicit refresh.

- [ ] T037 [US4] Write refresh lifecycle tests in `apps/api/tests/` and `apps/web/tests/`.
  - **Acceptance criteria**: Tests cover initial load, manual refresh, failure/stale-data behavior, repeated requests, and prove no request occurs solely because time passes; tests fail before lifecycle implementation.

- [ ] T038 [US4] Implement one shared refresh service in `apps/api/src/services/` for initial load and manual refresh.
  - **Acceptance criteria**: Both entry points call the same service; it returns a complete result or a documented failure and follows the approved persistence/stale-data policy.

- [ ] T039 [US4] Wire page load and the manual refresh control in `apps/web/src/features/sprint-dashboard/`.
  - **Acceptance criteria**: Opening the page requests current data; the control issues a refresh, reflects in-progress/completed/error states, and no timer or background polling is present.

- [ ] T040 [US4] Verify refresh error handling and no-polling behavior in integration tests under `apps/api/tests/` and `apps/web/tests/`.
  - **Acceptance criteria**: A failed refresh follows the approved prior-data policy and is visibly marked; tests observe zero automatic Jira requests while idle.

## Phase 7: Polish and End-to-End Acceptance

**Purpose**: Verify cross-cutting security, accessibility, documentation, and release readiness after all accepted stories are complete.

- [ ] T041 Add security tests in `apps/api/tests/security/` for credential handling and the approved local access boundary.
  - **Acceptance criteria**: Tests verify secrets are absent from client assets, API payloads, logs, errors, and Git-tracked files; access behavior matches the Phase 0 decision.

- [ ] T042 Add accessibility checks in `apps/web/tests/` for controls, status messages, and the burndown equivalent.
  - **Acceptance criteria**: Keyboard navigation, semantic labels, loading/error announcements, and the agreed chart alternative pass the selected accessibility checks.

- [ ] T043 [P] Document setup, configuration, database operations if applicable, and test commands in `README.md`.
  - **Acceptance criteria**: A clean setup can be followed without undocumented credentials; all local-only secret values remain placeholders and ignored.

- [ ] T044 Run the full accepted success-criteria suite and controlled Jira smoke test; record results in `spec/acceptance-results.md`.
  - **Acceptance criteria**: SC-001 through SC-007 and all accepted requirements pass; the smoke test uses local credentials without committing or logging them; `spec/acceptance-results.md` records commands and outcomes; no unresolved blocking clarification remains.

## Dependencies and Execution Order

### Phase Dependencies

- **Phase 0 (T001–T008)**: Must complete first. No implementation task may start while the plan's constitution gate is on HOLD.
- **Phase 1 (T009–T013)**: Depends on Phase 0 approval. T011 and T012 may proceed in parallel after T009–T010.
- **Phase 2 (T014–T021)**: Depends on the workspace foundation. Database work T016 is conditional on T003; Jira and contract work must pass before metric stories.
- **US1 (T022–T026)**: Depends on Phase 2 and approved issue rules.
- **US2 (T027–T031)**: Depends on field handling T020/T021 and approved point definitions T005.
- **US3 (T032–T036)**: Depends on confirmed burndown source and rules T006. If data is unavailable, update the specification and do not implement a fabricated series.
- **US4 (T037–T040)**: Depends on refresh and failure decisions T007 and the completed API data path.
- **Polish (T041–T044)**: Depends on all accepted user stories.

### Parallel Opportunities

- After Phase 0, frontend and backend scaffolding (T011/T012) can proceed independently.
- UI work for US1 and US2 can proceed in parallel once the shared contract and metric definitions are stable.
- Burndown implementation is independent of point totals only if its approved data source and API contract do not depend on the point metric.
- Documentation (T043) can be prepared in parallel with final polish, but must be verified against the actual startup/test commands before completion.

## Implementation Strategy

1. Complete the clarification gate and update the specification.
2. Establish the workspace and backend Jira boundary.
3. Deliver and validate issue-count progress as the first working dashboard increment.
4. Add story-point progress and burndown as independent, testable story increments.
5. Add explicit refresh behavior and cross-cutting hardening.
6. Validate all accepted criteria before handoff.
