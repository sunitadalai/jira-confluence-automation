# Specification Review: Gaps, Contradictions, and Clarifications

**Reviewed:** 2026-12-17  
**Documents:** [`constitution.md`](./constitution.md), [`specification.md`](./specification.md)  
**Outcome:** Historical review findings below were addressed through owner-approved decisions recorded in `spec/specification.md`. They are no longer implementation blockers; Jira credentials remain a local setup dependency for live testing.

## Owner-Approved Decision Update

The owner approved Jira-only/read-only scope, latest-good-snapshot persistence, loopback-only access without app login, current-scope point totals with Epic exclusion/sub-task inclusion, a daily local-time actual story-point burndown with no ideal line, explicit mock mode, TypeScript, Basic auth through ignored `.env`, the stated field-detection/error/retry defaults, and the specified stale-data behavior. The remaining items below document the original review and must not be interpreted as unresolved requirements.

## 1. Contradictions and scope conflicts

### C-1. The source requirements and constitution specify different technology stacks — Resolved by T001

`REQUIREMENTS.md` previously named Python/FastAPI, while Constitution §2 requires React 18/Vite, Node.js/Express, and PostgreSQL 15 via Docker. T001 aligns the requirements and specification with the owner-approved constitution baseline.

**Resolution:** The owner-approved React 18/Vite, Node.js/Express, and PostgreSQL 15 via Docker baseline is authoritative. `REQUIREMENTS.md`, the constitution, and `spec/specification.md` state the same baseline.

### C-2. PostgreSQL is mandatory, but the feature defines no persisted data — Blocking

Constitution §2 specifies PostgreSQL 15 and §5 requires versioned migrations. Specification Assumptions say no persistence or retention behavior is defined, and the dashboard fetches live data without defining what the database stores.

**Clarify:** What must PostgreSQL store (for example, configuration, cached Jira responses, or snapshots), for how long, and what must remain in memory only? If nothing needs persistence, should PostgreSQL remain a project baseline for this feature?

### C-3. Project-level Jira/Confluence scope differs from this Jira-only feature — Scope decision

The constitution covers a Jira/Confluence automation project and discusses write actions. The specification explicitly excludes Confluence and Jira write operations.

**Clarify:** Is this document intentionally limited to a read-only Jira dashboard feature, with Confluence and write workflows deferred to separate specifications?

### C-4. Local single-user access is not reconciled with backend authorization — Security decision

Specification FR-001 and Assumptions require a local, single-user dashboard without login. Constitution §3 says authorization must be enforced on the backend. The documents do not define whether “local” means loopback-only or whether another device on the network can reach the service.

**Clarify:** Must the service bind only to localhost, or is authentication required? Define the access boundary and whether browser-to-backend requests require authorization.

### C-5. A proposed mock-data feature is written as a MUST requirement — Internal inconsistency

Specification FR-018 says mock mode is only proposed and not accepted until confirmed, but placing it in Functional Requirements with MUST language makes it look like a requirement.

**Clarify:** Confirm whether mock-data mode is in v1. Until confirmed, move it to Open Questions and remove it from mandatory requirements.

## 2. Core behavior requiring decisions

### Q-1. Meaning of “committed” story points — Blocking

Specification Story 2 and FR-011 require committed points, but the document correctly notes that this could mean the sprint-start commitment or the current total after scope changes.

**Clarify:** Which value is intended? If it is the sprint-start value, identify how it is obtained and what happens if Jira has no usable historical record.

### Q-2. Scope rules for point totals

The Epic exclusion and sub-task inclusion rules are explicit for issue counts (FR-009), but not for story-point totals. It is also unclear how to treat estimates on parent issues and sub-tasks to avoid double-counting.

**Clarify:** Which issue types contribute points? Should the point calculation use the same Epic/sub-task eligibility rules as issue counts, or a separately defined rule?

### Q-3. Burndown definition and data source — Blocking

FR-014 requires a chart, while Story 3, Edge Cases, and Open Question 3 leave its meaning open. No source for historical values is defined. Excluding past sprints does not clarify whether intra-sprint history for the active sprint is available or retained.

**Clarify:** Specify:

- Whether the chart tracks issue count, story points, or both.
- The source and availability of historical data for the current sprint.
- Sampling interval, time zone, working-day treatment, and ideal-line behavior.
- How scope changes, reopened issues, missing history, and zero remaining work are represented.

### Q-4. Story-points field detection and failure behavior

FR-012 says to identify the field through Jira's fields API, but does not define how a field is recognized, how project/context-specific fields are handled, or what happens when zero or multiple candidates are found. FR-013 does not state whether an invalid override causes a hard error or fallback to detection.

**Clarify:** Define selection criteria, override precedence, and outcomes for missing, ambiguous, inaccessible, or invalid fields. The system should not silently choose an arbitrary field.

### Q-5. Definition of eligible sprint issues

FR-003 limits data to the active sprint and FR-009 defines Epic/sub-task inclusion, but the exact eligible set is not specified. Board ID or name can be configured, but behavior for duplicate board names or conflicting ID and name values is undefined.

**Clarify:** Define how the board is resolved, which board filter/sprint membership controls inclusion, and how issues added, removed, or moved during a sprint are treated.

### Q-6. All Jira result pages must be accounted for

