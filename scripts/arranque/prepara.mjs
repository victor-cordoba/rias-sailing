// Lo que se descarga antes de jugar: el relieve en su forma corta y una lista,
// para cada mapa, de lo que la página puede pedir a la vez que el programa.
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { bundle, bundleText, repack, repackStrip } from './relieve.mjs'

/** La ría de Vigo: primero la base y después sus detalles, en este orden. */
export const home = ['vigo', 'harbours', 'cies', 'alcabre', 'toralla', 'baiona', 'cabos']
/** Mapas de fuera con una carpeta en geodata/. */
export const maps = ['creus', 'eivissa', 'brava', 'bravasur', 'maresme', 'barcelona', 'garraf', 'daurada', 'dauradasur', 'delta']
/** Las telas y maderas que `makeScene` espera en cualquier mapa. */
const cloth = ['veneer', 'polyester', 'weave', 'satin'].map(n => 'j80/' + n + '.webp')

export async function prepare(out) {
  const geodata = resolve(out, 'geodata'), lists = {}
  let before = 0, after = 0
  const swap = async (path, short) => {
    const old = await readFile(path)
    before += old.length
    after += short.length
    await writeFile(path, short)
  }
  for (const id of ['', ...maps]) {
    const folder = resolve(geodata, id), list = []
    for (const name of (await readdir(folder)).sort()) {
      if (!name.endsWith('.bin')) continue
      const path = resolve(folder, name), file = await readFile(path), short = repack(file) ?? repackStrip(file)
      if (!short) continue
      await swap(path, short)
      list.push('geodata/' + (id && id + '/') + name)
    }
    lists[id || 'rias'] = list
  }
  for (const id of maps) {
    const name = 'geodata/' + id + '/finos.bin', text = await readFile(resolve(geodata, id, 'finos.txt'), 'utf8')
    await writeFile(resolve(out, name), bundleText(text))
    lists[id].push(name, 'geodata/' + id + '/mapa.webp', 'geodata/' + id + '/fondo.webp', ...cloth)
    // El agua turbia de los puertos, en los mapas que la llevan.
    if ((await readdir(resolve(geodata, id))).includes('turbia.png')) lists[id].push('geodata/' + id + '/turbia.png')
  }
  const sheets = []
  for (const name of home) {
    for (const t of (await readFile(resolve('src', name + '.b64'), 'utf8')).trim().split(/\s+/)) {
      const file = Buffer.from(t, 'base64')
      sheets.push(repack(file) ?? file)
    }
  }
  await writeFile(resolve(geodata, 'ria.bin'), bundle(sheets))
  lists.rias.push('geodata/ria.bin', ...['ria', 'norte', 'muros', 'poniente', 'fondo'].map(n => 'geodata/' + n + '.webp'), ...cloth)
  const assets = await readdir(resolve(out, 'assets')), far = assets.find(n => /^far-map-[\w-]+\.js$/.test(n))
  if (!far) throw Error('Falta el programa de los mapas de fuera')
  lists.far = './assets/' + far
  console.log('Relieve · ' + (before / 1e6).toFixed(1) + ' a ' + (after / 1e6).toFixed(1) + ' MB')
  return lists
}

// Va dentro de la página, detrás de las huellas. Elige el mapa como world.ts y
// pide su relieve en cuanto el programa ha llegado, sin esperar a que arranque.
// Antes no: se repartirían la línea y el programa llegaría el último.
function early(lists, marks) {
  let id = new URLSearchParams(location.search).get('mapa'), begun = false
  if (!lists[id] && !location.search) try { id = localStorage.getItem('ria-mapa') } catch {}
  const ask = (rel, href, as) => {
    const link = document.createElement('link')
    link.rel = rel
    if (as) link.as = as
    link.crossOrigin = ''
    link.href = href
    return link
  }
  const go = () => {
    if (begun) return
    begun = true
    for (const name of lists[id] || lists.rias)
      document.head.append(ask('preload', './' + name + (marks[name] ? '?v=' + marks[name] : ''), /(webp|png)$/.test(name) ? 'image' : 'fetch'))
  }
  const main = ask('modulepreload', document.querySelector('script[type=module][src]').src)
  if (!main.relList.supports('modulepreload')) return go()
  main.onload = main.onerror = go
  document.head.append(main)
  if (lists[id] && id !== 'rias') document.head.append(ask('modulepreload', lists.far))
}
export const earlyScript = lists => '<script>(' + early.toString().replace(/\n\s*/g, '\n') + ')(' + JSON.stringify(lists) +
  ',JSON.parse(document.getElementById("huellas").textContent))</script>'
