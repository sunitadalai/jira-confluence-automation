# Specification-to-Implementation Checklist

**Reviewed:** 2026-12-17
**Specification:** [specification.md](./specification.md)
**Implementation:** Current committed dashboard implementation

## Assessment method

- **Implemented?** indicates whether code for the stated behavior exists.
- **Does it work?** reflects automated/local checks. Jira-dependent behavior is marked mock-verified where no live Jira site was available.
- Evidence links point to the implementation and/or focused tests.

## Functional requirements

| Requirement | Implemented? | Does it work? | Evidence and qualification |
|---|---|---|---|
| FR-001 — Local, single-user browser dashboard | Yes | Verified locally | API and Vite bind to loopback; API health and browser smoke checks passed. [server.ts](../apps/api/src/server.ts), [App.tsx](../apps/web/src/App.tsx) |
| FR-002 — Resolve the configured Jira site, board, and active sprint | Yes | Mock-verified; live Jira not verified | Board/sprint resolution and name/ID cases have fixture tests. No live Jira credentials were configured. [data-source.ts](../apps/api/src/jira/data-source.ts), [jira-data-source.test.ts](../apps/api/tests/jira-data-source.test.ts) |
| FR-003 — Limit data to the configured board's active sprint | Yes | Mock-verified | Requests use the resolved board's active sprint ID and enhanced sprint-issue endpoint. [data-source.ts](../apps/api/src/jira/data-source.ts) |
| FR-004 — Fetch current sprint data on page load | Yes | Verified | The React mount triggers the dashboard request; frontend tests cover initial load. [App.tsx](../apps/web/src/App.tsx), [App.test.tsx](../apps/web/tests/App.test.tsx) |
| FR-005 — User-initiated manual refresh | Yes | Verified | Refresh control posts to the refresh API; tests verify updated data after activation. [App.tsx](../apps/web/src/App.tsx), [App.test.tsx](../apps/web/tests/App.test.tsx), [app.test.ts](../apps/api/tests/app.test.ts) |
| FR-006 — No periodic/background polling | Yes | Verified | UI test advances time while idle and confirms no repeat request. [App.test.tsx](../apps/web/tests/App.test.tsx) |
| FR-007 — Show eligible, completed, and percentage metrics | Yes | Verified with fixtures | Metrics are calculated in the API and rendered in the dashboard. [calculate.ts](../apps/api/src/metrics/calculate.ts), [metrics.test.ts](../apps/api/tests/metrics.test.ts), [App.tsx](../apps/web/src/App.tsx) |
| FR-008 — Completion is based on Jira's `Done` status category | Yes | Partially verified | Calculation uses the category rather than the display name. A fixture with a differently named status in the `Done` category would strengthen regression coverage. [calculate.ts](../apps/api/src/metrics/calculate.ts), [metrics.test.ts](../apps/api/tests/metrics.test.ts) |
| FR-009 — Exclude Epics; include sub-tasks | Yes | Verified | Metric tests cover Epic exclusion and sub-task inclusion. [calculate.ts](../apps/api/src/metrics/calculate.ts), [metrics.test.ts](../apps/api/tests/metrics.test.ts) |
| FR-010 — Correct percentage and `N/A` for zero issues | Yes | Verified | Zero eligible issues produce a null percentage, rendered as `N/A`; calculation tests cover zero issues. [calculate.ts](../apps/api/src/metrics/calculate.ts), [metrics.test.ts](../apps/api/tests/metrics.test.ts), [App.tsx](../apps/web/src/App.tsx) |
| FR-011 — Show committed and completed point totals | Yes | Verified with fixtures | Totals are included in the shared response and rendered by the frontend. [index.ts](../packages/shared/src/index.ts), [calculate.ts](../apps/api/src/metrics/calculate.ts), [App.tsx](../apps/web/src/App.tsx) |
| FR-011a — Current-scope commitment; completed points only for `Done` issues | Yes | Mock-verified | Current sprint issues feed both calculations; completed points filter on the `Done` category. [data-source.ts](../apps/api/src/jira/data-source.ts), [calculate.ts](../apps/api/src/metrics/calculate.ts) |
| FR-011b — Exclude missing estimates and count unestimated issues | Yes | Verified | Tests cover missing and invalid estimates; the UI has a visible unestimated-issue notice. [metrics.test.ts](../apps/api/tests/metrics.test.ts), [App.tsx](../apps/web/src/App.tsx) |
| FR-012 — Discover story-points field through Jira fields API | Yes | Mock-verified | Tests cover automatic exact-name field discovery, missing field, and ambiguous match. [data-source.ts](../apps/api/src/jira/data-source.ts), [jira-data-source.test.ts](../apps/api/tests/jira-data-source.test.ts) |
| FR-013 — Allow explicit story-points field override | Yes | Mock-verified | A test confirms override precedence when automatic matches are ambiguous. A nonexistent override is rejected by implementation but lacks a focused test. [data-source.ts](../apps/api/src/jira/data-source.ts), [jira-data-source.test.ts](../apps/api/tests/jira-data-source.test.ts) |
| FR-014 — Actual daily local-timezone burndown; unavailable if incomplete; no ideal line | Yes | Mock-verified; live history not verified | History reconstruction tests cover point changes, scope changes, reopened work, and incomplete membership. No live Jira changelog has been validated. [burndown.ts](../apps/api/src/metrics/burndown.ts), [metrics.test.ts](../apps/api/tests/metrics.test.ts), [data-source.ts](../apps/api/src/jira/data-source.ts) |
| FR-015 — Report retrieval/field failures; never substitute fabricated success data | Yes | Verified with simulated failures | Service and UI tests cover unavailable/stale states and avoid presenting failed refreshes as fresh. [jira-dashboard-service.ts](../apps/api/src/services/jira-dashboard-service.ts), [dashboard-service.test.ts](../apps/api/tests/dashboard-service.test.ts), [App.test.tsx](../apps/web/tests/App.test.tsx) |
| FR-016 — `.env` configuration; backend-only Basic auth; no committed/client secrets | Yes | Verified with canary values and build checks | Configuration validation, Basic-auth client test, ignored-env check, API/log redaction test, and built-asset check pass. No real credentials were used. [config.ts](../apps/api/src/config.ts), [client.ts](../apps/api/src/jira/client.ts), [security.test.ts](../apps/api/tests/security/security.test.ts), [.env.example](../.env.example) |
| FR-017 — Board ID/name selection; reject conflicting selectors | Yes | Mock-verified | Tests cover case-insensitive name lookup and conflicting ID/name selectors. [data-source.ts](../apps/api/src/jira/data-source.ts), [jira-data-source.test.ts](../apps/api/tests/jira-data-source.test.ts) |
| FR-018 — Explicit mock/Jira mode; mock is default in example; no Jira or DB persistence in mock | Yes | Partially verified | Mock mode is default and sample-labeled; a test confirms the mock service makes no `fetch` calls. The service selection avoids creating the Jira/PostgreSQL service, but there is no process-level test asserting zero database socket connections. [config.ts](../apps/api/src/config.ts), [server.ts](../apps/api/src/server.ts), [mock-dashboard-service.ts](../apps/api/src/services/mock-dashboard-service.ts), [mock-service.test.ts](../apps/api/tests/mock-service.test.ts), [App.tsx](../apps/web/src/App.tsx) |
| FR-019 — Store only the latest successful snapshot and replace atomically | Yes | Verified against PostgreSQL | Upsert uses one constrained slot; integration test verifies replacement and one-row retention. [001_dashboard_snapshot.sql](../db/migrations/001_dashboard_snapshot.sql), [snapshot-repository.ts](../apps/api/src/persistence/snapshot-repository.ts), [postgres.integration.test.ts](../apps/api/tests/postgres.integration.test.ts) |
| FR-020 — Loopback-only servers and reject untrusted browser origins | Yes | Verified by code and API tests | API host/origin and cross-site checks are tested; the API/Vite startup commands bind to `127.0.0.1`. A non-loopback socket connection is not exercised by the unit tests. [app.ts](../apps/api/src/app.ts), [app.test.ts](../apps/api/tests/app.test.ts), [server.ts](../apps/api/src/server.ts), [vite.config.ts](../apps/web/vite.config.ts) |
| FR-021 — Retrieve complete issue and changelog pages; reject incomplete data | Yes | Partially verified | Issue token pagination and incomplete issue pages are tested. Changelog pagination is implemented but lacks a multi-page fixture test; live Jira pagination is unverified. [data-source.ts](../apps/api/src/jira/data-source.ts), [jira-data-source.test.ts](../apps/api/tests/jira-data-source.test.ts) |
| FR-022 — Fetch fresh on load/refresh; stale fallback with last-success time | Yes | Verified with service/UI tests | Tests cover stale fallback, unavailable without a snapshot, and visible stale state. [jira-dashboard-service.ts](../apps/api/src/services/jira-dashboard-service.ts), [dashboard-service.test.ts](../apps/api/tests/dashboard-service.test.ts), [App.test.tsx](../apps/web/tests/App.test.tsx) |
| FR-023 — At most two safe-read retries; honor `Retry-After`; do not retry auth/permission errors | Yes | Mostly verified | Tests verify at most two retries, `Retry-After`, and no retry on 401. The 403 no-retry path is implemented but lacks its own retry-count assertion. [client.ts](../apps/api/src/jira/client.ts), [jira-client.test.ts](../apps/api/tests/jira-client.test.ts) |
| FR-024 — Exact case-insensitive field matching; explicit override; clear missing/ambiguous error | Yes | Partially verified | Tests cover automatic match, missing/ambiguous field, and a valid override. Invalid/inaccessible override behavior is implemented but not fully covered by focused tests; live permissions are unverified. [data-source.ts](../apps/api/src/jira/data-source.ts), [jira-data-source.test.ts](../apps/api/tests/jira-data-source.test.ts) |
| FR-025 — Unknown-status issues remain in denominator and produce warning | Yes | Partially verified | Metrics retain unknown-status issues as incomplete and count them; UI renders a warning. A focused UI assertion for that warning is absent. [calculate.ts](../apps/api/src/metrics/calculate.ts), [metrics.test.ts](../apps/api/tests/metrics.test.ts), [App.tsx](../apps/web/src/App.tsx) |
| FR-026 — Missing, nonnumeric, and negative estimates excluded; zero valid | Yes | Partially verified | Missing and negative estimates are covered by metric tests; normalization accepts finite nonnegative numbers, including zero. A direct zero/nonnumeric Jira-field fixture test is absent. [data-source.ts](../apps/api/src/jira/data-source.ts), [calculate.ts](../apps/api/src/metrics/calculate.ts), [metrics.test.ts](../apps/api/tests/metrics.test.ts) |
| FR-027 — Explicit errors for inaccessible/invalid board or no active sprint; never show another sprint as current | Yes | Mock-verified | Tests cover invalid/conflicting selectors and no-active-sprint behavior, including not serving a previous sprint snapshot. Actual Jira permission failures were not live-tested. [data-source.ts](../apps/api/src/jira/data-source.ts), [jira-dashboard-service.ts](../apps/api/src/services/jira-dashboard-service.ts), [dashboard-service.test.ts](../apps/api/tests/dashboard-service.test.ts) |

