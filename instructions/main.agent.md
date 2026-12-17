# Instructions Catalog

Each entry below is an instruction file with a one-line description. Optional sub-fields after `+`:
- **Keywords** — trigger words/phrases: if the user's request matches, load this instruction.
- **Target** — file glob pattern: if the current file or context matches, consider this instruction relevant.
- **Exceptions** — edge cases or clarifications that don't fit in the one-liner.

---

- [`./instructions/creating-instructions/SKILL.md`](./creating-instructions/SKILL.md) — rules for creating, updating and registering instructions, skills, catalog entries and IDE wrappers (Copilot, Cursor, Claude Code).
  + Keywords: create instruction, new instruction, update instruction, instruction from chat, main.agent.md, catalog, prompt wrapper, entry point, skill
  + Target: `instructions/**`, `.github/prompts/*.prompt.md`
  + Exceptions: the publisher script `scripts/write-entrypoints` needs Python. Without Python, create the entry points by hand.
- [`./instructions/format-answers-as-table.agent.md`](./format-answers-as-table.agent.md) — provide answers in Markdown table format, with input, processing steps, output format and constraints.
  + Keywords: table, table format, answer in a table, tabular, compare, comparison, matrix
  + Exceptions: weekly status reports follow `create-status-report.agent.md` (bullets only), not this instruction.
- [`./instructions/create-status-report.agent.md`](./create-status-report.agent.md) — generate a weekly status report in Markdown (accomplishments, blockers, next week), bullets only, 20 lines maximum.
  + Keywords: status report, weekly status, weekly report, team update, accomplishments, blockers
  + Target: `reports/weekly-status-*.md`
  + Exceptions: for the detailed 7-section project status report, use `reports/template.md` and `reports/instructions.md` instead.
- [`./instructions/calculate-compound-interest.agent.md`](./calculate-compound-interest.agent.md) — calculate monthly compound interest using the command-line script.
  + Keywords: compound interest, monthly compounding, compound growth
- [`./instructions/use-retrieval.agent.md`](./use-retrieval.agent.md) — retrieve CSV rows from a CSV file or an XLSX Roles worksheet.
  + Keywords: retrieve spreadsheet data, read CSV, read XLSX, retrieval
- [`./instructions/validate-instructions.agent.md`](./validate-instructions.agent.md) — validate instruction files against repository conventions.
  + Keywords: validate instructions, review instructions, instruction audit, check instruction format
  + Target: `instructions/**/*.agent.md`, `instructions/**/SKILL.md`
  + Exceptions: do not modify files unless requested.

## Adding instructions

- Follow `./instructions/creating-instructions/SKILL.md` to add a new instruction, catalog entry and IDE wrapper.
