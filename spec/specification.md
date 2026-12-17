# Feature Specification: Jira Sprint Progress Dashboard

**Feature Branch**: `TBD`  
**Created**: 2026-12-17  
**Status**: Ready for implementation
**Input**: User description and `REQUIREMENTS.md` — personal dashboard for progress in the active Jira sprint.

## Summary

Provide a local, browser-based dashboard for one user to inspect progress on one Jira board's active sprint. The dashboard reports issue completion, story-point progress, and a burndown chart. It fetches current data from Jira when the page loads and offers an explicit manual refresh.

This specification captures product behavior. The technology baseline follows `spec/constitution.md`: React 18 with Vite, Node.js with Express, and PostgreSQL 15 via Docker. Feature behavior remains technology-agnostic.

## Scope

### In scope

- One Jira Cloud site and one configured board.
- The active sprint only.
- Current issue completion, story-point totals, and a burndown chart.
- Data retrieval on page load and by explicit manual refresh.
- Local use by one person in a browser.
- An explicit mock-data mode for trying the dashboard without Jira credentials.
- A single latest-successful active-sprint snapshot in PostgreSQL for stale-data fallback.

### Out of scope

- Multiple boards or teams.
- Past, selectable, or historical sprints.
- Per-assignee workload, blockers or flagged issues, scope-change tracking, or velocity history.
- Automatic polling, wall-display mode, multi-user access, or hosted deployment.
- Jira write operations.
- Confluence features. No Confluence user journey or behavior is described in the current requirements; add it only after its scope is specified.
- Historical sprint snapshots or a history of prior active-sprint snapshots.
- Login, remote/network access, or multi-user authorization.

## User Scenarios & Testing

### User Story 1 - View active sprint progress (Priority: P1)

As the dashboard's single user, I want to see the active sprint's overall issue completion so I can quickly understand how much work is done.

**Why this priority**: This is the core value of the dashboard and provides a useful first increment independently of the other metrics.

**Independent Test**: Provide a fixture sprint containing different issue types and statuses, load the dashboard, and compare the displayed total, completed count, and percentage with hand-calculated values.

**Acceptance Scenarios**:

1. **Given** a configured board with an active sprint, **When** the user opens the dashboard and Jira data loads successfully, **Then** the dashboard shows overall completion as a percentage and the completed and total issue counts.
2. **Given** sprint issues whose status names vary but whose Jira status category is `Done`, **When** completion is calculated, **Then** every issue in the `Done` category is counted as completed.
3. **Given** a sprint containing Epics, standard issues, and sub-tasks, **When** the total and completed counts are calculated, **Then** Epics are excluded and sub-tasks are included.
4. **Given** the active sprint contains no countable issues, **When** the dashboard renders completion, **Then** it displays `N/A` and does not divide by zero.

### User Story 2 - Compare committed and completed story points (Priority: P1)

As the dashboard's single user, I want to compare committed story points with completed story points so I can assess sprint progress by estimate as well as by issue count.

**Why this priority**: Issue counts alone do not show the relative size of completed work.

**Independent Test**: Provide a fixture with known point estimates, statuses, and issue types; verify the displayed point totals and the field-selection behavior.

**Acceptance Scenarios**:

1. **Given** Jira exposes a story-points field and the configured field override is absent, **When** sprint data is loaded, **Then** the dashboard uses the field identified through Jira's fields API.
2. **Given** a story-points field override is configured, **When** sprint data is loaded, **Then** the override is used instead of the automatically detected field.
3. **Given** eligible sprint issues have point values and statuses, **When** the dashboard displays point progress, **Then** completed points are calculated from eligible issues in the `Done` status category and the dashboard shows the committed and completed totals.
4. **Given** some issues have no point value, **When** point totals are calculated, **Then** missing values are excluded from sums and their count is shown as unestimated issues.

**Approved rule**: “Committed” means the sum of estimates currently assigned to eligible issues in the active sprint. Completed points are the sum for eligible issues in the `Done` status category. Use the same issue eligibility as issue counts: exclude Epics and include sub-tasks. Each eligible issue contributes its own estimate once. Missing estimates are excluded from sums and reported as an unestimated-issue count.

### User Story 3 - Inspect the sprint burndown (Priority: P1)

As the dashboard's single user, I want a burndown chart for the active sprint so I can see how remaining work changes over the sprint.

**Why this priority**: Burndown is one of the three named dashboard outcomes in the source requirements.

