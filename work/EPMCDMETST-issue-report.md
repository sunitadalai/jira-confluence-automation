# Jira Report: EPMCDMETST (EPM-CDME-TEST)

Generated: 2026-12-09 | Source: https://jiraeu.epam.com

## Summary

| Scope | Total Issues | Total Open | Total Closed | Pending (To Do) | In Progress |
|---|---:|---:|---:|---:|---:|
| Stories | 46,525 | 45,657 | 868 | 45,427 | 230 |
| All issue types | 62,194 | 60,818 | 1,376 | 60,536 | 282 |

## Definitions

| Term | Meaning | Jira status |
|---|---|---|
| Closed | Work finished | Status category *Done* (Verified, Closed, Resolved) |
| Open | Not finished (Pending + In Progress) | Status category *not Done* |
| Pending | Not yet started | Status category *To Do* (Open, Blocked, Reopened) |
| In Progress | Currently being worked on | Status category *In Progress* |

Open = Pending + In Progress. Total = Open + Closed.

## JQL used

- Stories, open: `project = EPMCDMETST AND issuetype = Story AND statusCategory != Done`
- Stories, closed: `project = EPMCDMETST AND issuetype = Story AND statusCategory = Done`
- Stories, pending: `project = EPMCDMETST AND issuetype = Story AND statusCategory = "To Do"`
- All issues: the same queries without the `issuetype = Story` clause
