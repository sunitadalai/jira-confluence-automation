# Jira Sprint Progress Dashboard

A local, read-only dashboard for one Jira board's active sprint. It shows issue completion, current-scope story-point totals, and an actual daily story-point burndown when Jira provides complete membership and changelog history.

## Requirements

- Node.js `26.15.0` and npm `11.21.3` (see `.nvmrc` and `package.json`).
- Docker Desktop or another Docker-compatible runtime for PostgreSQL 15 when persistence or live Jira mode is used.

## Run with sample data

The default `DATA_MODE` is `mock`. No Jira credentials or database are needed for the sample dashboard.

```powershell
npm install
npm run dev
```

Open `http://127.0.0.1:5173/`. The page displays a sample-data notice and makes no Jira requests.

The dashboard's message form displays a local confirmation only. Submissions are not sent or saved.

## Configure PostgreSQL

Copy the safe example and start the local database:

```powershell
Copy-Item .env.example .env
npm run db:up
docker compose ps
npm run db:migrate
```

Wait for the `postgres` service to report `healthy` before running the migration. The database is bound to loopback and stores a single latest-good normalized snapshot; successful refreshes replace it.

## Connect to Jira

Edit the local, git-ignored `.env` file and set:

- `DATA_MODE=jira`
- `JIRA_BASE_URL` to the Jira Cloud site origin
- `JIRA_EMAIL` and `JIRA_API_TOKEN` for read-only Basic authentication
- `JIRA_BOARD_ID` or `JIRA_BOARD_NAME` (if both are set, they must refer to the same board)
- Optional `JIRA_STORY_POINTS_FIELD_ID` if automatic field detection is ambiguous or not applicable
- `DATABASE_URL` for the PostgreSQL 15 database

Do not paste credentials into chat, commit `.env`, or share local Jira responses. The service listens on `127.0.0.1` only. Jira access is read-only. Requests are made on page load or manual refresh; there is no polling.

Automatic story-point field detection accepts one exact case-insensitive match for `Story Points` or `Story point estimate`. The burndown uses Jira changelogs only when all required history and sprint membership can be established; otherwise the dashboard explains that the chart is unavailable.

## Checks

```powershell
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

PostgreSQL repository integration coverage uses a temporary table and does not alter the application's snapshot:

```powershell
$env:TEST_DATABASE_URL = 'postgresql://dashboard:dashboard_dev_only@127.0.0.1:5432/dashboard'
npm run test:integration
Remove-Item Env:TEST_DATABASE_URL
```

Live Jira smoke testing requires valid credentials configured locally in `.env`; ordinary tests use fixtures and do not require Jira access.

## Stop local services

Stop the development servers with `Ctrl+C`, then stop PostgreSQL when it is no longer needed:

```powershell
npm run db:down
```