**Independent Test**: Provide a sprint with known time-series work values and verify that the chart represents those values and identifies the active sprint.

**Acceptance Scenarios**:

1. **Given** Jira provides sufficient data for a burndown, **When** the active sprint loads, **Then** the dashboard displays a burndown chart for that sprint.
2. **Given** Jira does not provide sufficient history to calculate or display a burndown, **When** the dashboard loads, **Then** it reports that the chart is unavailable rather than showing fabricated data.

**Approved rule**: The chart is a daily story-point burndown, bucketed by local server calendar day. It shows actual remaining points only; no ideal line is included. The system uses Jira changelog history to reconstruct remaining points for the sprint. If the history is unavailable, incomplete, or cannot establish the sprint membership needed for an accurate series, the chart is shown as unavailable rather than approximated. No separate scope-change trend is reported.

### User Story 4 - Refresh current sprint data (Priority: P2)

As the dashboard's single user, I want to refresh the dashboard explicitly so I can retrieve changes made in Jira after the page was opened.

**Why this priority**: Manual refresh keeps the view useful during a sprint while avoiding unnecessary API calls.

**Independent Test**: Change the fixture response between requests, load the page, then activate manual refresh and verify that the displayed values update only after the new response succeeds.

**Acceptance Scenarios**:

1. **Given** the dashboard is opened, **When** the initial page load completes, **Then** it retrieves the active sprint's current data.
2. **Given** the dashboard is open, **When** the user activates the manual refresh control, **Then** the dashboard requests current data and updates its displayed values after a successful response.
3. **Given** the dashboard has loaded once, **When** the user takes no refresh action, **Then** the application does not periodically poll Jira.
4. **Given** a Jira request fails, **When** the refresh completes unsuccessfully, **Then** the dashboard reports the failure clearly and does not present the failed request as a successful refresh.
5. **Given** a last-good snapshot exists, **When** Jira refresh fails, **Then** the dashboard retains that snapshot, labels it stale, and shows its last-success time.

## Edge Cases

- The configured Jira site or board cannot be reached, does not exist, or is not accessible to the configured account.
- The configured board has no active sprint.
- The active sprint contains no countable issues, or only Epics.
- A Jira issue has no status category, no story-point value, or a status name that differs from other `Done` statuses.
- A story-point value is missing, non-numeric, or negative.
- The fields API returns no story-points field or multiple plausible fields.
- The configured story-points field override is invalid or inaccessible.
- Jira returns incomplete, malformed, or paginated results.
- Jira rejects a request, times out, or applies a rate limit.
- Burndown history is unavailable or cannot be derived for the sprint.
- The browser is opened before valid Jira credentials or configuration have been supplied.

Errors must not expose credentials or be represented as successful fresh data. If a last-good snapshot exists, it may be returned only with an explicit stale state and its last-success timestamp.

## Requirements

### Functional Requirements

