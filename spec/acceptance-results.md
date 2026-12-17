# Acceptance Results

## Automated checks

| Check | Result |
|---|---|
| `npm run typecheck` | Passed for application and test TypeScript |
| `npm run lint` | Passed across API, frontend, and shared package |
| `npm run format:check` | Passed |
| `npm test` | Passed: API 37 tests, frontend 6 tests. The PostgreSQL test is skipped in this command because it requires `TEST_DATABASE_URL`. |
| `npm run test:integration` with the documented local `TEST_DATABASE_URL` | Passed: 1 PostgreSQL repository test using a temporary table |
| `npm run build` | Passed for shared package, API, and production frontend |
| Git secret-ignore check | Passed: `.env` and `.env.local` are ignored |
| Mock dashboard browser smoke check | Passed: sample dashboard rendered without browser console warnings |

## Success criteria

- **SC-001–SC-003:** Metric and Jira data-source tests cover issue eligibility, status categories, point totals, missing/invalid estimates, automatic field detection, and configured field overrides.
- **SC-004–SC-005:** Frontend tests cover initial load, explicit refresh, updated data, and no repeated requests while idle.
- **SC-006:** Security tests verify that API errors/logs and production client assets do not expose Jira credential values or configuration; environment files are ignored by Git. No live credentials were used.
- **SC-007:** Burndown tests cover actual point changes, scope changes, reopened work, and incomplete membership; the UI test covers unavailable burndown without fabricated values.
- **SC-008:** Service tests verify stale-snapshot fallback, unavailable behavior without a snapshot, and that failed persistence does not replace good data.
- **SC-009:** Mock-mode tests verify the sample response and no Jira fetch; the server selects the mock service without constructing the Jira/PostgreSQL service.
- **SC-010:** API tests cover untrusted origins, cross-site requests, and hostile host headers; the API and Vite scripts bind to loopback.

## Live Jira smoke test

Skipped because no local `.env` file or Jira credentials are configured. All automated Jira tests use mocked responses; no Jira requests were made during validation.
