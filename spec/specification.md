# Feature Specification: Jira Sprint Progress Dashboard

**Feature Branch**: `TBD`  
**Created**: 2026-12-17  
**Status**: Draft  
**Input**: User description and `REQUIREMENTS.md` — personal dashboard for progress in the active Jira sprint.

## Summary

Provide a local, browser-based dashboard for one user to inspect progress on one Jira board's active sprint. The dashboard reports issue completion, story-point progress, and a burndown chart. It fetches current data from Jira when the page loads and offers an explicit manual refresh.

This specification captures product behavior. Implementation technology is governed by `spec/constitution.md` and is not specified here.

## Scope

### In scope

- One Jira Cloud site and one configured board.
- The active sprint only.
- Current issue completion, story-point totals, and a burndown chart.
- Data retrieval on page load and by explicit manual refresh.
- Local use by one person in a browser.

### Out of scope

- Multiple boards or teams.
- Past, selectable, or historical sprints.
- Per-assignee workload, blockers or flagged issues, scope-change tracking, or velocity history.
- Automatic polling, wall-display mode, multi-user access, or hosted deployment.
- Jira write operations.
- Confluence features. No Confluence user journey or behavior is described in the current requirements; add it only after its scope is specified.

## User Scenarios & Testing

### User Story 1 - View active sprint progress (Priority: P1)

As the dashboard's single user, I want to see the active sprint's overall issue completion so I can quickly understand how much work is done.

**Why this priority**: This is the core value of the dashboard and provides a useful first increment independently of the other metrics.

**Independent Test**: Provide a fixture sprint containing different issue types and statuses, load the dashboard, and compare the displayed total, completed count, and percentage with hand-calculated values.

**Acceptance Scenarios**:

1. **Given** a configured board with an active sprint, **When** the user opens the dashboard and Jira data loads successfully, **Then** the dashboard shows overall completion as a percentage and the completed and total issue counts.
2. **Given** sprint issues whose status names vary but whose Jira status category is `Done`, **When** completion is calculated, **Then** every issue in the `Done` category is counted as completed.
3. **Given** a sprint containing Epics, standard issues, and sub-tasks, **When** the total and completed counts are calculated, **Then** Epics are excluded and sub-tasks are included.
4. **Given** the active sprint contains no countable issues, **When** the dashboard renders completion, **Then** it does not divide by zero or display an invalid numeric value. The exact empty-state text is an open question.

### User Story 2 - Compare committed and completed story points (Priority: P1)

As the dashboard's single user, I want to compare committed story points with completed story points so I can assess sprint progress by estimate as well as by issue count.

**Why this priority**: Issue counts alone do not show the relative size of completed work.

**Independent Test**: Provide a fixture with known point estimates, statuses, and issue types; verify the displayed point totals and the field-selection behavior.

**Acceptance Scenarios**:

1. **Given** Jira exposes a story-points field and the configured field override is absent, **When** sprint data is loaded, **Then** the dashboard uses the field identified through Jira's fields API.
2. **Given** a story-points field override is configured, **When** sprint data is loaded, **Then** the override is used instead of the automatically detected field.
3. **Given** eligible sprint issues have point values and statuses, **When** the dashboard displays point progress, **Then** completed points are calculated from eligible issues in the `Done` status category and the dashboard shows the committed and completed totals.
4. **Given** some issues have no point value, **When** point totals are calculated, **Then** missing values do not produce invalid totals. Whether missing estimates should also produce a warning is an open question.

**Needs clarification**: The source requirement does not define whether “committed” means the sprint's original commitment at its start or the total points currently in the sprint after scope changes. The specification does not assume either definition.

### User Story 3 - Inspect the sprint burndown (Priority: P1)

As the dashboard's single user, I want a burndown chart for the active sprint so I can see how remaining work changes over the sprint.

**Why this priority**: Burndown is one of the three named dashboard outcomes in the source requirements.

**Independent Test**: Provide a sprint with known time-series work values and verify that the chart represents those values and identifies the active sprint.

**Acceptance Scenarios**:

1. **Given** Jira provides sufficient data for a burndown, **When** the active sprint loads, **Then** the dashboard displays a burndown chart for that sprint.
2. **Given** Jira does not provide sufficient history to calculate or display a burndown, **When** the dashboard loads, **Then** it reports that the chart is unavailable rather than showing fabricated data.

**Needs clarification**: The burndown's unit (issues, story points, or both), time interval, treatment of non-working days, time zone, ideal line, and handling of scope changes are not defined in the source requirements.

### User Story 4 - Refresh current sprint data (Priority: P2)

As the dashboard's single user, I want to refresh the dashboard explicitly so I can retrieve changes made in Jira after the page was opened.

**Why this priority**: Manual refresh keeps the view useful during a sprint while avoiding unnecessary API calls.

**Independent Test**: Change the fixture response between requests, load the page, then activate manual refresh and verify that the displayed values update only after the new response succeeds.

**Acceptance Scenarios**:

1. **Given** the dashboard is opened, **When** the initial page load completes, **Then** it retrieves the active sprint's current data.
2. **Given** the dashboard is open, **When** the user activates the manual refresh control, **Then** the dashboard requests current data and updates its displayed values after a successful response.
3. **Given** the dashboard has loaded once, **When** the user takes no refresh action, **Then** the application does not periodically poll Jira.
4. **Given** a Jira request fails, **When** the refresh completes unsuccessfully, **Then** the dashboard reports the failure clearly and does not present the failed request as a successful refresh.

## Edge Cases

