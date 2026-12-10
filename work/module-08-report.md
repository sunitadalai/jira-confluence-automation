# Module 08 Completion Report

## Tracked Files
.gitignore
PROJECT_IDEAS.md
README.md
calculator.py
main.py
project_spec.md

## Spec Commit History
8da4c31 Add technical specification for role staffing tracker

## project_spec.md Contents
# Technical Specification: Role Staffing Tracker (Open / Filled Roles Automation)

## 1. Overview
### 1.1 Purpose
Automate tracking and reporting of how many roles are open, in progress and filled, for a PMO lead/analyst managing staffing for software/IT delivery projects.

### 1.2 Context
| Item | Value |
|---|---|
| Owner / primary user | PMO lead/analyst |
| Team size | 1-10 people |
| Project type | Software / IT delivery |
| Source of truth | Excel / CSV spreadsheet |
| Relationship to other work | Separate app from the Jira Sprint Dashboard (see `REQUIREMENTS.md`), with a similar structure |

## 2. Goals and non-goals
### Goals
- Provide an always-current view of role status from the spreadsheet.
- Compute staffing metrics (section 5) automatically.
- Share the dashboard with a team behind a login.
- Export a report (Excel/PDF).

### Non-goals (v1)
- Integration with Jira, HR or ATS systems.
- Company SSO.
- Daily snapshots retained for history, and trend charts (only the latest daily load is kept).
- Scheduled email delivery.
- Editing role data in the UI (the spreadsheet remains the source of truth).

## 3. Data model
### 3.1 Source
One Excel (`.xlsx`) or CSV file, with one row per role. The file path is set in config.

### 3.2 Fields
| Column | Type | Required | Notes |
|---|---|---|---|
| Role ID | string | Yes | Unique key |
| Role title | string | Yes | |
| Project | string | Yes | |
| Status | enum | Yes | `Open`, `In progress`, `Filled`, `Cancelled` |
| Assignee / hire name | string | No | Sensitive (PII) |
| Start date | date | No | |
| Date opened / requested | date | Yes | Used for aging and time-to-fill |
| Date filled | date | When Filled | Used for time-to-fill |
| Required skills / level | string | No | |
| Priority | enum | No | For example High / Medium / Low (values defined in config) |
| Hiring manager | string | No | |
| Location / team | string | No | |
| Budget / cost | number | No | Sensitive |

### 3.3 Project budgets
A total budget per project is needed for "remaining budget". It is supplied via a config file or a second sheet named `Project Budgets` (columns: `Project`, `Total Budget`).

### 3.4 Validation rules
- Reject rows with a missing or duplicate `Role ID`, and report them as data-quality warnings in the UI.
- `Date filled` must be on or after `Date opened`.
- Unknown `Status` or `Priority` values are flagged, not silently dropped.
- Column names are matched case-insensitively with trimmed whitespace.

## 4. Functional requirements
| ID | Requirement |
|---|---|
| FR-1 | Load roles from the configured spreadsheet **once a day** on a schedule (see section 7). The dashboard serves the most recently loaded data. |
| FR-2 | Provide an on-demand **manual refresh button** (admin only) that re-reads the file outside the daily schedule. |
| FR-3 | Show summary counts for Open, In progress, Filled and Cancelled roles. |
| FR-4 | Show the metrics listed in section 5. |
| FR-5 | Provide an **exportable report** (Excel and PDF) of the current view. |
| FR-6 | Require **login** to access the dashboard and exports. |
| FR-7 | Hide budget data from users who do not have the **admin** role. |
| FR-8 | Provide a config option to **redact sensitive fields** (budget, assignee names) in exports. |
| FR-9 | Show data-quality warnings from validation (section 3.4). |

## 5. Metrics
| Metric | Definition |
|---|---|
| **Fill rate** | `Filled / (Open + In progress + Filled)` × 100. Cancelled roles are excluded. |
| **Open roles by project** | Count of Open and In progress roles, grouped by Project. |
| **Average time-to-fill** | Mean of (`Date filled` − `Date opened`) in days, over Filled roles. |
| **Open roles by priority** | Count of Open and In progress roles, grouped by Priority. |
| **Aging of open roles** | `today − Date opened` in days for Open and In progress roles. Shown as a table and as buckets (for example 0-30, 31-60, 61-90, 90+ days). |
| **Upcoming start dates** | Roles with `Start date` in the future, sorted ascending. Window is configurable (default 30 days). |
| **Budget committed vs. remaining** | Committed = sum of `Budget / cost` for **Filled** roles, per project and overall. Remaining = project total budget − committed. |

## 6. Non-functional requirements
### 6.1 Technology stack
- **Backend:** Python with FastAPI.
- **Data processing:** pandas, with openpyxl for `.xlsx`.
- **Frontend:** Server-served HTML page with Chart.js charts.
- **Exports:** openpyxl (Excel) and a PDF library such as reportlab.

### 6.2 Security and access control
- **Hosting:** Internal server/VM.
- **Authentication:** Username/password login with hashed passwords and session cookies. Credentials and secrets live in a git-ignored `.env` file.
- **Authorization:** Two roles. **admin** (the PMO lead) sees everything, including budget. **viewer** sees everything except budget data.
- **Transport:** Served over HTTPS on the internal network.
- **PII:** Assignee and hire names are treated as sensitive. They are not logged, and are optionally redacted in exports (FR-8).

