// Hostinger only serves dist/. Verify and identify the artifact before switching traffic.
import { copyFile, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { resolve, sep } from 'node:path'
import assert from 'node:assert/strict'
import { earlyScript, prepare } from './arranque/prepara.mjs'

const out = resolve('dist')
const html = await readFile(resolve(out, 'index.html'), 'utf8')
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
// Display the version of the open document, even if the server changes
// while the page is still running. Include the label in the release hash.
const edition = '<small id="edition">Local</small>'
assert(/^\d+\.\d+\.\d+$/.test(version) && html.includes(edition), 'Falta el identificador de versión')
// Los archivos de public/ conservan su nombre y el navegador los guarda una semana.
// La página lleva la huella de cada uno para pedir siempre el de su versión.
// Antes de tomarlas, el relieve se guarda en su forma corta.
const lists = await prepare(out)
const marks = {}
for (const path of (await readdir(out, { recursive: true })).sort()) {
  const name = path.replaceAll('\\', '/')
  if (/^(?:assets|fonts)\/|^sw\.js$|\.(html|json|txt)$/.test(name) || !(await stat(resolve(out, path))).isFile()) continue
  marks[name] = createHash('sha256').update(await readFile(resolve(out, path))).digest('hex').slice(0, 8)
}
const page = html.replace(edition, '<small id="edition">v' + version + '</small>')
  .replace(/(\s(?:src|href)=")\.\/([^"?#]+)"/g, (all, start, name) => marks[name] ? start + './' + name + '?v=' + marks[name] + '"' : all)
  .replace('</head>', () => '<script type="application/json" id="huellas">' + JSON.stringify(marks) + '</script>' + earlyScript(lists) + '</head>')
assert(page.includes('id="huellas"'), 'Faltan las huellas de los archivos')
await writeFile(resolve(out, 'index.html'), page)
const refs = [...html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi)]
  .map(([, ref]) => ref).filter(ref => !/^(?:data:|https?:|\/\/|#)/.test(ref))
assert(refs.some(ref => /\.m?js(?:[?#]|$)/.test(ref)), 'Falta el módulo JavaScript de producción')
for (const ref of refs) {
  const file = resolve(out, ref.split(/[?#]/)[0].replace(/^\//, ''))
  assert(file.startsWith(out + sep), 'Ruta ajena a dist: ' + ref)
  const info = await stat(file)
  assert(info.isFile() && info.size > 0, 'Recurso vacío: ' + ref)
}
// Lista para guardar el juego entero y jugar sin red (src/offline.ts).
const pack = { id: '', bytes: 0, files: [] }
const trace = createHash('sha256').update(page)
for (const path of (await readdir(out, { recursive: true })).sort()) {
  const name = path.replaceAll('\\', '/')
  const info = await stat(resolve(out, path))
  if (!info.isFile() || /^(?:index\.html|sw\.js|version\.json|sin-red\.json)$|\.txt$|\.map$/.test(name)) continue
  pack.files.push(marks[name] ? name + '?v=' + marks[name] : name)
  pack.bytes += info.size
  trace.update(name + '\0').update(await readFile(resolve(out, path)))
}
pack.id = trace.digest('hex').slice(0, 12)
await writeFile(resolve(out, 'sin-red.json'), JSON.stringify(pack) + '\n')
await copyFile('THREE-LICENSE.txt', resolve(out, 'THREE-LICENSE.txt'))
const files = await readdir(out, { recursive: true })
const hash = createHash('sha256')
for (const path of files.sort()) {
  if (path === 'version.json') continue
  assert(!/\.(blend[0-9]*|usdz)$/i.test(path), 'Escena de estudio en el juego: ' + path)
  assert(!/(^|[\\/])(?:\.env(?:\..*)?|\.git|node_modules|AGENTS\.md|PROYECTO\.md)(?:[\\/]|$)/i.test(path),
    'Se ha colado un archivo privado en dist: ' + path)
  const file = resolve(out, path)
  if ((await stat(file)).isFile()) {
    hash.update(path.replaceAll('\\', '/') + '\0').update(await readFile(file))
  }
}
const build = hash.digest('hex').slice(0, 12)
await writeFile(resolve(out, 'version.json'), JSON.stringify({ version, build }) + '\n')
console.log('Compilación estática verificada · ' + version + ' · ' + build)
