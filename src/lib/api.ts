import { createWriteStream } from "fs"
import { pipeline } from "stream/promises"
import { Readable } from "stream"

export const DEFAULT_BASE_URL = "https://favicon.so"

export interface FaviconMeta {
  url: string
  format: string
  isDefault: boolean
}

export async function fetchFaviconMeta(
  domain: string,
  baseUrl: string
): Promise<FaviconMeta> {
  const url = `${baseUrl}/api/favicon?url=${encodeURIComponent(domain)}&raw=true`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`)
  }
  return res.json() as Promise<FaviconMeta>
}

export async function fetchFaviconImage(
  domain: string,
  baseUrl: string
): Promise<{ buffer: Buffer; contentType: string }> {
  const url = `${baseUrl}/api/favicon?url=${encodeURIComponent(domain)}`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`)
  }
  const contentType = res.headers.get("content-type") ?? "image/x-icon"
  const buffer = Buffer.from(await res.arrayBuffer())
  return { buffer, contentType }
}

export async function convertImage(
  imagePath: string,
  baseUrl: string
): Promise<Buffer> {
  const { readFile } = await import("fs/promises")
  const { extname } = await import("path")

  const imageBuffer = await readFile(imagePath)
  const ext = extname(imagePath).toLowerCase().replace(".", "")
  const mimeMap: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    bmp: "image/bmp",
    tiff: "image/tiff",
    tif: "image/tiff",
    svg: "image/svg+xml",
  }
  const mimeType = mimeMap[ext] ?? "application/octet-stream"

  const url = `${baseUrl}/api/convert`
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": mimeType },
    body: imageBuffer,
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`API error: ${res.status} ${res.statusText} — ${text}`)
  }
  return Buffer.from(await res.arrayBuffer())
}

export function guessExtFromMime(contentType: string): string {
  const map: Record<string, string> = {
    "image/svg+xml": "svg",
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/x-icon": "ico",
    "image/vnd.microsoft.icon": "ico",
  }
  for (const [mime, ext] of Object.entries(map)) {
    if (contentType.includes(mime)) return ext
  }
  return "ico"
}
