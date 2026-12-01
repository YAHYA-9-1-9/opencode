// Activity Log — what happened, when, and why. Every entry the agent
// records goes to a JSONL file in the project, so it survives restarts
// and can be searched, filtered, and opened in activity-log.html.
import { appendFile, mkdir, readFile } from "node:fs/promises"
import { dirname, join } from "node:path"

export interface ActivityEntry {
  time: string
  action: string
  why: string
  detail?: string
  session?: string
}

export function logPath(directory: string) {
  return join(directory, ".opencode", "activity-log.jsonl")
}

export async function append(directory: string, entry: Omit<ActivityEntry, "time"> & { time?: string }) {
  const record: ActivityEntry = {
    time: entry.time ?? new Date().toISOString(),
    action: entry.action,
    why: entry.why,
    detail: entry.detail,
    session: entry.session,
  }
  const path = logPath(directory)
  await mkdir(dirname(path), { recursive: true })
  await appendFile(path, JSON.stringify(record) + "\n", "utf8")
  return record
}

export async function readAll(directory: string): Promise<ActivityEntry[]> {
  return readFile(logPath(directory), "utf8")
    .then((text) =>
      text
        .split("\n")
        .filter((line) => line.trim().length > 0)
        .flatMap((line) => {
          try {
            return [JSON.parse(line) as ActivityEntry]
          } catch {
            return []
          }
        }),
    )
    .catch(() => [])
}

export function search(entries: readonly ActivityEntry[], query: string) {
  const needle = query.trim().toLowerCase()
  if (needle.length === 0) return [...entries]
  return entries.filter((entry) =>
    [entry.action, entry.why, entry.detail ?? "", entry.session ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(needle),
  )
}

export function filterByDay(entries: readonly ActivityEntry[], day: string) {
  return entries.filter((entry) => entry.time.startsWith(day))
}

// Terminal-friendly rendering: aligned columns, a clear header, and one
// line per entry — what, when, why — so it reads well in the TUI too.
export function format(entries: readonly ActivityEntry[]) {
  if (entries.length === 0) return "Activity Log — no entries yet."
  const lines = entries.map((entry) => {
    const when = entry.time.replace("T", " ").slice(0, 19)
    const detail = entry.detail ? ` — ${entry.detail}` : ""
    return `${when}  ${entry.action}\n    why: ${entry.why}${detail}`
  })
  return [`Activity Log — ${entries.length} entries`, "─".repeat(48), ...lines].join("\n")
}