- **FR-001**: The system MUST provide a dashboard intended for one user running it locally in a browser.
- **FR-002**: The system MUST use the configured Jira Cloud site and board to identify the active sprint.
- **FR-003**: The system MUST limit dashboard data to the configured board's active sprint.
- **FR-004**: The system MUST retrieve current sprint data when the dashboard page loads.
- **FR-005**: The system MUST provide a user-initiated control to request a manual refresh.
- **FR-006**: The system MUST NOT periodically poll Jira or automatically refresh data in the background.
- **FR-007**: The system MUST show the count of eligible sprint issues, the count of completed eligible issues, and overall completion percentage.
- **FR-008**: The system MUST define an issue as completed when its Jira status category is `Done`, regardless of the status's display name.
- **FR-009**: The system MUST exclude Epic issues and include sub-tasks when calculating issue totals and completion.
- **FR-010**: Overall completion percentage MUST be calculated as `completed eligible issues / total eligible issues * 100`; zero eligible issues MUST display `N/A`.
- **FR-011**: The system MUST display committed and completed story-point totals for the active sprint.
- **FR-011a**: “Committed” MUST mean the current total of estimates for eligible active-sprint issues; completed points MUST include only eligible issues in the `Done` status category.
- **FR-011b**: Story-point totals MUST use the same issue eligibility rules as issue counts: exclude Epics and include sub-tasks. Missing estimates MUST be excluded from sums and shown as an unestimated-issue count.
- **FR-012**: The system MUST attempt to identify the story-points field through Jira's fields API when no field override is configured.
- **FR-013**: The system MUST allow a configured story-points field ID to override automatic field identification.
- **FR-014**: The system MUST display a daily, local-server-timezone story-point burndown of actual remaining points when complete Jira history is available; it MUST show an explicit unavailable state if history or sprint membership is incomplete. The chart MUST NOT include an ideal line.
- **FR-015**: The system MUST report data retrieval or field-resolution failures clearly and MUST NOT silently substitute fabricated or success-shaped data.
- **FR-016**: `DATA_MODE`, `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_API_TOKEN`, `JIRA_BOARD_ID` or `JIRA_BOARD_NAME`, optional `JIRA_STORY_POINTS_FIELD_ID`, and `DATABASE_URL` MUST be configured in the git-ignored `.env` file as required by the selected mode. Jira credentials MUST be used only by the backend with Basic authentication and MUST NOT be committed or delivered to the browser.
- **FR-017**: The system MUST support board configuration by ID or name. If both are set, they MUST resolve to the same board or configuration validation MUST fail.
- **FR-018**: The system MUST provide an explicit `DATA_MODE=mock|jira` option, defaulting to `mock` in the example configuration. Mock mode MUST display a sample-data notice and MUST NOT call Jira or write a mock snapshot to PostgreSQL.
- **FR-019**: In Jira mode, the system MUST persist only the most recent successfully retrieved, normalized active-sprint snapshot. A successful refresh MUST atomically replace the previous snapshot, including when the active sprint changes. The system MUST NOT retain historical snapshots or credentials.
- **FR-020**: The API and frontend development server MUST bind to loopback addresses only. The API MUST reject untrusted browser origins; no application login is required for this local-only v1.
- **FR-021**: The system MUST retrieve all pages of sprint issues and changelogs used in metrics. If completeness cannot be established, it MUST report an error or mark the burndown unavailable rather than calculate from partial data.
- **FR-022**: On page load and manual refresh, the system MUST fetch fresh Jira data in Jira mode. If refresh fails and a last-good snapshot exists, the dashboard MUST keep it visible with an explicit stale label and last-success time; otherwise it MUST show an error state.
- **FR-023**: Automatic retries MUST be limited to at most two retries for safe read operations; rate-limit responses MUST respect `Retry-After`, and authentication/permission errors MUST NOT be retried.
- **FR-024**: Automatic field detection MUST accept a unique case-insensitive exact match for `Story Points` or `Story point estimate`. An explicit field ID override takes precedence; missing or ambiguous detection MUST fail clearly and request an override.
- **FR-025**: An issue with no status category MUST remain in the eligible issue denominator, MUST NOT count as complete, and MUST be included in a data-quality warning.
- **FR-026**: Missing, non-numeric, or negative point estimates MUST be excluded from point sums and counted as unestimated; zero is a valid estimate.
- **FR-027**: An inaccessible board, invalid board configuration, or board with no active sprint MUST show an explicit actionable empty/error state and MUST NOT display metrics from a different sprint as current.

### Non-Functional Requirements

- **NFR-001**: The dashboard MUST avoid unnecessary Jira API requests; data retrieval occurs on page load or explicit manual refresh, with no background polling.
- **NFR-002**: The dashboard MUST clearly distinguish unavailable, loading, and successfully retrieved data.
- **NFR-003**: Secrets MUST NOT appear in browser responses, client-side assets, logs, or error messages.
- **NFR-004**: The dashboard MUST remain usable when optional story-point values or burndown data are unavailable, while communicating which information could not be calculated.
- **NFR-005**: The application MUST store only issue ID/key, issue type, status category, story-point value, and the minimum sprint/refresh metadata needed for the dashboard. It MUST NOT persist summaries, assignees, credentials, or unrelated Jira fields.
- **NFR-006**: Percentages MUST be displayed to one decimal place; story-point totals MUST display up to two decimal places without unnecessary trailing zeroes.
- **NFR-007**: The UI MUST be keyboard operable and provide semantic labels, loading/error announcements, and a text alternative for the burndown.
- **NFR-008**: No numeric performance SLO is required for this local, single-user prototype.

## Key Entities