## Non-functional requirements

| Requirement | Implemented? | Does it work? | Evidence and qualification |
|---|---|---|---|
| NFR-001 — No unnecessary requests or background polling | Yes | Verified | Frontend test confirms no request occurs while idle. [App.test.tsx](../apps/web/tests/App.test.tsx) |
| NFR-002 — Distinguish loading, unavailable, and successful data | Yes | Verified | UI uses loading status, unavailable/error state, and rendered fresh dashboard; tests cover loading and unavailable states. [App.tsx](../apps/web/src/App.tsx), [App.test.tsx](../apps/web/tests/App.test.tsx) |
| NFR-003 — No secrets in assets, responses, logs, or errors | Yes | Verified with canary values | Security tests check API response/log redaction and built client assets; actual secrets were not present to scan. [security.test.ts](../apps/api/tests/security/security.test.ts), [app.ts](../apps/api/src/app.ts) |
| NFR-004 — Remain usable when point values or burndown are unavailable | Yes | Verified with fixtures | Unestimated values are reported; unavailable burndown is shown without a fabricated series. [App.tsx](../apps/web/src/App.tsx), [App.test.tsx](../apps/web/tests/App.test.tsx) |
| NFR-005 — Persist only allowed issue fields and minimum sprint/refresh metadata | Partial / wording needs clarification | PostgreSQL behavior verified; strict field-list compliance is ambiguous | Current snapshot persists board/sprint identifiers and names, fetch time, and aggregate dashboard JSON (metrics and burndown), not individual issue ID/key/type/status/estimate rows. It avoids summaries, assignees, and credentials. Confirm whether derived aggregates are explicitly allowed by this “only” list. [001_dashboard_snapshot.sql](../db/migrations/001_dashboard_snapshot.sql), [snapshot-repository.ts](../apps/api/src/persistence/snapshot-repository.ts) |
| NFR-006 — Percentages to one decimal; points to at most two decimals without trailing zeroes | Yes | Implemented; formatting behavior is code-reviewed, not exhaustively asserted | UI uses one decimal for percentages and `Intl.NumberFormat` with a two-decimal maximum for points. [App.tsx](../apps/web/src/App.tsx) |
| NFR-007 — Keyboard operation, semantic labels, announcements, and chart text alternative | Yes | Partially verified | Frontend tests exercise keyboard focus and the data table; code provides semantic progress bars, status/alert roles, chart description, and table alternative. No automated axe audit or assistive-technology session was run. [App.tsx](../apps/web/src/App.tsx), [App.test.tsx](../apps/web/tests/App.test.tsx) |
| NFR-008 — No numeric performance SLO | N/A | Consistent with specification | No unapproved numeric performance target is introduced. [plan.md](./plan.md) |

