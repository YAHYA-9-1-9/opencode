# Activity Log

The Activity Log answers three questions about everything the agent did:
what happened, when, and why.

Use the `activity_log` tool to search it. Pass a word to search for, or
an empty query for everything. Pass a day like `2026-12-01` to filter
by that day.

After every meaningful action — a feature request, a model switch, a
browser open, a remembered fact — the agent records an entry with the
action, the reason, and the time. The log lives in
`.opencode/activity-log.jsonl` in the project, and `activity-log.html`
in this plugin renders it as a clean, searchable page.
