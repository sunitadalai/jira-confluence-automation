# Implementation Plan: Jira Sprint Progress Dashboard

**Branch**: `TBD` | **Date**: 2026-12-17 | **Spec**: [specification.md](./specification.md)

**Status**: Provisional. The specification remains a draft and has blocking open questions recorded in [clarify.md](./clarify.md). No implementation phase should begin until Phase 0 exits.

## Summary

Deliver a local, single-user React dashboard backed by an Express API that retrieves the configured Jira board's active sprint, calculates issue and story-point progress, displays a burndown when the required history is available, and refreshes only on page load or explicit user action.

The declared technology baseline is React 18 with Vite, Node.js with Express, and PostgreSQL 15 via Docker. The API must keep Atlassian credentials server-side, retrieve complete paginated results, and report errors without presenting incomplete or fabricated metrics as valid.

Implementation is gated on resolving the source-spec stack conflict, deciding what PostgreSQL stores, defining the local access boundary, and agreeing on story-point and burndown semantics. The plan does not choose answers to those questions on the user's behalf.

## Technical Context

**Language/Version**: Frontend language and exact Node.js version are not pinned. Node.js v26.15.0 is available in the current environment; confirm and pin the project runtime during Phase 0.  
**Primary Dependencies**: React 18, Vite, Express. Charting, Jira API client, PostgreSQL driver, migration tool, and test runners remain to be selected.  
**Storage**: PostgreSQL 15 via Docker is specified by the constitution; data to persist, if any, and retention are unresolved.  
**Testing**: Focused unit tests, integration tests against mocked Jira responses, and browser-level acceptance checks. Select concrete test tools during foundation setup. Ordinary tests must not require live Jira credentials.  
**Target Platform**: Local Node.js service and browser on the developer's machine. Supported operating systems and browser versions are not specified.  
**Project Type**: Local web application with separate frontend and backend.  
**Performance Goals**: No response-time or issue-volume threshold is specified. Define a measurable target only if required by the product owner.  
**Constraints**: One user, one configured Jira board, active sprint only, read-only Jira access, no background polling, and no credentials in browser-delivered code. Access binding/authentication and database persistence require clarification.  
**Scale/Scope**: One local user and one active sprint. Maximum issue volume is unspecified.

## Constitution Check

**Gate: HOLD — not passed.** The decisions below must be resolved before technical research or implementation begins.

| Constitution principle | Status | Plan response / required action |
|---|---|---|
| Requirements before implementation | **Blocked** | `REQUIREMENTS.md` specifies Python/FastAPI while the constitution specifies React/Vite, Node/Express, and PostgreSQL. Reconcile the source document and specification first. |
| Technology baseline | **Provisional pass** | Use the constitution's stack as the target, subject to confirming that the legacy Python/FastAPI requirement is obsolete. Pin exact runtime and language versions in Phase 0. |
| Security and credential handling | **Blocked** | Keep credentials backend-only and in ignored local configuration. Decide whether the service is loopback-only or requires authentication; define backend authorization accordingly. |
| Safe Atlassian integrations | **Pass with design work required** | Use supported Jira APIs, complete pagination, timeouts, bounded safe retries, and clear errors. Research the available current-sprint burndown history before committing to that implementation. |
| Data integrity and minimization | **Blocked** | PostgreSQL is mandated but its purpose and retention are unspecified. Define the persisted data before designing schema or migrations. |
| Testable, maintainable changes | **Pass** | Separate UI, API, Jira integration, metrics, and persistence responsibilities. Use fixtures/mocks and avoid live credentials in routine tests. |
| Accessible and clear user experience | **Needs acceptance criteria** | Include keyboard access, semantic controls, loading/empty/error states, and a text alternative for chart information in validation. |
| Reproducible development | **Planned** | Document setup, environment variables, database startup if used, migrations if needed, and test/build commands. |

## Architecture Direction

Subject to the Phase 0 decisions:

1. The React/Vite frontend calls the Express API; it never receives Jira credentials.
2. The Express API validates configuration, resolves the configured board and active sprint, retrieves all relevant Jira pages, and maps Jira responses into a stable internal representation.
3. Metric calculations are separate from transport and UI code. Issue completion uses the `Done` status category and the agreed Epic/sub-task rules.
4. Story-point calculations use the agreed field-selection and commitment rules. Burndown is implemented only after its definition and source-data availability are confirmed.
5. PostgreSQL is used only for data explicitly approved for persistence. The plan does not assume snapshotting, caching, or credential storage in the database.
6. Initial load and the manual refresh control call the same refresh path. No timer-based polling is introduced.

## Project Structure

### Documentation

```text
spec/
├── constitution.md
├── specification.md
├── clarify.md
└── plan.md
```

### Proposed source layout

