// Request-a-feature — the core internal capability.
// The user asks for a feature in plain language. The agent (through the
// `request_feature` tool) turns that request into a written plan, saves
// it under `.opencode/requests/`, and tracks it step by step:
// requested -> planned -> implemented -> tested -> done.
// This file only owns the plan record; the agent does the implementing.
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises"
import { join } from "node:path"

export type RequestStatus = "requested" | "planned" | "implemented" | "tested" | "done"

export interface FeatureRequest {
  slug: string
  request: string
  why: string
  status: RequestStatus
  steps: string[]
  createdAt: string
}

export function slugify(request: string) {
  return request
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
}

export function requestsDirectory(directory: string) {
  return join(directory, ".opencode", "requests")
}

export function planPath(directory: string, slug: string) {
  return join(requestsDirectory(directory), `${slug}.md`)
}

export function planMarkdown(request: FeatureRequest) {
  return [
    `# Feature request: ${request.request}`,
    ``,
    `- Status: ${request.status}`,
    `- Created: ${request.createdAt}`,
    `- Why: ${request.why}`,
    ``,
    `## Plan`,
    ...request.steps.map((step, index) => `${index + 1}. ${step}`),
    ``,
    `## Notes`,
    `Implemented by the agent on request. Tests must pass before status becomes "done".`,
    ``,
  ].join("\n")
}

export async function saveRequest(directory: string, request: FeatureRequest) {
  await mkdir(requestsDirectory(directory), { recursive: true })
  await writeFile(planPath(directory, request.slug), planMarkdown(request), "utf8")
  return request
}

export async function listRequests(directory: string) {
  const names = await readdir(requestsDirectory(directory)).catch(() => [] as string[])
  const plans = await Promise.all(
    names
      .filter((name) => name.endsWith(".md"))
      .map((name) => readFile(join(requestsDirectory(directory), name), "utf8")),
  )
  return plans.map((text) => {
    const title = text.split("\n")[0]?.replace("# Feature request: ", "") ?? ""
    const status = text.match(/- Status: (\w+)/)?.[1] ?? "requested"
    return { title, status }
  })
}

export function defaultSteps(request: string): string[] {
  return [
    `Understand the request in plain words: ${request}`,
    "Check whether the feature already exists in the codebase — do not rebuild it",
    "Write the smallest change that adds it, keeping existing workflows working",
    "Run the relevant tests and fix any failures",
    "Record the result in the Activity Log with what changed, when, and why",
  ]
}
