# opencode-local

A modified fork layer for OpenCode, built for Yahya. Original OpenCode
by Anomaly (MIT license) — see the repository `LICENSE` and the original
authors. This plugin adds only what was missing; it does not rebuild
what OpenCode already has.

## What already existed in OpenCode (not rebuilt)

- OpenRouter and Groq providers
- The `webfetch` tool and the desktop browser pane
- The session system and the location-activity idle tracker

## What is new here

1. **Request a feature** — ask in plain words. The `request_feature`
   tool saves a plan under `.opencode/requests/<slug>.md` and tracks it:
   requested → planned → implemented → tested → done. The agent
   implements the plan; the tool owns the plan record.
2. **Free-model auto-fetch + auto-switch** — `local_free_models` lists
   free models from OpenRouter (`:free` / zero-price) and Groq using
   the keys in `OPENROUTER_API_KEY` / `GROQ_API_KEY`. `local_auto_switch`
   picks the next working free model when one stops or hits a limit.
   No keys are stored by the plugin.
3. **Graphiti memory** — `graphiti_remember` / `graphiti_recall` store
   facts as timestamped episodes with a source (a temporal
   knowledge-graph shape). If `GRAPHITI_MCP_URL` is set, the Graphiti
   MCP server is also registered. Full Graphiti needs a graph database;
   the local episode store works without one, and says so.
4. **Browser open** — the `browser_open` tool opens an http(s) URL in
   the person's own browser. Only http(s) URLs are allowed.
5. **Activity Log** — every action the agent takes is recorded with
   what happened, when, and why, in `.opencode/activity-log.jsonl`.
   Search it with the `activity_log` tool, or open `activity-log.html`
   in a browser for a clean, searchable view.

## UI polish

The Activity Log is the new visible surface, and it is designed to be
readable, not just functional: a warm paper background, one clear card
per entry, the time in sage green, the reason under the action, and a
search box plus a day filter at the top. The terminal output uses the
same structure — aligned columns, a header, one entry per block. No
existing UI was removed or redesigned; the log is added alongside it.

## Use

Install the plugin from this repository (Git URL), then in a session:

- "Add a feature: …" → the agent uses `request_feature`
- "What free models are there?" → `local_free_models`
- "The model stopped, switch" → `local_auto_switch`
- "Remember that …" → `graphiti_remember`
- "Open … in the browser" → `browser_open`
- "What did you do today, and why?" → `activity_log`

## Tests

`bun test` in this directory. The tests cover the real functions:
activity-log append/search/format, free-model filtering and
auto-switch, request slugs and plans, browser URL validation, and
Graphiti remember/recall. No mocks of the implementation.
