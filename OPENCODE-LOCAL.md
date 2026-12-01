# opencode-local — modified fork of OpenCode

This repository is a local fork of OpenCode (Anomaly, MIT license,
https://github.com/anomalyco/opencode). The original code, license and
authors are kept intact. The fork adds one plugin layer only:

**`packages/plugins/opencode-local/`** — `@opencode/plugin-opencode-local`

New in this fork (verified against the cloned code on 2026-12-01):
- Request-a-feature: ask in plain words, the agent plans, implements,
  tests and records the feature. (Did not exist in OpenCode.)
- Free-model auto-fetch + auto-switch for OpenRouter and Groq.
  The providers themselves already existed; only this layer is new.
- Graphiti-style memory: local timestamped episodes + optional MCP
  server. (No Graphiti code existed in OpenCode.)
- `browser_open` agent tool. (OpenCode had `webfetch` and a desktop
  browser pane, but no agent tool to open a URL in your browser.)
- Activity Log: what happened, when, and why — searchable, plus a
  polished `activity-log.html` viewer. (OpenCode's `location-activity`
  is only an idle-eviction tracker, not a user-facing log.)

## Verification (2026-12-01, this VM)

- Clone: shallow, 338 MB, 15,735 files, OpenCode v2.4.3.
- Plugin tests: `bun test` in `packages/plugins/opencode-local` — **7 pass, 0 fail** (18 expects).
- Typecheck: scoped `bun check -p tsconfig.json` — **0 errors in opencode-local files**; 37 errors remain in upstream `packages/ai/*` files (pre-existing, untouched).
- Lint: `oxlint` on the plugin — **0 warnings, 0 errors**.
- Upload-gate security audit (10 checks, this plugin only): no hardcoded secrets; no eval/dynamic import; only `spawn` is the browser opener with an args array and no shell; only two network hosts (`openrouter.ai`, `api.groq.com`), keys sent only there and never logged/stored; no new runtime dependencies; MIT `LICENSE` intact; core/server/protocol untouched (git diff: 1 line in `packages/plugins/README.md` + 2 new paths); Activity Log HTML has no external references (fully offline); slug/path handling strips traversal.
- Windows build: `OPENCODE_TARGET=windows-x64 bun run script/build.ts --skip-web-ui` — **exit 0** after ~21 min (cross-platform native packages download). File: `packages/cli/dist/cli-windows-x64/bin/opencode.exe` — PE32+ x86-64 Windows console executable, **264,419,840 bytes (253 MB)**, SHA-256 `28d310f52a1089df61d99770bc974ef91e77253098328c119e78023afc4f4e39`. It is a Windows binary and cannot be run on this Linux VM — Yahya's laptop trial is the verdict.
- Honest limit: the `.exe` is the fork tree's CLI build. OpenCode plugins are installed from Git URLs, not bundled into the binary, so the opencode-local plugin is installed separately from the fork URL after the push (`opencode plugin install <fork-url>`). The plugin code itself is verified as above.
- No GitHub push was made from this work. The fork is local only
  until Yahya gives his final "موافق" in WhatsApp.
- No API keys were used, no sign-ins, no VPN, no paid software.

## UI

The new Activity Log surface is polished, not just functional: warm
paper background, sage accent, one clean card per entry, search + day
filter. Existing OpenCode UI was not removed or redesigned.
