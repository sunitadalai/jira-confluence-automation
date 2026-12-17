# Implementation Plan: Jira Sprint Progress Dashboard

**Branch**: `TBD` | **Date**: 2026-12-17 | **Spec**: [specification.md](./specification.md)

**Status**: Ready for implementation. The owner-approved decisions are recorded in [specification.md](./specification.md); T001–T008 are complete.

## Summary

Deliver a local, single-user React dashboard backed by an Express API that retrieves the configured Jira board's active sprint, calculates issue and story-point progress, displays a burndown when the required history is available, and refreshes only on page load or explicit user action.

The declared technology baseline is React 18 with Vite, Node.js with Express, and PostgreSQL 15 via Docker. The API must keep Atlassian credentials server-side, retrieve complete paginated results, and report errors without presenting incomplete or fabricated metrics as valid.

The owner approved Jira-only/read-only scope, loopback-only access, latest-good-snapshot persistence, TypeScript, mock mode, point eligibility and burndown behavior, field-selection defaults, and stale-data handling. The implementation uses a current snapshot only and never fabricates historical burndown points.

## Technical Context

**Language/Version**: TypeScript for frontend and backend; Node.js v26.15.0 is available and will be pinned in repository runtime configuration.
**Primary Dependencies**: React 18, Vite, Express, PostgreSQL driver, Jira REST APIs, and a React chart library.
**Storage**: PostgreSQL 15 via Docker stores one latest-good normalized active-sprint snapshot only. Successful refreshes replace it; failed/partial refreshes do not.
**Testing**: Focused unit and API integration tests with mocked Jira responses, UI acceptance checks, and PostgreSQL migration/repository validation. Routine tests do not require live Jira credentials.
**Target Platform**: Local Node.js service and browser on the developer's machine. Supported operating systems and browser versions are not specified.  
**Project Type**: Local web application with separate frontend and backend.  
**Performance Goals**: No numeric response-time or issue-volume threshold is required for this prototype.
**Constraints**: One user, one configured Jira board, active sprint only, read-only Jira access, no background polling, loopback-only binding, no app login, no credentials in browser-delivered code, and no historical snapshot retention.
**Scale/Scope**: One local user and one active sprint. Maximum issue volume is unspecified.

## Constitution Check

**Gate: PASS.** T001–T008 are complete; the owner-approved decisions are reflected in the specification and this plan.

| Constitution principle | Status | Plan response / required action |
|---|---|---|
| Requirements before implementation | **Pass** | T001 aligned the stack; T002–T008 recorded and incorporated the approved scope, access, persistence, and metric decisions. |
| Technology baseline | **Pass** | Use React 18/Vite, Node.js v26.15.0/Express, TypeScript, npm workspaces, and PostgreSQL 15 via Docker. |
| Security and credential handling | **Pass** | Use ignored `.env`, backend-only Jira Basic auth, loopback binding, and reject untrusted browser origins; no app login is required for this local-only v1. |
| Safe Atlassian integrations | **Pass** | Use the enhanced token-paginated sprint-issues endpoint and bulk changelog API recorded in `spec/research.md`; enforce complete pagination, timeouts, bounded safe retries, and clear errors. |
| Data integrity and minimization | **Pass** | Persist one latest-good normalized snapshot with only the fields needed for the dashboard; replace it transactionally after a complete successful refresh. |
| Testable, maintainable changes | **Pass** | Separate UI, API, Jira integration, metrics, and persistence responsibilities. Use fixtures/mocks and avoid live credentials in routine tests. |
| Accessible and clear user experience | **Pass** | Include keyboard access, semantic controls, loading/empty/error/stale states, and a text alternative for burndown information. |
| Reproducible development | **Planned** | Document setup, environment variables, PostgreSQL startup/migrations, and test/build commands. |

## Architecture Direction

As approved in Phase 0:

1. The React/Vite frontend calls the Express API; it never receives Jira credentials.
2. The Express API validates configuration, resolves the configured board and active sprint, retrieves all relevant Jira pages, and maps Jira responses into a stable internal representation.
3. Metric calculations are separate from transport and UI code. Issue completion uses the `Done` status category and the agreed Epic/sub-task rules.
4. Story-point calculations use the agreed field-selection and commitment rules. Burndown uses complete changelogs when available and returns an explicit unavailable state when completeness cannot be proved.
5. PostgreSQL stores one latest-good normalized active-sprint snapshot for stale fallback; it stores no credentials or historical snapshots.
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
│   │   ├── api/
│   │   ├── App.css
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   └── tests/
└── api/
    ├── src/
    │   ├── app.ts
    │   ├── config.ts
    │   ├── errors.ts
    │   ├── jira/
    │   ├── metrics/
    │   ├── persistence/
    │   └── services/
    └── tests/