### 6.3 Performance and scale
- Data volume is small (tens to low hundreds of rows). Page loads serve the in-memory data from the last daily refresh, so they are fast and do not read the file.

### 6.4 Reliability
- If the file is missing, locked or malformed, show a clear error and keep the last successfully loaded data when possible.

## 7. Data refresh
### 7.1 Frequency
- **Daily.** The spreadsheet is re-read and validated automatically once every 24 hours.
- **Default time:** 06:00 server local time (configurable), so the data is current at the start of the working day.

### 7.2 Behaviour
- A scheduler inside the app (for example APScheduler) triggers the refresh job daily. An OS-level scheduled task (Windows Task Scheduler or cron) calling `POST /api/refresh` is an acceptable alternative.
- Each refresh loads, validates and caches the data (in memory, with a copy on disk so it survives restarts).
- The dashboard and exports always use the cached data. The UI shows a **"Data last refreshed"** timestamp.
- Time-relative metrics (role aging, upcoming start dates) are calculated from today's date at view time, so they stay accurate between refreshes.
- The admin-only manual refresh button (FR-2) triggers the same job on demand, for when the spreadsheet is updated mid-day.
- On startup, the app loads the data immediately if no cached copy exists, or if the cached copy is more than 24 hours old.

### 7.3 Failure handling
- If a scheduled refresh fails (file missing, locked or malformed), keep serving the last good data, log the error, and show a visible warning with the time of the last successful refresh.
- The next scheduled run retries automatically.

### 7.4 Configuration
| Setting | Purpose |
|---|---|
| `REFRESH_TIME` | Time of day for the daily refresh (default `06:00`) |
| `REFRESH_TIMEZONE` | Time zone for the schedule (default: server local time) |

## 8. Architecture
```
Daily scheduler (or manual refresh)
        |
        v
Spreadsheet (xlsx/csv) -> loader/validator (pandas) -> cached data -> metrics module -> FastAPI JSON API
                                                                                    |-> HTML + Chart.js dashboard
                                                                                    |-> Excel/PDF export
Auth layer (login, session, roles) wraps all routes
```

### 8.1 Suggested project layout
```
role-tracker/
  app/
    main.py        # FastAPI app and routes
    auth.py        # login, sessions, roles
    loader.py      # read and validate spreadsheet
    scheduler.py   # daily refresh job and cache
    metrics.py     # metric calculations
    export.py      # Excel/PDF generation
    templates/ static/
  tests/
  .env.example
  .gitignore
  requirements.txt
```

### 8.2 Configuration
| Setting | Purpose |
|---|---|
| `DATA_FILE_PATH` | Path to the roles spreadsheet |
| `REFRESH_TIME`, `REFRESH_TIMEZONE` | Daily refresh schedule (section 7.4) |
| `BUDGETS_SOURCE` | Project budgets (config file or sheet name) |
| `UPCOMING_START_DAYS` | Window for upcoming start dates (default 30) |
| `REDACT_EXPORTS` | Redact budget and names in exports |
| `SECRET_KEY`, user credentials | Auth (stored in `.env`) |

### 8.3 Proposed endpoints
| Method / path | Description |
|---|---|
| `GET /` | Dashboard page |
| `GET /api/metrics` | All metrics as JSON (budget omitted for non-admins) |
| `POST /api/refresh` | Re-read the spreadsheet on demand (admin only); also usable by an external scheduler |
| `GET /export/excel`, `GET /export/pdf` | Report downloads |
| `POST /login`, `POST /logout` | Authentication |

## 9. Testing and acceptance
### 8.1 Testing
- Unit tests for the loader (validation rules) and for each metric, using a small fixture spreadsheet that covers edge cases: Cancelled roles, missing dates, zero filled roles, and a project with no budget.
- Authorization tests: a viewer cannot access budget data through the UI, the API or exports.

### 8.2 Acceptance criteria
1. The scheduled daily refresh runs at the configured time and updates all metrics and the "Data last refreshed" timestamp. Clicking the manual Refresh button does the same on demand.
2. All seven metrics match hand-calculated values on the fixture data.
3. Unauthenticated requests are rejected, and viewers never receive budget fields.
4. Excel and PDF exports reflect the current view, and redaction works when enabled.
5. Bad rows produce visible warnings without crashing the app.

## 10. Assumptions and open items
| # | Item | Status |
|---|---|---|
| 1 | Priority values (High/Medium/Low?) | To confirm |
| 2 | Whether "In progress" roles count as open in "Open roles by project" and priority | Assumed yes |
| 3 | Source of project total budgets (config vs. second sheet) | To confirm |
| 4 | Authentication details: single shared login vs. per-user accounts | Assumed per-user accounts with the admin/viewer roles |
| 5 | Internal server/VM, HTTPS certificate and IT approvals | To confirm with IT |
| 6 | Currency and number format for budget | To confirm |
| 7 | Daily refresh time of 06:00 and time zone | Assumed, to confirm |
| 8 | Manual refresh button kept (admin only) alongside the daily schedule | Assumed |

## 11. Milestones
1. Scaffold project, config, sample spreadsheet fixture.
2. Loader and validation, plus metrics module with tests.
3. FastAPI API and dashboard UI with charts.
4. Authentication and role-based budget visibility.
5. Excel/PDF export and redaction.
6. Deployment to the internal server and user acceptance testing.

## 12. Future enhancements
- Keep each daily load as a snapshot to enable trend charts.
- Scheduled email summaries.
- Jira or ATS integration.
- Company SSO.
