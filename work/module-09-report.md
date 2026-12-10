# Module 09 Completion Report

## Tracked Files
.gitignore
PROJECT_IDEAS.md
README.md
backlog.md
calculator.py
main.py
project_spec.md

## Backlog Commit History
abed76a Add implementation backlog for role staffing tracker

## backlog.md Contents
# Implementation Backlog: Role Staffing Tracker

Source: [project_spec.md](./project_spec.md)

## How to read this backlog
- Tasks are sized at about 1-3 hours. Each has a short acceptance note after the arrow.
- **[MVP]** = needed for the first usable release. **[Later]** = after the MVP.
- MVP scope you chose: all 7 metrics, dashboard + Chart.js, budget hiding for viewers, Excel export, PDF export.
- **Implied MVP dependencies:** budget hiding needs login and the admin/viewer roles, and the metrics need the loader and validation. These are tagged [MVP] even though they weren't picked directly.
- **Deferred:** daily scheduler, manual refresh button, export redaction, deployment and HTTPS. For the MVP the app loads data once at startup (spec 7.2) and keeps it in memory.
- Build order follows the spec milestones: loader/metrics -> API/UI -> auth -> export -> deploy.
- Spec references like (FR-3) and (§5) point to `project_spec.md`.

---

## Phase 1: Setup

### 1.1 Decisions to confirm (spec §10, using the assumptions meanwhile)
- [ ] [MVP] Confirm Priority values (assumed High / Medium / Low) -> values go into config
- [ ] [MVP] Confirm source of project budgets: config file vs. `Project Budgets` sheet (assume the sheet) -> decision recorded in `.env.example`
- [ ] [MVP] Confirm currency and number format for budget -> format string chosen, used in UI and exports
- [ ] [MVP] Confirm per-user accounts with admin/viewer roles (assumed) -> decision recorded
- [ ] [MVP] Confirm "In progress" counts as open for the open-by-project and open-by-priority metrics (assumed yes)
- [ ] [Later] Confirm daily refresh time (06:00) and time zone
- [ ] [Later] Confirm internal server/VM, HTTPS certificate and IT approvals

### 1.2 Environment and scaffold
- [ ] [MVP] Install Python 3.11+ and verify `python --version` -> the Microsoft Store shortcut is not enough
- [ ] [MVP] Create the `role-tracker/` layout from §8.1 (`app/`, `tests/`, `templates/`, `static/`) -> empty modules import cleanly
- [ ] [MVP] Create a virtualenv and `requirements.txt` (fastapi, uvicorn, pandas, openpyxl, reportlab, jinja2, passlib or bcrypt, itsdangerous, python-dotenv, pytest, httpx) -> `pip install -r requirements.txt` succeeds
- [ ] [MVP] Add `.gitignore` (`.env`, `.venv/`, `__pycache__/`, the on-disk cache file) -> `git status` shows no secrets
- [ ] [MVP] Add `.env.example` with every setting from §8.2 and placeholder values -> every setting has a comment
- [ ] [MVP] Write `app/config.py` to load settings from `.env` with defaults (`UPCOMING_START_DAYS=30`, and so on) -> missing required settings give a clear error at startup
- [ ] [MVP] Create `app/main.py` with a FastAPI app and a `GET /health` route -> `uvicorn app.main:app` starts

### 1.3 Sample data
- [ ] [MVP] Build the fixture spreadsheet `tests/fixtures/roles.xlsx` with the Roles sheet and the `Project Budgets` sheet -> opens in Excel
- [ ] [MVP] Cover the edge cases in the fixture: Cancelled roles, missing dates, zero Filled roles in one project, a project with no budget -> each case has at least one row
- [ ] [MVP] Add bad rows to the fixture: duplicate Role ID, missing Role ID, `Date filled` < `Date opened`, unknown Status, unknown Priority -> each one is listed in a comment sheet
- [ ] [MVP] Add a CSV copy of the Roles sheet `tests/fixtures/roles.csv` -> same rows as the xlsx
- [ ] [MVP] Hand-calculate the expected values for all 7 metrics and store them in `tests/fixtures/expected_metrics.json` -> reviewed once by the PMO lead

---

## Phase 2: Core Features

