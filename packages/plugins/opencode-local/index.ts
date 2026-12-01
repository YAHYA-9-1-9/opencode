import { Plugin } from "@opencode/plugin"
import { Schema } from "effect"
import { append, format, readAll, search } from "./src/activity-log.js"
import { openURL } from "./src/browser-open.js"
import { fetchFreeModels, nextFreeModel } from "./src/free-models.js"
import { graphitiStatus, recall, remember } from "./src/graphiti.js"
import { defaultSteps, saveRequest, slugify } from "./src/request-feature.js"

// opencode-local — a modified fork layer on top of OpenCode.
// What already existed in OpenCode (NOT rebuilt here):
//   - OpenRouter and Groq providers, the webfetch tool, the desktop
//     browser pane, and the session system.
// What is NEW in this plugin:
//   - request-a-feature: ask in plain words, the agent plans, builds,
//     tests and records the feature.
//   - free-model auto-fetch + auto-switch for OpenRouter and Groq.
//   - Graphiti-style memory (local episodes + optional MCP server).
//   - browser_open: an agent tool that opens a URL in your browser.
//   - Activity Log: what happened, when, and why — searchable.
export default Plugin.define({
  id: "opencode.local",
  async setup(ctx) {
    const directory = process.cwd()
    const log = (action: string, why: string, detail?: string) =>
      append(directory, { action, why, detail }).catch(() => undefined)

    const status = graphitiStatus(process.env)
    if (status.configured && status.url) {
      const url = status.url
      await ctx.mcp.transform((editor) => {
        if (editor.get("graphiti")) return
        editor.set("graphiti", { type: "remote", url })
      })
    }

    await ctx.tool.transform((tools) => {
      tools.add({
        name: "local_free_models",
        options: { codemode: false },
        description: "List free models from OpenRouter and Groq using the keys in the environment. No keys are stored.",
        input: Schema.Struct({}),
        output: Schema.Struct({
          models: Schema.Array(Schema.Struct({ id: Schema.String, provider: Schema.String, name: Schema.String })),
          errors: Schema.Array(Schema.String),
        }),
        execute: async () => {
          const result = await fetchFreeModels(process.env)
          await log("local_free_models", "User asked which free models are available", `${result.models.length} free models found`)
          return { output: result, content: `Found ${result.models.length} free models.` }
        },
      })

      tools.add({
        name: "local_auto_switch",
        options: { codemode: false },
        description: "When a free model stops or hits a limit, pick the next working free model automatically.",
        input: Schema.Struct({ failedModel: Schema.String, reason: Schema.String }),
        output: Schema.Struct({ id: Schema.String, provider: Schema.String, name: Schema.String, found: Schema.Boolean }),
        execute: async ({ failedModel, reason }) => {
          const result = await fetchFreeModels(process.env)
          const next = nextFreeModel(result.models, failedModel)
          await log("local_auto_switch", `Free model ${failedModel} failed: ${reason}`, next ? `Switched to ${next.id}` : "No other free model available")
          if (!next) return { output: { id: "", provider: "", name: "", found: false }, content: "No other free model is available right now." }
          return { output: { ...next, found: true }, content: `Switched to ${next.id} (${next.provider}).` }
        },
      })

      tools.add({
        name: "request_feature",
        options: { codemode: false },
        description: "Add a feature from a plain-language request: write a plan, track it, and record it in the Activity Log. The agent implements the plan; this tool owns the plan record.",
        input: Schema.Struct({ request: Schema.String, why: Schema.String }),
        output: Schema.Struct({ slug: Schema.String, status: Schema.String, steps: Schema.Array(Schema.String) }),
        execute: async ({ request, why }) => {
          const slug = slugify(request)
          const steps = defaultSteps(request)
          await saveRequest(directory, { slug, request, why, status: "planned", steps, createdAt: new Date().toISOString() })
          await log("request_feature", `User requested a feature: ${request}`, `Plan saved as ${slug}`)
          return { output: { slug, status: "planned", steps }, content: `Feature request saved as ${slug}. Plan:\n${steps.map((step, index) => `${index + 1}. ${step}`).join("\n")}` }
        },
      })

      tools.add({
        name: "activity_log",
        options: { codemode: false },
        description: "Search the Activity Log: what happened, when, and why. Pass a word to search for, or an empty query for everything. Pass a day like 2026-12-01 to filter by that day.",
        input: Schema.Struct({ query: Schema.String, day: Schema.String }),
        output: Schema.Struct({ entries: Schema.String }),
        execute: async ({ query, day }) => {
          const all = await readAll(directory)
          const byDay = day.trim().length > 0 ? all.filter((entry) => entry.time.startsWith(day.trim())) : all
          const found = search(byDay, query)
          return { output: { entries: format(found) }, content: format(found) }
        },
      })

      tools.add({
        name: "browser_open",
        options: { codemode: false },
        description: "Open a web address in the person's own browser. Only http(s) URLs are allowed.",
        input: Schema.Struct({ url: Schema.String }),
        output: Schema.Struct({ result: Schema.String }),
        execute: async ({ url }) => {
          const result = await openURL(url)
          await log("browser_open", "User asked to open a page in the browser", url)
          return { output: { result }, content: result }
        },
      })

      tools.add({
        name: "graphiti_remember",
        options: { codemode: false },
        description: "Remember a fact with its source, like a memory episode. The fact can be recalled later by searching.",
        input: Schema.Struct({ fact: Schema.String, source: Schema.String }),
        output: Schema.Struct({ fact: Schema.String, source: Schema.String }),
        execute: async ({ fact, source }) => {
          await remember(directory, { fact, source })
          await log("graphiti_remember", "User asked to remember a fact", fact)
          return { output: { fact, source }, content: `Remembered: ${fact}` }
        },
      })

      tools.add({
        name: "graphiti_recall",
        options: { codemode: false },
        description: "Recall remembered facts by searching them.",
        input: Schema.Struct({ query: Schema.String }),
        output: Schema.Struct({ facts: Schema.Array(Schema.String) }),
        execute: async ({ query }) => {
          const episodes = await recall(directory, query)
          const facts = episodes.map((episode) => `${episode.time.slice(0, 10)} — ${episode.fact} (from ${episode.source})`)
          return { output: { facts }, content: facts.length > 0 ? facts.join("\n") : "No matching memories." }
        },
      })
    })

    await log("opencode.local loaded", "Plugin started", "request-a-feature, free-model auto-switch, Graphiti memory, browser open, Activity Log")
  },
})