- The configured Jira site or board cannot be reached, does not exist, or is not accessible to the configured account.
- The configured board has no active sprint.
- The active sprint contains no countable issues, or only Epics.
- A Jira issue has no status category, no story-point value, or a status name that differs from other `Done` statuses.
- The fields API returns no story-points field or multiple plausible fields.
- The configured story-points field override is invalid or inaccessible.
- Jira returns incomplete, malformed, or paginated results.
- Jira rejects a request, times out, or applies a rate limit.
- Burndown history is unavailable or cannot be derived for the sprint.
- The browser is opened before valid Jira credentials or configuration have been supplied.

The user-facing behavior for several of these cases is listed under Open Questions. In all cases, errors must not expose credentials or be represented as successful data.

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
- **FR-010**: Overall completion percentage MUST be calculated as `completed eligible issues / total eligible issues * 100`. The zero-issue display state remains to be clarified.
- **FR-011**: The system MUST display committed and completed story-point totals for the active sprint.
- **FR-012**: The system MUST attempt to identify the story-points field through Jira's fields API when no field override is configured.
- **FR-013**: The system MUST allow a configured story-points field ID to override automatic field identification.
- **FR-014**: The system MUST display a burndown chart for the active sprint when sufficient data is available.
- **FR-015**: The system MUST report data retrieval or field-resolution failures clearly and MUST NOT silently substitute fabricated or success-shaped data.
- **FR-016**: Jira site URL, account email, API token, board ID or name, and optional story-points field override MUST be configurable outside browser-delivered code. Credentials MUST remain backend-only and MUST NOT be committed to source control.
- **FR-017**: The system MUST support the configured board by ID or name.
- **FR-018**: Mock-data mode is a proposed capability only. It MUST NOT be treated as an accepted release requirement until confirmed by the project owner.

### Non-Functional Requirements

- **NFR-001**: The dashboard MUST avoid unnecessary Jira API requests; data retrieval occurs on page load or explicit manual refresh, with no background polling.
- **NFR-002**: The dashboard MUST clearly distinguish unavailable, loading, and successfully retrieved data.
- **NFR-003**: Secrets MUST NOT appear in browser responses, client-side assets, logs, or error messages.
- **NFR-004**: The dashboard MUST remain usable when optional story-point values or burndown data are unavailable, while communicating which information could not be calculated.

## Key Entities

- **Jira Site Configuration**: The configured Jira Cloud site and backend-only credentials required to access it.
- **Board**: The single configured Jira board, identified by its configured ID or name.
- **Active Sprint**: The current sprint associated with the configured board; historical or selectable sprints are out of scope.
- **Sprint Issue**: An issue associated with the active sprint, including its type, status category, and optional story-point value. Epics are excluded from issue-count calculations; sub-tasks are included.
- **Story-Point Field**: The Jira field identified automatically or selected by the configured field ID override.
- **Burndown Data Point**: A time-associated value used to represent remaining work in the active sprint. Its exact meaning and sampling rules need clarification.

## Success Criteria

### Measurable Outcomes

- **SC-001**: On a controlled fixture, the dashboard's total and completed issue counts exactly match the hand-calculated counts after excluding Epics and including sub-tasks.
- **SC-002**: On the same fixture, the displayed completion percentage equals `Done-category eligible issues / total eligible issues * 100`, subject to the agreed zero-issue behavior.
- **SC-003**: Story-point totals match the values produced by the agreed definition of committed and completed points, using either the detected field or the configured override.
- **SC-004**: A successful page load and a successful manual refresh each display the latest response returned for the active sprint.
- **SC-005**: No Jira request is made solely because time has passed while the page remains open.
- **SC-006**: Automated checks confirm that credentials are not present in browser-delivered assets, API responses, logs, or committed files.
- **SC-007**: When burndown source data is unavailable, the dashboard identifies the chart as unavailable and displays no fabricated points.

## Assumptions

- The intended user and audience are the single project owner; no login system or multi-user authorization is required for the local v1.
- The user has access to a Jira Cloud site, a configured board, and the board's active sprint.
- Jira credentials are supplied locally through configuration and are not shared in the browser or in source control.
- Jira remains the source of truth; this dashboard is read-only.
- This feature specification covers Jira only. Confluence automation is not included because no Confluence behavior is specified in the source requirements.
- No historical snapshots, persistent caching, or database retention behavior is defined by the source requirements.

## Open Questions

1. **Mock-data mode**: Should mock-data mode be included in v1? The source marks it recommended but pending confirmation.
2. **Committed points**: Does committed mean the sprint-start estimate or the current total after scope changes?
3. **Burndown definition**: Should the chart use issue count, story points, or both? What are its interval, time zone, working-day rules, ideal-line behavior, and scope-change semantics?
4. **Zero eligible issues**: What text or visual state should replace the percentage when the sprint has no eligible issues?
5. **Missing estimates**: Should missing story-point values be omitted silently from totals or reported as a warning?
6. **Field detection ambiguity**: What should happen if automatic story-points field detection finds no match or more than one plausible field?
7. **No active sprint and API errors**: What exact recovery guidance should the dashboard show if the board has no active sprint or Jira is unavailable?
8. **Persistence**: The constitution specifies PostgreSQL 15, but the source requirements do not specify which dashboard data, if any, must persist. Define the data and retention needs before planning database behavior.
9. **Confluence scope**: Is Confluence automation intended for a later feature? If so, define its users, workflows, data, and acceptance criteria separately.
10. **Document alignment**: `REQUIREMENTS.md` describes Python/FastAPI, while `spec/constitution.md` sets React 18/Vite, Node.js/Express, and PostgreSQL 15 via Docker. The requirements document must be reconciled with the selected baseline before technical planning or implementation.
