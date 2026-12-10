- Generate a weekly status report from the information the user provides or from project files they point to.
- Output **Markdown** only.
- Use exactly these three sections, in this order, as `##` headings:
  + `## Accomplishments`
  + `## Blockers`
  + `## Next Week`
- Start with one `#` title line: `# Weekly Status Report: [Project] (YYYY-MM-DD to YYYY-MM-DD)`.
- Use **bullet points only** inside the sections. No paragraphs, tables or numbered lists.
- Keep the report to a **maximum of 20 lines**, counting the title, headings and blank lines.
- Write one short bullet per item, as a single sentence of 20 words or fewer.
- Describe outcomes, not activity. Write "Login API released to test", not "Worked on login".
- Include numbers and dates where they exist, for example "14 of 70 stories done" or "due 2026-12-14".
- In Blockers, state the impact and who or what is needed. Write `- None` if there are no blockers.
- In Next Week, give each item an owner and a date when known.
- Use only facts from the provided input. If a detail is missing, leave it out. Do not guess.
- Use a professional, neutral and direct tone, plain language and the active voice.
- Do not use fluff words or filler, such as: very, really, just, quite, basically, various, several, great, exciting, amazing, hopefully, we are pleased to, going forward, circle back.
- Do not add greetings, introductions or closing remarks.
- Use this template:

```markdown
# Weekly Status Report: [Project] (YYYY-MM-DD to YYYY-MM-DD)

## Accomplishments
- [Outcome completed this week]
- [Outcome completed this week]

## Blockers
- [Blocker, its impact, and what is needed to clear it]

## Next Week
- [Planned item] (Owner, YYYY-MM-DD)
- [Planned item] (Owner, YYYY-MM-DD)
```

- Before returning the report, check that:
  + It has no more than 20 lines.
  + Every line under a heading is a bullet.
  + The three sections are present and in order.
  + No filler words remain.