- **Jira Site Configuration**: The configured Jira Cloud site and backend-only credentials required to access it.
- **Board**: The single configured Jira board, identified by its configured ID or name.
- **Active Sprint**: The current sprint associated with the configured board; historical or selectable sprints are out of scope.
- **Sprint Issue**: An issue associated with the active sprint, including its type, status category, and optional story-point value. Epics are excluded from issue-count calculations; sub-tasks are included.
- **Story-Point Field**: The Jira field identified automatically or selected by the configured field ID override.
- **Burndown Data Point**: Remaining eligible story points at the end of a local server calendar day, reconstructed from complete Jira sprint membership and issue history.
- **Dashboard Snapshot**: The one latest successfully retrieved normalized dataset for the configured board and active sprint, stored for stale-data fallback and replaced after a successful refresh.

## Success Criteria

### Measurable Outcomes

- **SC-001**: On a controlled fixture, the dashboard's total and completed issue counts exactly match the hand-calculated counts after excluding Epics and including sub-tasks.
- **SC-002**: On the same fixture, the displayed completion percentage equals `Done-category eligible issues / total eligible issues * 100`; zero eligible issues display `N/A`.
- **SC-003**: Story-point totals match the values produced by the agreed definition of committed and completed points, using either the detected field or the configured override.
- **SC-004**: A successful page load and a successful manual refresh each display the latest response returned for the active sprint.
- **SC-005**: No Jira request is made solely because time has passed while the page remains open.
- **SC-006**: Automated checks confirm that credentials are not present in browser-delivered assets, API responses, logs, or committed files.
- **SC-007**: When burndown source data is unavailable, the dashboard identifies the chart as unavailable and displays no fabricated points.
- **SC-008**: When a Jira refresh fails, the last successfully stored snapshot remains visible only with a stale indication and its last-success timestamp; without a stored snapshot the API reports an unavailable result.
- **SC-009**: Mock mode displays a clear sample-data notice and produces no outbound Jira requests or database connections/writes.
- **SC-010**: The API and frontend listen only on loopback interfaces, and untrusted browser origins cannot initiate dashboard refreshes.

## Assumptions

- The intended user and audience are the single project owner; no login system or multi-user authorization is required for the local v1.
- The user has access to a Jira Cloud site, a configured board, and the board's active sprint.
- Jira credentials are supplied locally through the ignored `.env` file and are not shared in the browser or in source control.
- Jira remains the source of truth; this dashboard is read-only.
- This feature specification covers Jira only. Confluence automation is not included because no Confluence behavior is specified in the source requirements.
- PostgreSQL retains only one latest-good normalized snapshot; a successful refresh replaces it, and failed/partial refreshes do not change it.

## Approved Decisions and Remaining Dependencies

- The v1 feature is Jira-only and read-only; Confluence automation is deferred to a separate specification.
- PostgreSQL stores one latest-good normalized active-sprint snapshot only; no historical snapshot retention.
- The service binds to loopback and has no app login. Jira email/API-token Basic authentication is configured in the ignored `.env`.
- Committed points mean current-scope estimates; exclude Epics and include sub-tasks. Missing estimates are excluded from totals and counted.
- The burndown is daily actual remaining story points, bucketed by local server day, without an ideal line; it is unavailable when Jira history cannot prove a complete series.
- Mock mode is included and is the default in the sample configuration. It is visibly labeled and never calls Jira or persists mock data.
- Board ID and board name may both be configured only if they resolve to the same board; conflicting configuration fails validation.
- Remaining external dependency: the project owner must provide valid Jira settings locally in `.env` before a live Jira smoke test can run. Credentials must not be shared in chat or committed.

## Historical Clarification Questions (resolved by the decisions above)

1. **Mock-data mode**: Should mock-data mode be included in v1? The source marks it recommended but pending confirmation.
2. **Committed points**: Does committed mean the sprint-start estimate or the current total after scope changes?
3. **Burndown definition**: Should the chart use issue count, story points, or both? What are its interval, time zone, working-day rules, ideal-line behavior, and scope-change semantics?
4. **Zero eligible issues**: What text or visual state should replace the percentage when the sprint has no eligible issues?
5. **Missing estimates**: Should missing story-point values be omitted silently from totals or reported as a warning?
6. **Field detection ambiguity**: What should happen if automatic story-points field detection finds no match or more than one plausible field?
7. **No active sprint and API errors**: What exact recovery guidance should the dashboard show if the board has no active sprint or Jira is unavailable?
8. **Persistence**: The constitution specifies PostgreSQL 15, but the source requirements do not specify which dashboard data, if any, must persist. Define the data and retention needs before planning database behavior.
9. **Confluence scope**: Is Confluence automation intended for a later feature? If so, define its users, workflows, data, and acceptance criteria separately.
