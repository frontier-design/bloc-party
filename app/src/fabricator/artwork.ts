import { confirmBatch, short, wallOf, type Batch, type Job } from "./data"

// A plain stand-in for a logo file, so a download gives you something real.
export const artworkSvg = (job: Job) => {
  const wall = wallOf(job.wallId)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wall.brickWidth * 10} ${wall.brickHeight * 10}"><rect width="100%" height="100%" fill="none" stroke="black"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="24">${job.business}</text></svg>`
}
export const artworkName = (job: Job) => `${job.code}-${job.business}.svg`

// Several logo files as one zip (stored, no compression), so it's a single download.
const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (bytes: Uint8Array) => {
  let c = 0xffffffff
  for (const b of bytes) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export function zip(files: { name: string; text: string }[]): Blob {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  for (const f of files) {
    const name = enc.encode(f.name)
    const data = enc.encode(f.text)
    const crc = crc32(data)
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    local.setUint16(6, 0x0800, true) // UTF-8 names
    local.setUint32(14, crc, true)
    local.setUint32(18, data.length, true)
    local.setUint32(22, data.length, true)
    local.setUint16(26, name.length, true)
    parts.push(new Uint8Array(local.buffer), name, data)
    const entry = new DataView(new ArrayBuffer(46))
    entry.setUint32(0, 0x02014b50, true)
    entry.setUint16(4, 20, true)
    entry.setUint16(6, 20, true)
    entry.setUint16(8, 0x0800, true)
    entry.setUint32(16, crc, true)
    entry.setUint32(20, data.length, true)
    entry.setUint32(24, data.length, true)
    entry.setUint16(28, name.length, true)
    entry.setUint32(42, offset, true)
    central.push(new Uint8Array(entry.buffer), name)
    offset += 30 + name.length + data.length
  }
  const size = central.reduce((n, p) => n + p.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, size, true)
  end.setUint32(16, offset, true)
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)] as BlobPart[], { type: "application/zip" })
}

export function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// A batch's logo files as one zip, with what comes down listed beside them. Downloading it confirms the batch.
export const downloadBatch = (b: Batch) => {
  const files = b.installs.map((j) => ({ name: `${wallOf(j.wallId).name}/${artworkName(j)}`, text: artworkSvg(j) }))
  if (b.removals.length)
    files.push({ name: "Remove.txt", text: b.removals.map((r) => `${wallOf(r.wallId).name} · ${r.code} · ${r.business}`).join("\n") + "\n" })
  save(zip(files), `Logos · ${b.venue} · ${short(b.due)}.zip`)
  confirmBatch(b.key)
}
