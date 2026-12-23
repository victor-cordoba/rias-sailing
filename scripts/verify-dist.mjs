// Hostinger only serves dist/. Verify and identify the artifact before switching traffic.
import { copyFile, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { resolve, sep } from 'node:path'
import assert from 'node:assert/strict'

const out = resolve('dist')
const html = await readFile(resolve(out, 'index.html'), 'utf8')
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
// Display the version of the open document, even if the server changes
// while the page is still running. Include the label in the release hash.
const edition = '<small id="edition">Local</small>'
assert(/^\d+\.\d+\.\d+$/.test(version) && html.includes(edition), 'Falta el identificador de versión')
await writeFile(resolve(out, 'index.html'), html.replace(edition, '<small id="edition">v' + version + '</small>'))
const refs = [...html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi)]
  .map(([, ref]) => ref).filter(ref => !/^(?:data:|https?:|\/\/|#)/.test(ref))
assert(refs.some(ref => /\.m?js(?:[?#]|$)/.test(ref)), 'Falta el módulo JavaScript de producción')
for (const ref of refs) {
  const file = resolve(out, ref.split(/[?#]/)[0].replace(/^\//, ''))
  assert(file.startsWith(out + sep), 'Ruta ajena a dist: ' + ref)
  const info = await stat(file)
  assert(info.isFile() && info.size > 0, 'Recurso vacío: ' + ref)
}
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