The Edge Cases section acknowledges paginated or incomplete Jira responses, but no requirement directs the system to fetch every page or detect truncation. Counts and percentages can be wrong if only the first page is used.

**Clarify:** Require complete pagination for all data used in metrics, and define the visible error behavior if completeness cannot be established.

### Q-7. Status and missing-value rules

The Done-category rule is clear, but an issue with no status category has no defined treatment. Story 2 says missing point values must not produce invalid totals, but does not say whether they are omitted, counted as zero, or reported.

**Clarify:** Define whether every non-Done issue contributes to the denominator; how issues without a status category are handled; how missing or invalid estimates are treated; and whether a warning is shown.

### Q-8. Zero denominator and numeric formatting

FR-010 leaves the zero-issue display state unresolved. The document also does not define percentage rounding, point precision, or number formatting.

**Clarify:** Specify the zero-issue state and the precision/rounding rules for percentages and story-point values so acceptance tests can compare exact outputs.

### Q-9. No active sprint and board resolution

The lack of an active sprint and inaccessible boards are listed as edge cases, but only Open Question 7 broadly asks about recovery guidance.

**Clarify:** Define the distinct user-visible states for an unknown board, inaccessible board, no active sprint, invalid configuration, and an empty active sprint. State whether refresh is available in each state.

## 3. Operational, security, and UX gaps

### Q-10. Configuration contract is incomplete

The source `REQUIREMENTS.md` names Jira URL, email, API token, board ID/name, and optional field override in `.env`, and specifies Basic authentication. FR-016 instead says configuration is outside browser code without naming the mechanism or authentication scheme.

**Clarify:** Confirm the source-of-truth configuration mechanism and required variable names, whether board ID takes precedence over board name, and the expected Jira authentication method. Document which values are required at startup and how missing or malformed values are reported.

### Q-11. Refresh failure and stale-data behavior

Story 4 says failed refreshes must not appear successful, but it does not say whether the prior successful dashboard remains visible, is cleared, or is marked stale. There is no “last successfully refreshed” indicator or rule for partial failure across metrics.

**Clarify:** Define whether the last good data is retained, how it is labeled as stale, whether partial results are allowed, and how overlapping/repeated refresh requests are handled.

### Q-12. API error and retry policy

The specification lists timeout, rate limit, malformed responses, and authorization failures, but only requires a clear error. It does not define bounded retry behavior, user retry guidance, or whether the app should make another request automatically.

**Clarify:** Define which errors may be retried, retry limits/backoff, and the user-visible outcomes for authentication failure, permission denial, rate limiting, timeout, and invalid Jira responses. Ensure retry behavior remains consistent with the no-polling requirement.

### Q-13. Security validation is not fully testable

FR-016 and NFR-003 prohibit credential exposure, and SC-006 calls for automated checks, but there is no acceptance scenario for backend-only credentials or the local access boundary. The source requirement calls for a git-ignored `.env`, but the specification does not explicitly require that file to be ignored.

**Clarify:** Add verifiable checks that secrets are excluded from client bundles, API payloads, logs, and version control, and settle the local service access model from C-4.

### Q-14. Accessibility principle has no feature-level acceptance check

Constitution §7 requires semantic, keyboard-accessible controls and clear labels. The feature specification does not include acceptance scenarios or success criteria for keyboard operation, accessible chart descriptions, or loading/error announcements.

**Clarify:** Add minimum accessibility acceptance criteria for the dashboard and the burndown visualization, or explicitly identify which standard/checklist will govern review.

### Q-15. No performance or size targets

The specification provides no response-time target, expected issue count, or behavior when a sprint is unusually large. This makes “current data” and acceptable loading behavior difficult to assess.

**Clarify:** Decide whether v1 needs measurable limits for issue volume, initial-load time, and manual-refresh time. If not, record that no performance threshold is required.

### Q-16. Test and acceptance coverage is incomplete

Success Criteria cover fixture calculations and no polling, but the fixture contract is not defined. There are no explicit acceptance tests for pagination, a configured field override failure, board resolution, no active sprint, missing status category, stale data after refresh failure, or the security/access boundary.

**Clarify:** Add representative fixture cases and acceptance scenarios for the decided edge-case behavior. Keep the ordinary test suite independent of live Jira credentials, as required by Constitution §6.

## 4. Documentation and process notes

- The SpecKit metadata leaves **Feature Branch** as `TBD`. Set it when a feature branch is chosen, or state that no branch is used for this specification.
- Specification FR-016 and FR-017 both cover board configuration by ID/name; consolidate or clarify the distinct behavior each requirement adds.
- Specification FR-006 and NFR-001 both prohibit background polling; keep one normative rule or define a distinct purpose for each to avoid drift.
- T001 resolved the stack mismatch in C-1. Resolve the remaining blocking decisions, including C-2, before implementation.

## Recommended clarification order

1. Decide database persistence and local access/security boundaries (C-2, C-4).
2. Confirm feature scope: Jira-only/read-only versus broader Jira/Confluence automation (C-3).
3. Define the metric rules: committed points, point eligibility, and burndown semantics (Q-1 through Q-4).
4. Define complete data selection, pagination, status, and numeric edge cases (Q-5 through Q-9).
5. Finalize configuration, refresh failures, and security acceptance checks (Q-10 through Q-13).
6. Add measurable performance, accessibility, and test acceptance criteria as needed (Q-14 through Q-16).