### 2.1 Loader and validation (`loader.py`, spec §3)
- [ ] [MVP] Read `.xlsx` (openpyxl) and `.csv` based on the file extension of `DATA_FILE_PATH` -> both fixtures give the same DataFrame
- [ ] [MVP] Normalise column names (trim, case-insensitive) and map them to the field names in §3.2 -> `" role id "` and `"ROLE ID"` both match
- [ ] [MVP] Check that required columns exist and give a clear error if one is missing -> the error names the missing column
- [ ] [MVP] Parse dates and numbers with tolerant handling of blanks -> blank optional values become null, not errors
- [ ] [MVP] Reject rows with a missing or duplicate `Role ID` and collect warnings -> the rows are excluded and each has a warning with its row number
- [ ] [MVP] Validate `Date filled` >= `Date opened` -> the bad row is flagged
- [ ] [MVP] Require `Date opened` on every row, and `Date filled` when Status is Filled -> missing values are flagged
- [ ] [MVP] Flag unknown `Status` and `Priority` values and keep the rows -> the row stays in the data with a warning
- [ ] [MVP] Read the `Project Budgets` sheet (`Project`, `Total Budget`) -> a missing sheet produces a warning, not a crash
- [ ] [MVP] Return a result object `{roles, budgets, warnings}` -> a single entry point `load_roles()`
- [ ] [MVP] Handle a missing, locked or malformed file with a clear error (§6.4) -> raises a typed `LoadError` with a readable message
- [ ] [MVP] Make sure names and budget values are never written to logs (§6.2) -> the log output is checked in a test

