# Requirements Document: Jira Sprint Progress Dashboard

## 1. Purpose
A personal dashboard that shows my team's progress in the current Jira sprint.

## 2. Users and usage
- **Audience:** Me only (personal view).
- **Deployment:** Runs locally and is opened in a browser.

## 3. Data source
- **System:** Jira Cloud (`yourcompany.atlassian.net`).
- **Integration:** Live Jira REST API (Jira Software/Agile and core APIs).
- **Auth:** Email + API token (Basic auth), used from the backend only.
- **Scope:** One board, active sprint only.

## 4. Functional requirements
| ID | Requirement |
|---|---|
| FR-1 | Show **overall completion %** by issue count (Done ÷ total in the sprint). |
| FR-2 | Show **story points committed vs. completed**. |
| FR-3 | Show a **burndown chart** for the active sprint. |
| FR-4 | **Done** means the Jira status category is "Done", whatever the status is named. |
| FR-5 | Count all issue types **except Epics**. Sub-tasks are included. |
| FR-6 | **Auto-detect the story points field** through the Jira fields API. The field ID can be overridden in config. |
| FR-7 | Fetch data **on page load**, and provide a **manual refresh button**. |
| FR-8 | Support an explicit **mock-data mode** so the UI works before credentials are set up. Mock mode is visibly labeled and never calls Jira or writes to PostgreSQL. |

### Approved metric and refresh rules
- “Committed” points are current-scope estimates in the active sprint; exclude Epics and include sub-tasks for both issue counts and point totals.
- Missing story-point values are excluded from totals and counted. Zero eligible issues display `N/A`.
- The burndown is daily actual remaining story points, bucketed by local server calendar day, with no ideal line. Show it as unavailable when Jira history or sprint membership is incomplete.
- A failed refresh retains the latest successful snapshot and labels it stale with its last-success time; without a prior snapshot, show an unavailable/error state.
- PostgreSQL stores only the latest-good normalized snapshot; each successful refresh replaces it. Do not retain historical snapshots, credentials, summaries, or assignees.
- Bind the frontend and API to loopback only; no application login is required. Reject untrusted browser origins.
- If both board ID and board name are configured, they must resolve to the same board. Story-point field detection requires a unique exact case-insensitive match for `Story Points` or `Story point estimate`; an explicit field ID overrides detection.
- Use bounded safe-read retries (at most two retries), honoring `Retry-After`; never retry authentication or permission failures.

## 5. Non-functional requirements
- **Stack:** React 18 with Vite frontend; Node.js with Express backend; PostgreSQL 15 via Docker for development and testing.
- **Security:** Jira URL, email and API token are stored in a **git-ignored `.env` file** and used by the backend with Basic auth. The token is never exposed to the browser or committed.
- **API usage:** No polling or auto-refresh, which keeps Jira API calls minimal.
- **Config:** Jira URL, board ID or name, and the optional story points field override are set in `.env`.

## 6. Out of scope (for now)
- Multiple boards or teams, and past or selectable sprints.
- Per-assignee workload, blockers/flagged issues, scope-change tracking, velocity history.
- Auto-refresh, wall-display mode, multi-user access, hosted deployment.

## 7. Open items
- The project owner must configure the Jira site URL, email, API token, and board ID or name locally in `.env` before the live smoke test. Do not share credentials in chat.

## 8. Suggested next steps
1. Scaffold the project: backend, `.env.example`, `.gitignore`.
2. Build the mock-data mode and the UI first.
3. Connect the Jira API: active sprint, issues, story points field detection, burndown calculation.
4. Test against the real board.