```text
apps/
├── web/
│   ├── src/
│   │   ├── features/sprint-dashboard/
│   │   ├── components/
│   │   └── api/
│   └── tests/
└── api/
    ├── src/
    │   ├── config/
    │   ├── routes/
    │   ├── jira/
    │   ├── services/
    │   ├── metrics/
    │   └── errors/
    └── tests/
packages/
└── shared/                 # Shared request/response types if needed
db/                         # Add migrations only if persisted data is approved
tests/
└── fixtures/jira/
```

**Structure Decision**: Use a small web-app monorepo with a separate React frontend and Express API, following Constitution §6. Keep PostgreSQL migrations and container configuration conditional on the Phase 0 persistence decision. Do not place application code under the unrelated training/report directories.

## Phases and Milestones

### Phase 0 — Resolve specification and security gates

**Purpose**: Remove decisions that would otherwise force architectural guesses.

**Work**:

- Confirm the authoritative stack and reconcile `REQUIREMENTS.md` with `constitution.md`.
- Confirm that this increment is Jira-only and read-only; state whether Confluence belongs in a later feature.
- Decide what PostgreSQL must store and the retention policy, or amend the constitution if it is not needed for this feature.
- Define the local network boundary: loopback-only access or an authentication requirement.
- Resolve committed story-point semantics, point eligibility, burndown units/history/time rules, missing values, zero-issue display, and field-detection failure behavior.
- Confirm whether mock-data mode is in scope. If not confirmed, remove FR-018 from mandatory functional requirements.
- Reconcile configuration details, including `.env` variables and Jira authentication, and define observable error/stale-data behavior.
- Update the specification with approved decisions and testable acceptance criteria.

**Exit criteria**:

- No blocking items remain from C-1, C-2, C-4, Q-1, Q-3, or Q-10 in `clarify.md`.
- The technology baseline, local access model, persistence responsibility, metric definitions, and burndown data source are approved.
- Mandatory requirements no longer contain unresolved alternatives.

**Milestone M0 — Specification ready**: Constitution check passes and the specification is ready for implementation design.

### Phase 1 — Establish the development foundation

**Purpose**: Create a reproducible application workspace without connecting to real Jira.

**Work**:

- Create the root workspace and separate frontend/API/shared-package structure.
- Pin the approved Node.js runtime and choose JavaScript or TypeScript, package manager, and test/build tools.
- Scaffold React 18 with Vite and the Express API with separate start, test, and build commands.
- Add safe configuration loading and an `.env.example`; confirm `.env` and local data are ignored by version control.
- Add a minimal API health endpoint and a frontend shell with loading, empty, and error state foundations.
- If Phase 0 approves database use, add PostgreSQL 15 Docker startup, connection configuration, and the selected migration mechanism. Do not add a schema before the data model is approved.

**Exit criteria**:

- Frontend and API start locally using documented commands.
- Configuration validation reports missing required values without exposing secrets.
- No Atlassian request is required for local startup or routine tests.
- If the database is in scope, PostgreSQL starts, readiness is checked, and an empty migration baseline can be applied.

**Milestone M1 — Local foundation runs**: The app shell, API, and approved local dependencies start reproducibly.

### Phase 2 — Build the Jira data-access boundary

**Purpose**: Retrieve a complete, validated view of the configured active sprint.

**Work**:

- Implement backend-only Jira configuration and credential handling.
- Resolve the configured board unambiguously and determine its active sprint.
- Retrieve sprint issues using complete pagination and the agreed issue-selection rules.
- Retrieve Jira field metadata and apply the approved story-points field detection/override policy.
- Apply request timeouts, bounded safe retries, and explicit handling for authentication errors, permission errors, rate limits, malformed responses, and partial results.
- Create deterministic fixtures and mocked Jira responses for successful and failing cases.

**Exit criteria**:

- Tests prove that the configured board and active sprint are resolved correctly.
- Tests prove all result pages are included or that incomplete results fail visibly.
- Jira credentials are absent from client assets, browser responses, logs, and committed files.
- Ordinary tests run without live Jira access.

**Milestone M2 — Complete Jira data available**: Backend returns a complete, normalized active-sprint dataset or a clear error.

### Phase 3 — Deliver issue-count progress dashboard

**Purpose**: Implement and independently verify the core P1 issue-completion journey.

**Work**:

- Calculate eligible issue totals, completed counts, and percentage using the approved inclusion rules.
- Treat Jira's `Done` status category as complete regardless of the status display name.
- Exclude Epics and include sub-tasks as specified, applying the final agreed rules for edge cases.
- Render the counts and percentage in the React dashboard with accessible labels and loading, empty, and error states.
- Ensure a zero-issue sprint cannot produce an invalid numeric value.

**Exit criteria**:

- Fixture results exactly match hand-calculated totals, done counts, and percentage.
- Epics, sub-tasks, alternate Done status names, and the agreed zero-issue case are covered.
- Keyboard navigation and accessible status announcements pass the chosen checks.

