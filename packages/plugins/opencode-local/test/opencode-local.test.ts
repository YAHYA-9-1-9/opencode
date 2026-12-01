import { describe, expect, test } from "bun:test"
import { mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { append, format, readAll, search } from "../src/activity-log.ts"
import { freeGroqModels, freeOpenRouterModels, nextFreeModel } from "../src/free-models.ts"
import { defaultSteps, planMarkdown, saveRequest, slugify } from "../src/request-feature.ts"
import { isOpenableURL } from "../src/browser-open.ts"
import { recall, remember } from "../src/graphiti.ts"

describe("activity log", () => {
  test("records what, when and why, and searches them", async () => {
    const dir = await mkdtemp(join(tmpdir(), "opencode-local-"))
    await append(dir, { action: "request_feature", why: "User asked for a log", detail: "activity" })
    const entries = await readAll(dir)
    expect(entries.length).toBe(1)
    expect(entries[0]?.action).toBe("request_feature")
    expect(entries[0]?.why).toContain("log")
    expect(search(entries, "activity").length).toBe(1)
    expect(search(entries, "nothing-here").length).toBe(0)
    expect(format(entries)).toContain("request_feature")
  })
})

describe("free models", () => {
  test("keeps only free OpenRouter models", () => {
    const models = freeOpenRouterModels({ data: [{ id: "a:free", name: "A" }, { id: "b", pricing: { prompt: "1", completion: "1" } }] })
    expect(models.map((model) => model.id)).toEqual(["a:free"])
  })
  test("keeps Groq models", () => {
    const models = freeGroqModels({ data: [{ id: "llama-3.3-70b" }, { name: "no-id" }] })
    expect(models.map((model) => model.id)).toEqual(["llama-3.3-70b"])
  })
  test("auto-switch skips the failed model", () => {
    const next = nextFreeModel(
      [
        { id: "a:free", provider: "openrouter", name: "A" },
        { id: "b", provider: "groq", name: "B" },
      ],
      "a:free",
    )
    expect(next?.id).toBe("b")
  })
})

describe("request a feature", () => {
  test("slug and plan are saved", async () => {
    const dir = await mkdtemp(join(tmpdir(), "opencode-local-"))
    expect(slugify("Add a Dark Mode!")).toBe("add-a-dark-mode")
    const request = { slug: "add-a-dark-mode", request: "Add a Dark Mode", why: "Easier on the eyes", status: "planned" as const, steps: defaultSteps("Add a Dark Mode"), createdAt: "2026-12-01T00:00:00.000Z" }
    expect(planMarkdown(request)).toContain("Add a Dark Mode")
    await saveRequest(dir, request)
    expect(request.steps.length).toBe(5)
  })
})

describe("browser open", () => {
  test("only http(s) URLs are openable", () => {
    expect(isOpenableURL("https://opencode.ai")).toBe(true)
    expect(isOpenableURL("file:///etc/passwd")).toBe(false)
    expect(isOpenableURL("not-a-url")).toBe(false)
  })
})

describe("graphiti memory", () => {
  test("remember and recall a fact", async () => {
    const dir = await mkdtemp(join(tmpdir(), "opencode-local-"))
    await remember(dir, { fact: "Yahya likes dark mode", source: "chat" })
    const found = await recall(dir, "dark mode")
    expect(found.length).toBe(1)
    expect(found[0]?.fact).toContain("dark mode")
    expect((await recall(dir, "nothing")).length).toBe(0)
  })
})
