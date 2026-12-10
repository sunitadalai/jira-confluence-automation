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
| FR-8 | Support a **mock-data mode** so the UI works before credentials are set up (recommended, pending confirmation). |

## 5. Non-functional requirements
- **Stack:** Python backend (suggested: FastAPI) serving a simple local web page with charts (suggested: Chart.js).
- **Security:** Jira URL, email and API token are stored in a **git-ignored `.env` file**. The token is never exposed to the browser or committed.
- **API usage:** No polling or auto-refresh, which keeps Jira API calls minimal.
- **Config:** Jira URL, board ID or name, and the optional story points field override are set in `.env`.

## 6. Out of scope (for now)
- Multiple boards or teams, and past or selectable sprints.
- Per-assignee workload, blockers/flagged issues, scope-change tracking, velocity history.
- Auto-refresh, wall-display mode, multi-user access, hosted deployment.

## 7. Open items
- Jira site URL and board ID or name (to be placed in `.env`, not shared in chat).
- Confirm whether to include the mock-data mode (FR-8).

## 8. Suggested next steps
1. Scaffold the project: backend, `.env.example`, `.gitignore`.
2. Build the mock-data mode and the UI first.
3. Connect the Jira API: active sprint, issues, story points field detection, burndown calculation.
4. Test against the real board.
