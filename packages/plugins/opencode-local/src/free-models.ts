// Free-model auto-fetch + auto-switch.
// OpenRouter and Groq providers already exist in OpenCode — this file
// adds only the NEW layer on top of them: fetch the free-model lists
// from one key each, and pick the next working free model when the
// current one stops or hits a limit. No keys are stored here; they are
// read from the environment at call time.
export interface FreeModel {
  id: string
  provider: "openrouter" | "groq"
  name: string
}

const openrouterURL = "https://openrouter.ai/api/v1/models"
const groqURL = "https://api.groq.com/openai/v1/models"

function isFreeOpenRouter(model: { id?: unknown; pricing?: unknown }) {
  if (typeof model.id !== "string") return false
  if (model.id.endsWith(":free")) return true
  const pricing = model.pricing as { prompt?: unknown; completion?: unknown } | undefined
  return pricing?.prompt === "0" && pricing?.completion === "0"
}

export function freeOpenRouterModels(payload: unknown): FreeModel[] {
  if (typeof payload !== "object" || payload === null) return []
  const data = (payload as { data?: unknown }).data
  if (!Array.isArray(data)) return []
  return data
    .filter((model): model is { id: string; name?: string } => isFreeOpenRouter(model as never))
    .map((model) => ({ id: model.id, provider: "openrouter" as const, name: model.name ?? model.id }))
}

export function freeGroqModels(payload: unknown): FreeModel[] {
  if (typeof payload !== "object" || payload === null) return []
  const data = (payload as { data?: unknown }).data
  if (!Array.isArray(data)) return []
  return data
    .filter((model): model is { id: string } => typeof (model as { id?: unknown }).id === "string")
    .map((model) => ({ id: model.id, provider: "groq" as const, name: model.id }))
}

export async function fetchFreeModels(env: NodeJS.ProcessEnv): Promise<{ models: FreeModel[]; errors: string[] }> {
  const models: FreeModel[] = []
  const errors: string[] = []
  if (env.OPENROUTER_API_KEY) {
    await fetch(openrouterURL, { headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}` } })
      .then((response) => response.json())
      .then((payload) => models.push(...freeOpenRouterModels(payload)))
      .catch(() => errors.push("openrouter: could not fetch the free-model list"))
  }
  if (env.GROQ_API_KEY) {
    await fetch(groqURL, { headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` } })
      .then((response) => response.json())
      .then((payload) => models.push(...freeGroqModels(payload)))
      .catch(() => errors.push("groq: could not fetch the model list"))
  }
  return { models, errors }
}

// Pick the next free model after the one that just failed. The failed
// model is skipped, OpenRouter free models come first (they are the
// widest free pool), then Groq's fast free models.
export function nextFreeModel(models: readonly FreeModel[], failedID: string) {
  const rest = models.filter((model) => model.id !== failedID)
  return rest.find((model) => model.provider === "openrouter") ?? rest[0]
}
