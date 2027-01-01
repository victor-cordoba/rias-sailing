// El relieve, sin perder una sola cota, en menos bytes. Lo usa verify-dist.mjs
// sobre dist/; los archivos del repositorio se quedan como los dejan los
// guiones de scripts/costa y scripts/mapas, y el juego lee las dos formas.
//
// VIG1 y VIG2 guardan cada cota como diferencia con la de su izquierda. VIG3 y
// VIG4 son las mismas cotas, en metros y en decímetros, como diferencia con el
// plano que forman sus tres vecinas ya leídas: la ladera casi se anula.
import { gunzipSync, gzipSync } from 'node:zlib'

const plain = [0x56494731, 0x56494732], head = 20
const squeeze = raw => gzipSync(raw, { level: 9, memLevel: 9 })

/** Las cotas de una cuadrícula VIG1 o VIG2 fuera de su gzip, o nada si es otra cosa. */
function grid(raw) {
  if (raw.length < head || !plain.includes(raw.readUInt32BE(0))) return
  const width = raw.readUInt16LE(4), rows = raw.readUInt16LE(6), n = width * rows
  if (raw.length !== head + 2 * n) return
  const y = new Int32Array(n)
  for (let k = 0, last = 0; k < n; k++) {
    if (k % width === 0) last = 0
    const v = raw[head + k] | raw[head + n + k] << 8
    y[k] = last += v >>> 1 ^ -(v & 1)
  }
  return { width, rows, y }
}

/** Devuelve la cuadrícula en su forma corta, o la misma si no gana nada.
 *  `used(x,z)` dice qué muestras se leen alguna vez; las demás se alisan. */
export function repack(file, used) {
  if (file[0] !== 0x1f || file[1] !== 0x8b) return
  const raw = gunzipSync(file), sheet = grid(raw)
  if (!sheet) return
  const { width, rows, y } = sheet, n = width * rows, out = Buffer.alloc(raw.length)
  raw.copy(out, 0, 0, head)
  out.writeUInt32BE(raw.readUInt32BE(0) + 2, 0)
  const x0 = raw.readInt32LE(8), z0 = raw.readInt32LE(12), step = raw.readUInt32LE(16)
  let top = 0
  if (used) for (let k = 0; k < n; k++) if (used(x0 + k % width * step, z0 + Math.floor(k / width) * step)) top = Math.max(top, y[k])
  for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < width; i++, k++) {
    const plane = (i ? y[k - 1] : 0) + (j ? y[k - width] : 0) - (i && j ? y[k - width - 1] : 0)
    if (used && !used(x0 + i * step, z0 + j * step)) y[k] = Math.min(top, Math.max(0, plane))
    const d = y[k] - plane
    if (d < -32768 || d > 32767) return file
    const v = (d << 1 ^ d >> 31) & 0xffff
    out[head + k] = v & 255
    out[head + n + k] = v >> 8
  }
  const short = squeeze(out)
  return short.length < file.length ? short : file
}

const west = { x: -17408, z: -16640 }, piece = 1024, square = 256
/** Una franja de costa (src/poniente-land.ts): cada pieza, por su cuenta. De
 *  las que solo tienen algunos cuadros, el resto no se dibuja ni se pisa. */
export function repackStrip(file) {
  const kind = file.length > 16 ? file.toString('latin1', 0, 4) : ''
  if (kind !== 'PON1' && kind !== 'FRA1') return
  const apart = kind === 'FRA1', start = apart ? 16 : 8
  const ox = apart ? file.readInt32LE(4) : west.x, oz = apart ? file.readInt32LE(8) : west.z
  const parts = [file.subarray(0, start)]
  let at = start
  for (let n = file.readUInt32LE(start - 4); n--;) {
    const c = file[at], f = file[at + 1], bits = file.readUInt16LE(at + 2), size = file.readUInt32LE(at + 4)
    // El contorno de un cuadro mira 16 m más allá; se guardan 32.
    const own = [...Array(16).keys()].filter(b => bits >> b & 1)
      .map(b => [ox + c * piece + b % 4 * square, oz + f * piece + (b >> 2) * square])
    const used = (x, z) => own.some(([a, b]) => x >= a - 32 && x <= a + square + 32 && z >= b - 32 && z <= b + square + 32)
    const data = file.subarray(at + 8, at + 8 + size), short = repack(data, used)
    if (!short) throw Error('Pieza de franja sin relieve')
    const mark = Buffer.from(file.subarray(at, at + 8))
    mark.writeUInt32LE(short.length, 4)
    parts.push(mark, short)
    at += 8 + size
  }
  return Buffer.concat(parts)
}

/** Varias cuadrículas en un archivo: «FIN1», cuántas, lo que ocupa cada una y ellas. */
export function bundle(sheets) {
  const index = Buffer.alloc(8 + 4 * sheets.length)
  index.write('FIN1', 'latin1')
  index.writeUInt32LE(sheets.length, 4)
  sheets.forEach((s, i) => index.writeUInt32LE(s.length, 8 + 4 * i))
  return Buffer.concat([index, ...sheets])
}
/** Una lista de cuadrículas en base64, separadas por espacios, como `bundle`. */
export const bundleText = text => bundle(text.trim().split(/\s+/).map(t => {
  const file = Buffer.from(t, 'base64')
  return repack(file) ?? file
}))