packages/
└── shared/                 # Shared API contracts
db/
└── migrations/             # Versioned snapshot schema
docker-compose.yml
.env.example
README.md
```

Mock Jira responses are defined in the API data-source tests; browser behavior is covered in `apps/web/tests/`. **Structure Decision**: Use a small TypeScript npm-workspace monorepo with a React/Vite frontend, Express API, shared API contracts, and PostgreSQL 15 migrations/container configuration. Do not place application code under unrelated training/report directories.

## Phases and Milestones

### Phase 0 — Resolve specification and security gates (Complete)

**Purpose**: Record owner-approved decisions before implementation.

**Approved decisions**:

- Jira-only and read-only; Confluence is deferred to a separate specification.
- PostgreSQL stores the latest successful normalized active-sprint snapshot only, replacing it after successful refresh or sprint change.
- Bind frontend and API to loopback; no application login. Use Jira Basic auth from `.env`.
- TypeScript for frontend and backend; include explicit mock mode.
- Current-scope points use the issue-count eligibility rule: exclude Epics, include sub-tasks; missing values are omitted and counted.
- Daily actual story-point burndown uses local server calendar days, no ideal line, and is unavailable if history or membership is incomplete.
- Failed refresh retains last good data as stale with the last-success time; no saved data returns an explicit unavailable error.
- Zero eligible issues display `N/A`; board ID and name must resolve consistently; automatic field detection requires a unique exact case-insensitive match.
- Retry safe read requests at most twice and respect `Retry-After`; do not retry authentication or permission errors. No numeric performance SLO is required.

**Exit criteria**: Met. T001–T008 are complete; the approved specification contains testable requirements.

**Milestone M0 — Specification ready**: Complete.

### Phase 1 — Establish the development foundation

**Purpose**: Create a reproducible application workspace without connecting to real Jira.

**Work**:

- Create the root workspace and separate frontend/API/shared-package structure.
- Pin Node.js v26.15.0, use TypeScript and npm workspaces, and select test/build tools.
- Scaffold React 18 with Vite and the Express API with separate start, test, and build commands.
- Add safe configuration loading and an `.env.example`; confirm `.env` and local data are ignored by version control.
- Add a minimal API health endpoint and a frontend shell with loading, empty, and error state foundations.
- Add PostgreSQL 15 Docker startup, connection configuration, migration mechanism, and the approved latest-snapshot schema.

**Exit criteria**:

- Frontend and API start locally using documented commands.
- Configuration validation reports missing required values without exposing secrets.
- No Atlassian request is required for local startup or routine tests.
- PostgreSQL starts, readiness is checked, and the latest-snapshot migration applies.

**Milestone M1 — Local foundation runs**: The app shell, API, and approved local dependencies start reproducibly.

### Phase 2 — Build the Jira data-access boundary

**Purpose**: Retrieve a complete, validated view of the configured active sprint.

**Work**:

- Implement backend-only Jira configuration and credential handling.
- Resolve the configured board unambiguously and determine its active sprint.
- Retrieve sprint issues using the supported enhanced sprint-issues endpoint and complete token pagination.
- Retrieve Jira field metadata and apply the approved story-points field detection/override policy.
- Apply request timeouts, bounded safe retries, and explicit handling for authentication errors, permission errors, rate limits, malformed responses, and partial results.
- Retrieve issue changelogs in bounded batches and reconstruct daily remaining points only when sprint membership and the relevant history are complete.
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
- Exclude Epics and include sub-tasks; display `N/A` when the eligible set is empty.
- Render the counts and percentage in the React dashboard with accessible labels and loading, empty, and error states.
- Ensure a zero-issue sprint displays `N/A` and cannot produce an invalid numeric value.

**Exit criteria**:

- Fixture results exactly match hand-calculated totals, done counts, and percentage.
- Epics, sub-tasks, alternate Done status names, and the agreed zero-issue case are covered.
- Keyboard navigation and accessible status announcements pass the chosen checks.

**Milestone M3 — Issue progress verified**: The primary dashboard journey satisfies Story 1 and SC-001/SC-002.

### Phase 4 — Deliver story-point progress

**Purpose**: Provide committed and completed point totals using approved definitions.

**Work**:

- Apply the approved field detection and override behavior.
- Calculate current-scope committed points and Done-category points using the same issue eligibility rules as counts.
- Omit missing estimates from totals and report the number of unestimated eligible issues.
- Display the totals and any approved data-quality warning in the dashboard.

**Exit criteria**:

- Tests cover automatic field selection, explicit override, missing/invalid field, and ambiguous detection behavior.
- Fixture totals match the agreed definition exactly, including Epic/sub-task and scope-change rules.

**Milestone M4 — Point progress verified**: Story 2 and SC-003 pass against approved fixtures.

### Phase 5 — Deliver the active-sprint burndown

**Purpose**: Implement a truthful burndown based on an approved and available data source.

**Work**:

- Retrieve changelogs for sprint issue candidates using the official bulk changelog API and establish the complete sprint membership/history set.
- Reconstruct daily actual remaining story points at local server calendar-day boundaries; do not generate an ideal line.
- Provide an accessible text summary or equivalent non-visual representation.
- Show an explicit unavailable state if history or membership is missing/incomplete; never synthesize unsupported historical values.

**Exit criteria**:

- The data source and calculated series match a reviewed fixture with known values.
- Scope changes and reopened work are reflected only where complete Jira changelog records establish the history; otherwise the series is unavailable.
- Visual and non-visual chart information is understandable and accessible.

**Milestone M5 — Burndown verified**: Fixture-driven reconstruction passes, and live Jira data either produces a complete series or an explicit unavailable state without fabricated values.

### Phase 6 — Integrate refresh, persistence, and operational behavior

**Purpose**: Complete the page-load and manual-refresh lifecycle and verify the agreed local security boundary.

**Work**:

- Trigger the shared data retrieval path on initial page load and from the manual refresh control.
- Prevent timer-based polling; define behavior for repeated or overlapping manual refreshes.
- On failed/partial Jira refresh, retain the previous snapshot, show it as stale with its last-success time, or return an unavailable state if no good snapshot exists.
- Persist only the latest-good normalized snapshot; atomically replace it only after successful complete refresh.
- Enforce loopback binding and trusted-origin checks; ensure errors do not disclose secrets.
- Add rate-limit and timeout behavior consistent with the no-polling requirement.

**Exit criteria**:

- Tests verify initial load, explicit refresh, no automatic polling, and refresh failure behavior.
- Access-boundary tests and secret-leak checks pass.
- Snapshot persistence, migration, replacement, stale fallback, and retention match the approved policy.

**Milestone M6 — Refresh and operational controls verified**: Story 4, security criteria, and approved persistence behavior pass.

### Phase 7 — End-to-end acceptance and handoff

**Purpose**: Verify the complete v1 against the final specification.

**Work**:

- Run unit, integration, and frontend/browser acceptance checks using fixtures and mocks.
- Perform a controlled read-only manual check against the configured Jira board when the owner has configured `.env`; otherwise record the live smoke test as skipped with that reason.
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
| Jira permissions, pagination, or rate limits constrain data access | Incomplete or unavailable metrics | Test complete pagination, bounded retries, and permission failures with fixtures; report live permission requirements clearly. |
| Jira does not provide complete issue/sprint history for burndown | Daily series cannot be computed truthfully | Return burndown unavailable unless membership and changelog completeness are established. |
| Story-point fields vary by Jira site/project | Wrong point totals | Require unique exact-name detection or explicit field-ID override; fail clearly on ambiguity. |
| PostgreSQL is unavailable during refresh | New data cannot be safely retained as last-good | Treat refresh as unsuccessful, preserve the prior snapshot, and surface explicit stale/unavailable status. |
| Local API is called from an untrusted browser origin | Local Jira data might be queried through a browser-triggered request | Bind to loopback and validate browser origins on state-changing refresh requests. |

## Completion Criteria

- Phases M0–M7 exit criteria are satisfied, or any removed feature is explicitly descoped in the specification.
- Constitution checks pass after design and before implementation.
- Accepted success criteria SC-001 through SC-010 are verified.
- No Jira credentials or unapproved data are committed or sent to the frontend.
- The application has no periodic Jira polling.
