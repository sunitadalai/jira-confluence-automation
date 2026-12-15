# Module 10 Completion Report

## Instruction Files
Mode   LastWriteTime       Length Name                            
----   -------------       ------ ----                            
-a---- 10-12-2026 10:27:50   1989 create-status-report.agent.md   
-a---- 10-12-2026 10:42:36   2340 format-answers-as-table.agent.md
-a---- 10-12-2026 10:42:36   2025 main.agent.md

## main.agent.md Contents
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

## Adding instructions

- Follow `./instructions/creating-instructions/SKILL.md` to add a new instruction, catalog entry and IDE wrapper.

## Sample Instruction
- File: format-answers-as-table.agent.md
- Contents:
- Use this instruction when the user asks for an answer in table format, or when the answer is a comparison, a list of items with attributes, or a set of question-and-answer pairs.
- **Input**:
  + A question or request from the user, in free text.
  + Optional: the columns the user wants, a row limit, or source files to read.
  + If the user gives a list of questions, treat each question as one row.
  + If the request is too vague to choose columns, ask one clarifying question before answering.
- **Processing steps**:
  + Identify what the rows are, such as items, options, questions or steps.
  + Identify the attributes that become columns. Use the user's columns if given, otherwise choose 2-5 columns that answer the request.
  + Collect the facts for each cell from the user's input or the files they point to. Do not guess.
  + Put the key identifier (name, question or step) in the first column.
  + Keep each cell short: a word, a number or one short phrase.
  + Order the rows in a meaningful way: as the user listed them, by priority, by date or alphabetically.
  + Check that every row has a value in every column.
- **Output format**:
  + A single Markdown table with a header row and a separator row.
  + Left-align text columns and right-align number columns, for example `|---|---:|`.
  + Write one sentence before the table only when it adds context the table cannot show. Otherwise start with the table.
  + Write notes or assumptions as bullet points after the table.
  + Example:

```markdown
| Option | Cost | Setup time | Best for |
|---|---:|---:|---|
| Option A | 100 | 2 days | Small teams |
| Option B | 250 | 1 day | Large teams |
```

- **Constraints**:
  + Return the answer as a table, not as paragraphs or bullet lists.
  + Use 2-5 columns and no more than 15 rows. If there are more rows, show the top 15 and say how many were left out.
  + Write `n/a` in a cell when a value does not apply, and `unknown` when it cannot be determined. Do not leave cells empty.
  + Do not put line breaks, lists or nested tables in a cell.
  + Escape the `|` character in cell text as `\|`.
  + Use only facts from the input or the files provided. Do not invent values.
  + Use the same units and date format (`YYYY-MM-DD`) in a column.
  + Use plain language and no filler words.
