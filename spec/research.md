# Jira API Research: Sprint Issues and Burndown

**Reviewed:** 2026-12-17
**Purpose:** Record API feasibility and implementation constraints for the Jira Sprint Progress Dashboard.

## Sprint issue retrieval

Use the official enhanced endpoint:

```text
GET /rest/software/1.0/sprint/{sprintId}/issue
```

It uses `nextPageToken` pagination. Fetch every page before producing metrics. The legacy `GET /rest/agile/1.0/sprint/{sprintId}/issue` endpoint is deprecated and stops working on 2027-01-30; do not use it for this application.

Official reference: [Jira Software Cloud REST API — Sprint](https://developer.atlassian.com/cloud/jira/software/rest/api-group-sprint/)

## Changelog retrieval

Use the Jira Cloud platform bulk changelog endpoint:

```text
POST /rest/api/3/changelog/bulkfetch
```

The request accepts up to 1,000 issue IDs/keys and up to 10 field IDs. It is token-paginated with `nextPageToken`. Required issue visibility includes Browse Projects and any applicable issue-level security permission. Changelog entries contain issue IDs, timestamps, and changed-field values; the application must filter to the sprint, status, and story-point fields it needs and must never persist changelog payloads wholesale.

Official reference: [Jira Cloud Platform REST API v3 — Issues / Bulk fetch changelogs](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/)

## Burndown feasibility and safety rule

The current active-sprint issue list and visible changelogs provide a possible source for daily actual remaining points. They do not guarantee that the authenticated user can see every relevant issue or every historical membership change. Therefore:

- Fetch all issue and changelog pages and validate response shape and expected issue coverage.
- Reconstruct end-of-day remaining points from issue membership, status-category, and story-point changes only when the complete series can be established.
- If an issue is hidden, membership history is missing/ambiguous, a required changelog page is absent, or the sprint membership set cannot be proven complete, return an explicit unavailable result. Never infer missing history, extrapolate, or draw an ideal line.
- Use local server calendar-day boundaries for daily buckets.

This is deliberately conservative: the source endpoints can support the feature in principle, but the live Jira site's permissions and history must be validated before its burndown is considered available.

## Authentication and permissions

The application uses a Jira Cloud site URL, account email, and API token with Basic authentication from the backend only. Jira access must be read-only and limited to the configured site/board; `.env` values are local and must not be shared or committed. A live test requires the owner to configure their own credentials locally.