**Milestone M3 — Issue progress verified**: The primary dashboard journey satisfies Story 1 and SC-001/SC-002.

### Phase 4 — Deliver story-point progress

**Purpose**: Provide committed and completed point totals using approved definitions.

**Work**:

- Apply the approved field detection and override behavior.
- Calculate committed and completed points using the approved issue eligibility and scope-change rules.
- Handle missing, invalid, and fractional estimates as agreed.
- Display the totals and any approved data-quality warning in the dashboard.

**Exit criteria**:

- Tests cover automatic field selection, explicit override, missing/invalid field, and ambiguous detection behavior.
- Fixture totals match the agreed definition exactly, including Epic/sub-task and scope-change rules.

**Milestone M4 — Point progress verified**: Story 2 and SC-003 pass against approved fixtures.

### Phase 5 — Deliver the active-sprint burndown

**Purpose**: Implement a truthful burndown based on an approved and available data source.

**Work**:

- Confirm Jira's available data for the current sprint against the approved burndown definition.
- Implement time-series retrieval/transformation and chart rendering for the chosen unit, interval, time zone, working days, ideal line, and scope-change behavior.
- Provide an accessible text summary or equivalent non-visual representation.
- Show an explicit unavailable state when history is missing; never synthesize unsupported historical values.

**Exit criteria**:

- The data source and calculated series match a reviewed fixture with known values.
- Scope changes, reopened work, missing history, and zero remaining work follow the approved rules.
- Visual and non-visual chart information is understandable and accessible.

**Milestone M5 — Burndown verified**: Story 3 and SC-007 pass, or the feature is explicitly descoped if the required source data is unavailable.

### Phase 6 — Integrate refresh, persistence, and operational behavior

**Purpose**: Complete the page-load and manual-refresh lifecycle and verify the agreed local security boundary.

**Work**:

- Trigger the shared data retrieval path on initial page load and from the manual refresh control.
- Prevent timer-based polling; define behavior for repeated or overlapping manual refreshes.
- Apply the agreed stale-data policy after failures and expose the last-successful-refresh state if approved.
- Implement only the database persistence and migrations approved in Phase 0.
- Enforce the agreed loopback/authentication boundary and ensure error messages do not disclose secrets.
- Add rate-limit and timeout behavior consistent with the no-polling requirement.

**Exit criteria**:

- Tests verify initial load, explicit refresh, no automatic polling, and refresh failure behavior.
- Access-boundary tests and secret-leak checks pass.
- If PostgreSQL is used, persistence, migrations, retention, and failure handling match the approved data policy.

**Milestone M6 — Refresh and operational controls verified**: Story 4, security criteria, and approved persistence behavior pass.

### Phase 7 — End-to-end acceptance and handoff

**Purpose**: Verify the complete v1 against the final specification.

**Work**:

- Run unit, integration, and frontend/browser acceptance checks using fixtures and mocks.
- Perform a controlled manual check against the configured Jira board without committing credentials or real data.
- Verify startup, shutdown, Docker/database procedures if applicable, and recovery from unavailable Jira/database services.
- Update project setup and operation documentation; record any deferred questions as explicit follow-up scope.

**Exit criteria**:

- All accepted requirements and success criteria pass.
- No open blocking clarification remains.
- Setup, test, configuration, and recovery instructions are reproducible by the project owner.

**Milestone M7 — Prototype accepted**: The local dashboard is ready for owner review and the agreed v1 scope is demonstrably met.

## Dependencies and Risks

| Risk / dependency | Impact | Mitigation / decision point |
|---|---|---|
| `REQUIREMENTS.md` still names Python/FastAPI | Conflicting setup and architecture decisions | Resolve in Phase 0; update the authoritative requirement source before implementation. |
| PostgreSQL has no defined data responsibility | Unnecessary database work or missing required persistence | Approve the stored data and retention policy before schema work. |
| Local app access model is unspecified | Jira data could be exposed to other local-network users | Decide loopback-only binding or authentication before exposing the API. |
| Jira permissions, pagination, or rate limits constrain data access | Incomplete or unavailable metrics | Validate permissions and pagination early with mocked and controlled integration tests. |
| Jira does not provide the needed burndown history | P1 chart cannot be computed truthfully | Prove source-data availability in Phase 2/5; descope or revise requirements if unavailable. |
| Story-point fields vary by Jira site/project | Wrong point totals | Resolve detection rules and override behavior; make field selection observable and testable. |
| Metric and edge-case decisions remain open | Rework and nondeterministic acceptance tests | Complete Phase 0 before coding metric logic. |

## Completion Criteria

- Phases M0–M7 exit criteria are satisfied, or any removed feature is explicitly descoped in the specification.
- Constitution checks pass after design and before implementation.
- Accepted success criteria SC-001 through SC-007 are verified.
- No Jira credentials or unapproved data are committed or sent to the frontend.
- The application has no periodic Jira polling.
