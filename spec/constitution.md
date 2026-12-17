# Jira/Confluence Automation Project Constitution

**Version:** 1.0.0 (initial draft)  
**Last amended:** 2026-12-17

## Purpose

This constitution sets the principles for designing, building, and maintaining the Jira/Confluence automation project. Features must follow approved requirements and must not assume permission to read or change Atlassian data beyond the explicitly authorized scope.

## Principles

### 1. Requirements before implementation

- Define user-visible behavior, permissions, failure cases, and acceptance criteria before implementation.
- Keep implementation traceable to approved requirements. Record scope changes explicitly rather than silently expanding them.
- Resolve conflicting requirements and design documents before implementing affected work.

### 2. Technology baseline

- **Frontend:** React 18 with Vite.
- **Backend:** Node.js with Express.
- **Database:** PostgreSQL 15, run via Docker for development and testing.
- Do not change these baseline technologies or their major versions without an explicit decision and updates to the relevant project documentation.

### 3. Security and credential handling

- Keep Atlassian credentials and other secrets on the backend; never expose them in browser code, API responses, logs, or committed files.
- Load local secrets from an ignored `.env` file. Keep `.env.example` limited to variable names and safe placeholders.
- Request only the permissions required for the approved workflows, validate inputs at system boundaries, and enforce authorization on the backend.
- Do not log access tokens, passwords, or unnecessary personal or confidential data.

### 4. Safe Atlassian integrations

- Treat Jira and Confluence as authoritative sources for their respective records unless an approved requirement states otherwise.
- Use supported APIs; handle pagination and rate limits, set request timeouts, and report integration failures clearly.
- Retry only bounded, safe operations. Make write operations idempotent where practical, and do not conceal partial failures as success.
- Avoid unnecessary polling or repeated API calls; fetch data in response to defined user actions or documented schedules.

### 5. Data integrity and minimization

- Persist only data needed to meet approved requirements, and document its purpose and retention expectations.
- Manage PostgreSQL schema changes through versioned migrations. Use constraints and transactions where needed to preserve consistency.
- Keep test data isolated from real Atlassian data and credentials.

### 6. Testable, maintainable changes

- Keep frontend, API, integration, and persistence responsibilities clearly separated.
- Add or update focused tests for changed behavior, including authorization and failure cases where applicable.
- Use mocked Atlassian responses for deterministic tests; do not require live credentials for the ordinary test suite.
- Make errors observable and actionable without leaking secrets. Do not silently swallow failures or return success-shaped fallbacks.

### 7. Accessible and clear user experience

- Build interfaces with semantic, keyboard-accessible controls and clear labels.
- Provide understandable loading, empty, success, and error states for data retrieved from Jira or Confluence.
- Communicate the effect of actions that create, update, or delete Atlassian content before they are performed.

### 8. Reproducible development

- Keep setup, environment variables, database startup, migrations, and test commands documented.
- Do not bake secrets or local-only data into Docker images or source control.
- Verify changes with the narrowest relevant tests, then run broader checks when the change affects shared behavior.

## Governance

- These principles apply to feature specifications, plans, implementation, testing, and review.
- When existing project documents conflict with this constitution, reconcile the documents before implementing the affected work; do not silently choose one stack or behavior.
- Amendments must include a rationale and update the version and amendment date.
- The current project requirements document names Python/FastAPI, which conflicts with the technology baseline above. Align that document with the chosen React/Node.js/PostgreSQL stack before implementation begins.
