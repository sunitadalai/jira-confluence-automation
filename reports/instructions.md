# How to Fill Out the Status Report

Use [template.md](./template.md) as the starting point. See [example.md](./example.md) for a completed report.

## Steps

1. Copy `template.md` and rename it, for example `status-2026-12-10.md`.
2. Replace every `[placeholder]` with real content. Delete rows you don't need and add rows where required.
3. Keep the report to one page where possible.
4. Review it once, then share it with stakeholders.

## Section guidance

### Header

- **Reporting period:** The start and end dates the report covers, in `YYYY-MM-DD` format.
- **Overall status:** Pick one.
  - **Green:** On track, no help needed.
  - **Amber:** At risk, but the team can recover without outside help.
  - **Red:** Off track, and a decision or help is needed.

### 1. Summary

Write 2-3 sentences. State where the project stands and the one thing the reader must know. Write it last, after the other sections.

### 2. Progress This Period

List what was completed or advanced in the reporting period. Describe outcomes, not activity. Write "Login API released to test", not "Worked on login". Mark each item as Done or In progress.

### 3. Planned Next Period

List what will happen next. Give each item one owner and a target date.

### 4. Metrics

Show 2-5 numbers that matter, with the previous and current values. Use the same metrics every period so trends are comparable. For Trend, use Up, Down or Flat. State the source of each metric, such as a Jira query, if it is not obvious.

### 5. Risks and Issues

- A **risk** may happen. An **issue** has already happened.
- Rate Impact as High, Medium or Low.
- Describe the mitigation as a concrete action, not "monitor".
- Keep closed items for one period, then remove them.
- Write `None` if there are no risks or issues.

### 6. Decisions or Help Needed

List each ask with who it is for and the date it is needed by. Write `None` if nothing is needed. An Amber or Red status should always have an entry here.

### 7. Milestones

Compare the planned date to the current forecast. Use one status:

| Status | Meaning |
|---|---|
| On track | Forecast matches plan |
| At risk | Forecast may slip |
| Late | Forecast is after plan |
| Done | Completed |

## Style tips

- Use plain language and short sentences.
- Use numbers and dates instead of "soon" or "a lot".
- Do not change the section order, so reports stay comparable.
- Check that the Overall status matches the content below it.
