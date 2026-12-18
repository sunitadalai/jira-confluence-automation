# QA report

Date: 2026-12-18

## Environment and scope

- Chrome against the local development dashboard at `http://127.0.0.1:5173/`.
- Backend at `http://127.0.0.1:3001/`; Docker Compose PostgreSQL reported healthy.
- Dashboard used mock data; live Jira and database-backed behavior were not tested.

## Pages visited and elements tested

The application has one main page: **Sprint progress** (`/`).

- Page load: sample-data notice, active sprint, dates, issue-completion and story-point metrics, burndown chart, and footer were displayed.
- Refresh: clicked **Refresh**; `POST /api/refresh` returned HTTP 200 and the dashboard remained populated.
- Burndown: expanded **View daily values as a table** and verified the six daily values were displayed.
- Message form: tested empty submission, an invalid email, and a valid Name, Email, and Message submission. Required-field and email validation blocked invalid submissions. A valid submission cleared the fields and displayed: "Form submitted locally. Nothing was sent or saved."
- Browser console after the final form test: no errors or warnings; `GET /api/dashboard` returned HTTP 200.
- Full-page screenshots of the dashboard, including the expanded table, were captured in the session.

## Bugs found

| Issue | Status | Impact |
| --- | --- | --- |
| Initial browser visit requested `/favicon.ico` and received HTTP 404. | Open; not fixed in this session. | Missing favicon; dashboard functionality continued to work. |

No other errors were observed in the tested flows. The later navigation and form test produced no console errors or warnings.

## Changes and fixes applied

- Added a dashboard message form with required Name, Email, and Message fields, email validation, and local-only confirmation. Submissions are not sent or saved.
- Added frontend tests for invalid and valid submissions, field reset, and confirmation behavior. Updated the README and form styling.
- This form was a requested feature, not a fix for the favicon issue. No bug fix was applied for the 404.

## Verification and current status

- Frontend automated tests: **7 passed**.
- Frontend typecheck and lint: **passed**.
- Formatting check for changed frontend files: **passed** after formatting the test file.
- Manual dashboard and form flows: **passed** in mock mode.
- Remaining known issue: favicon HTTP 404 on the initial visit.
- Not covered: live Jira, production deployment, database persistence, and delivery or storage of form submissions. The form is intentionally local-only.