### 2.2 Metrics (`metrics.py`, spec §5)
- [ ] [MVP] Summary counts for Open, In progress, Filled and Cancelled (FR-3) -> match the fixture
- [ ] [MVP] Fill rate = Filled / (Open + In progress + Filled) × 100, excluding Cancelled -> returns 0, not a division error, when the denominator is 0
- [ ] [MVP] Open roles by project (Open + In progress) -> grouped counts sorted by project
- [ ] [MVP] Average time-to-fill in days over Filled roles -> returns null when there are no Filled roles
- [ ] [MVP] Open roles by priority, with an "Unspecified" group for blanks -> totals equal the open-by-project total
- [ ] [MVP] Aging of open roles: per-role days, calculated from today's date at view time -> `today` can be passed in for tests
- [ ] [MVP] Aging buckets 0-30, 31-60, 61-90, 90+ -> every open role lands in exactly one bucket
- [ ] [MVP] Upcoming start dates within `UPCOMING_START_DAYS`, sorted ascending -> past dates and null dates are excluded
- [ ] [MVP] Budget committed (sum of Filled roles' cost) per project and overall -> Cancelled and Open roles are excluded
- [ ] [MVP] Budget remaining = project total − committed -> a project with no budget returns "n/a", not 0
- [ ] [MVP] `compute_all_metrics(data, today)` returns one dict for the API -> output matches `expected_metrics.json`

### 2.3 Cache and state (minimal for the MVP, the scheduler is in Integration)
- [ ] [MVP] In-memory cache holding the last good data, the warnings and the `last_refreshed` timestamp -> one module-level accessor
- [ ] [MVP] Load the data once at startup and keep the last good data if a later load fails (§6.4) -> tested by breaking the file
- [ ] [MVP] Write a copy of the cache to disk (JSON) and read it back on restart (§7.2) -> the app restarts with the data intact

### 2.4 API (`main.py`, spec §8.3)
- [ ] [MVP] `GET /api/metrics` returns all metrics, the warnings and `last_refreshed` -> JSON schema documented in code with Pydantic models
- [ ] [MVP] Return a clear error payload when no data has ever loaded -> HTTP 503 with a message

### 2.5 Dashboard UI (spec §4, FR-3, FR-4, FR-9)
- [ ] [MVP] Jinja2 base template and `GET /` page -> renders with the fixture data
- [ ] [MVP] Summary cards for Open / In progress / Filled / Cancelled and the fill rate -> values match the API
- [ ] [MVP] Chart.js bar chart: open roles by project -> labels and counts match the API
- [ ] [MVP] Chart.js chart: open roles by priority -> includes the "Unspecified" group
- [ ] [MVP] Aging section: bucket chart plus a sortable table of open roles -> bucket totals equal the table row count
- [ ] [MVP] Upcoming start dates table -> sorted ascending, empty state shown when none
- [ ] [MVP] Budget section: committed vs. remaining per project and overall (admin view) -> uses the currency format from 1.1
- [ ] [MVP] Average time-to-fill tile -> shows "n/a" when there are no Filled roles
- [ ] [MVP] "Data last refreshed" timestamp in the header (§7.2) -> visible on every page
- [ ] [MVP] Data-quality warnings panel (FR-9) -> lists the row number and the reason, hidden when there are none
- [ ] [MVP] Error banner when the last load failed, showing the time of the last good load (§7.3) -> visible without hiding the old data
- [ ] [MVP] Basic responsive CSS, with Chart.js served from `static/` rather than a CDN since the app is internal -> works offline on the internal network

---

## Phase 3: Integration

### 3.1 Authentication and roles (`auth.py`, spec §6.2, FR-6, FR-7)
- [ ] [MVP] User store: per-user accounts with a role (admin / viewer) and hashed passwords, loaded from `.env` or a users file -> no plain-text passwords anywhere
- [ ] [MVP] Script to create a user and print its hashed password -> output can be pasted into config
- [ ] [MVP] `POST /login` that verifies the password and sets a signed session cookie (`SECRET_KEY`) -> the cookie is HttpOnly and SameSite
- [ ] [MVP] `POST /logout` that clears the session -> the cookie is invalid afterwards
- [ ] [MVP] Login page and a redirect to it for unauthenticated page requests -> returns to the requested page after login
- [ ] [MVP] Auth dependency applied to all routes except `/login` and `/health` -> unauthenticated API calls get HTTP 401
- [ ] [MVP] `require_admin` dependency for admin-only routes -> a viewer gets HTTP 403
- [ ] [MVP] Basic brute-force protection on login (small delay or attempt limit) -> repeated failures are slowed
- [ ] [MVP] Budget hiding in `GET /api/metrics`: viewers never receive the budget fields (FR-7) -> the keys are absent, not null
- [ ] [MVP] Hide the budget section in the dashboard template for viewers -> not rendered in the HTML source
- [ ] [MVP] Leave the assignee name out of the API and the UI when it isn't needed -> only fields the dashboard uses are sent

### 3.2 Excel and PDF export (`export.py`, spec FR-5)
- [ ] [MVP] `GET /export/excel` returns an `.xlsx` of the current view with summary, metrics and the open-roles table (openpyxl) -> opens in Excel without a repair prompt
- [ ] [MVP] Budget sheet in the Excel export for admins only -> a viewer's file has no budget data in any sheet
- [ ] [MVP] `GET /export/pdf` returns a PDF of the current view (reportlab) with the "Data last refreshed" timestamp -> readable on A4
- [ ] [MVP] Charts in the PDF (matplotlib images or reportlab graphics) -> at least the open-by-project and aging charts
- [ ] [MVP] Budget section in the PDF for admins only -> a viewer's PDF text has no budget values
- [ ] [MVP] Download buttons on the dashboard -> exports need a valid session
- [ ] [MVP] Both exports built from the same cached data and metrics as the dashboard -> totals match the page
- [ ] [Later] `REDACT_EXPORTS` option: redact budget and assignee names in both exports (FR-8) -> the redacted text is not in the file bytes
- [ ] [Later] Redaction applies to admins as well when enabled -> tested with an admin session

### 3.3 Scheduler and manual refresh (spec §7, FR-1, FR-2)
- [ ] [Later] `scheduler.py` with APScheduler running the refresh job at `REFRESH_TIME` in `REFRESH_TIMEZONE` -> the job time is logged on startup
- [ ] [Later] Refresh job = load, validate, update the cache and the disk copy, set `last_refreshed` -> the same function is used at startup
- [ ] [Later] On startup, load immediately if there is no cache or it is more than 24 hours old -> tested with a stale cache file
- [ ] [Later] Failure handling: log the error, keep the last good data and retry on the next run (§7.3) -> the warning banner appears
- [ ] [Later] `POST /api/refresh` (admin only), also usable by an external scheduler -> a viewer gets HTTP 403
- [ ] [Later] Support a service token for `POST /api/refresh` from Task Scheduler or cron -> documented in the README
- [ ] [Later] Refresh button on the dashboard (admin only) -> updates the page and the timestamp without a full reload
- [ ] [Later] Prevent two refreshes running at the same time (lock) -> a second request waits or returns "in progress"

### 3.4 Deployment (spec §11 milestone 6)
- [ ] [Later] Choose how to run the app as a service on the internal VM (Windows service/NSSM or systemd) -> restarts after a reboot
- [ ] [Later] Set up HTTPS with the internal certificate (reverse proxy or uvicorn SSL options) -> HTTP redirects to HTTPS
- [ ] [Later] Set the secure flag on the session cookie once HTTPS is in place -> verified in the browser
- [ ] [Later] Production `.env` with a real `SECRET_KEY`, users and the data file path -> not stored in git
- [ ] [Later] Grant the service account read access to the spreadsheet location -> a refresh succeeds from the service
- [ ] [Later] Log rotation, with logs checked for PII -> no names or budget values appear

---

## Phase 4: Testing

### 4.1 Unit tests (spec §9, pytest)
- [ ] [MVP] Set up pytest config and shared fixtures (`conftest.py`) -> `pytest` runs from the project root
- [ ] [MVP] Loader: required columns, case/whitespace column matching, xlsx vs. csv -> both formats pass
- [ ] [MVP] Loader: duplicate and missing Role ID, date order, unknown Status/Priority -> each creates the expected warning
- [ ] [MVP] Loader: missing, locked and malformed files -> `LoadError` with a clear message
- [ ] [MVP] Metrics: one test per metric against `expected_metrics.json` -> all 7 match the hand-calculated values
- [ ] [MVP] Metrics edge cases: zero Filled roles, only Cancelled roles, a project with no budget, missing `Start date` -> no crashes or division errors
- [ ] [MVP] Aging and upcoming-start tests with a fixed `today` -> results are stable across days
- [ ] [MVP] Cache: last good data is kept after a failed load, and the disk copy round-trips -> both pass

### 4.2 Authorization tests (spec §9.1)
- [ ] [MVP] Unauthenticated requests to `/`, `/api/metrics` and both exports are rejected -> 401 or a redirect
- [ ] [MVP] Viewer: `/api/metrics` has no budget fields -> checked with a recursive key search
- [ ] [MVP] Viewer: the dashboard HTML has no budget section or values -> checked in the response body
- [ ] [MVP] Viewer: the Excel export has no budget data -> every sheet is inspected
- [ ] [MVP] Viewer: the PDF export has no budget values -> the extracted text is checked
- [ ] [MVP] Admin can see budget data in the API, UI and exports -> positive control
- [ ] [MVP] Wrong password, tampered cookie and logged-out session are rejected -> all give 401
- [ ] [Later] Viewer calling `POST /api/refresh` gets 403 -> once the refresh route exists

### 4.3 Integration and acceptance (spec §9.2)
- [ ] [MVP] API tests with FastAPI `TestClient` for login, `/api/metrics` and exports -> run against the fixture
- [ ] [MVP] Acceptance 2: all seven metrics match the hand-calculated values -> automated test
- [ ] [MVP] Acceptance 3: unauthenticated requests are rejected and viewers never receive budget fields -> automated test
- [ ] [MVP] Acceptance 4: the exports reflect the current view -> totals compared with the API
- [ ] [MVP] Acceptance 5: bad rows give visible warnings without crashing the app -> the page loads with the bad fixture
- [ ] [MVP] Manual check of the dashboard in a browser on the fixture data -> charts render, no console errors
- [ ] [Later] Acceptance 1: the scheduled refresh runs at the configured time and the manual button does the same -> tested with a short interval
- [ ] [Later] Acceptance 4 (redaction): the export is redacted when `REDACT_EXPORTS` is on -> automated test
- [ ] [MVP] Test with a copy of the real spreadsheet, with PII removed -> issues found are logged as new tasks
- [ ] [Later] User acceptance testing with the PMO lead and the team on the internal server -> sign-off recorded

---

## Phase 5: Documentation

- [ ] [MVP] `README.md`: purpose, requirements, install and run steps -> a new person can start the app from it
- [ ] [MVP] Document every `.env` setting with its default and an example (§8.2) -> matches `.env.example`
- [ ] [MVP] Document the spreadsheet format: columns, types, required fields and the `Project Budgets` sheet (§3) -> includes a sample
- [ ] [MVP] Document the validation rules and what each warning means (§3.4) -> one line per warning
- [ ] [MVP] Document the metric definitions as the code implements them (§5) -> same wording as the spec
- [ ] [MVP] How to create users and assign admin / viewer roles -> the steps are tested once
- [ ] [MVP] API reference for the endpoints in §8.3, with permissions -> the table is generated from, or checked against, the FastAPI docs
- [ ] [MVP] Security notes: secrets in `.env`, PII handling, budget visibility -> matches §6.2
- [ ] [Later] Admin guide: refresh schedule, manual refresh, external scheduler via `POST /api/refresh`, failure behaviour (§7)
- [ ] [Later] Deployment guide: service setup, HTTPS, logs, backup of the cache file
- [ ] [Later] Redaction guide for `REDACT_EXPORTS` (FR-8)
- [ ] [Later] Short user guide for viewers and admins, with screenshots
- [ ] [Later] Update the spec's open items (§10) with the final decisions, and fix the section numbering in §9 (the subsections are numbered 8.1 and 8.2)

---

## Suggested sprint grouping (MVP first)
1. **Sprint 1:** Phase 1 (all MVP tasks) and 2.1 Loader -> spec milestones 1-2 begin.
2. **Sprint 2:** 2.2 Metrics, 2.3 Cache, 4.1 unit tests -> milestone 2 complete.
3. **Sprint 3:** 2.4 API, 2.5 Dashboard -> milestone 3.
4. **Sprint 4:** 3.1 Auth and budget hiding, 4.2 authorization tests -> milestone 4.
5. **Sprint 5:** 3.2 Excel/PDF export, 4.3 acceptance tests, MVP documentation -> milestone 5 (without redaction).
6. **After the MVP:** 3.3 Scheduler and refresh, redaction, 3.4 Deployment, UAT, remaining documentation -> milestone 6.
