// Graphiti memory — local episode store + MCP wiring.
// Full Graphiti (getzep/graphiti) needs a graph database (Neo4j/FalkorDB)
// and an LLM, which are heavy on a laptop. This module is the honest
// first step: it records memories as timestamped episodes with a source
// (a temporal knowledge-graph shape: fact, source, time), searches them
// locally, and registers the Graphiti MCP server when the user has one
// configured (GRAPHITI_MCP_URL). If no Graphiti server is configured,
// the local store still works and the status says so plainly.
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"

export interface MemoryEpisode {
  time: string
  fact: string
  source: string
  group?: string
}

export function episodesPath(directory: string) {
  return join(directory, ".opencode", "graphiti", "episodes.jsonl")
}

export async function remember(directory: string, episode: Omit<MemoryEpisode, "time"> & { time?: string }) {
  const record: MemoryEpisode = {
    time: episode.time ?? new Date().toISOString(),
    fact: episode.fact,
    source: episode.source,
    group: episode.group,
  }
  await mkdir(join(directory, ".opencode", "graphiti"), { recursive: true })
  const existing = await readFile(episodesPath(directory), "utf8").catch(() => "")
  await writeFile(episodesPath(directory), existing + JSON.stringify(record) + "\n", "utf8")
  return record
}

export async function recall(directory: string, query: string): Promise<MemoryEpisode[]> {
  const text = await readFile(episodesPath(directory), "utf8").catch(() => "")
  const episodes = text
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .flatMap((line) => {
      try {
        return [JSON.parse(line) as MemoryEpisode]
      } catch {
        return []
      }
    })
  const needle = query.trim().toLowerCase()
  if (needle.length === 0) return episodes
  return episodes.filter((episode) =>
    [episode.fact, episode.source, episode.group ?? ""].join(" ").toLowerCase().includes(needle),
  )
}

export function graphitiStatus(env: NodeJS.ProcessEnv) {
  if (env.GRAPHITI_MCP_URL) return { configured: true, url: env.GRAPHITI_MCP_URL }
  return { configured: false, url: undefined as string | undefined }
}
