// Browser open — open a URL in the person's own browser.
// Only http(s) URLs are allowed, and only the platform's own opener
// is used (no shell, no extra arguments). On the desktop this opens a
// real browser tab; in the terminal it opens the system default browser.
import { spawn } from "node:child_process"

export function isOpenableURL(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

export function openerCommand(platform: NodeJS.Platform): [string, string[]] | undefined {
  if (platform === "darwin") return ["open", []]
  if (platform === "win32") return ["cmd", ["/c", "start", ""]]
  return ["xdg-open", []]
}

export async function openURL(url: string, platform: NodeJS.Platform = process.platform): Promise<string> {
  if (!isOpenableURL(url)) return "Refused: only http(s) URLs can be opened."
  const command = openerCommand(platform)
  if (!command) return "Refused: no browser opener is known for this platform."
  const [bin, args] = command
  return new Promise((resolve) => {
    const child = spawn(bin, [...args, url], { stdio: "ignore", detached: true })
    child.on("error", () => resolve("Could not open the browser on this machine."))
    child.unref()
    resolve(`Opened ${url} in the browser.`)
  })
}