## User-story and scenario coverage

- **US1 — Issue progress:** Implemented; metric and UI fixture tests cover counts, completion, eligibility, and zero issues. Live Jira remains unverified.
- **US2 — Story points:** Implemented; metric/data-source fixtures cover estimates and field selection. Invalid/inaccessible override and a direct zero-estimate fixture are coverage gaps.
- **US3 — Burndown:** Implemented conservatively; fixture tests cover point/status/scope history and unavailable membership. Real Jira changelog formats/completeness remain an external validation risk.
- **US4 — Refresh:** Implemented; tests cover initial load, explicit refresh, stale/unavailable behavior, and no polling.

## Validation performed

- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run format:check` — passed.
- `npm test` — passed: 37 API tests and 6 frontend tests; the PostgreSQL integration test is skipped by the default suite unless `TEST_DATABASE_URL` is set.
- `npm run test:integration` with the documented local test URL — passed: 1 PostgreSQL repository test.
- `npm run build` — passed for shared package, API, and frontend.
- Local mock-mode browser smoke check — passed.
- Live Jira smoke test — not run; no local `.env` credentials were configured.

## Follow-up items

1. Clarify whether NFR-005 permits storing derived dashboard metrics and burndown values in the single snapshot.
2. Add focused regression tests for alternate display names in the `Done` category, changelog multi-page retrieval, invalid field override, zero/nonnumeric point values, and UI warning for unknown statuses.
3. Perform a read-only live Jira smoke test when valid local configuration is available.
