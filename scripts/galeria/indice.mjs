// Escribe docs/galeria/README.md con las fotos que hay en la carpeta, en el
// orden y con los pies de tomas.json y pantallas.json. Una foto que falta no sale.
//   node scripts/galeria/indice.mjs
import {readFile,writeFile,access} from 'node:fs/promises'
const here=new URL('../../docs/galeria/',import.meta.url)
const read=async name=>JSON.parse(await readFile(new URL(name,here),'utf8'))
const shots={...await read('tomas.json'),...await read('pantallas.json')}
// nota.md, si existe, sale bajo la cabecera: sirve para avisar de lo que aún no está publicado.
const note=await readFile(new URL('nota.md',here),'utf8').then(t=>'\n'+t.trim()+'\n',()=>'')
const order=['Tripulación','Velas','Spinnakers','La ría','Mapas nuevos','Encuentros','Baiona','Cíes','De noche','Cielos y tormenta','Regata','Fariña Express','Pantallas','Detalles','Pirata Fracasado']
const groups=new Map(order.map(name=>[name,[]]))
const missing=[]
for(const [name,shot] of Object.entries(shots)){
  try{await access(new URL(name+'.jpg',here))}catch{missing.push(name);continue}
  if(!groups.has(shot.grupo))groups.set(shot.grupo,[])
  groups.get(shot.grupo).push([name,shot])
}
// GitHub conserva las tildes en las anclas de los títulos.
const anchor=name=>name.toLowerCase().replace(/[^\p{L}\p{N} -]/gu,'').replace(/ /g,'-')
const full=[...groups].filter(([,list])=>list.length)
let text=`# Galería

Las mejores fotos de **O Capitán do Carallo**, sacadas del propio juego: ${full.reduce((n,[,l])=>n+l.length,0)} imágenes. Pulsa una foto para verla en grande.
${note}
${full.map(([name])=>`[${name}](#${anchor(name)})`).join(' · ')}
`
for(const [name,list] of full){
  text+=`\n## ${name}\n\n`
  const pending=list.find(([,s])=>s.pendiente)?.[1].pendiente
  if(pending)text+=`> ${pending}.\n\n`
  text+='<table>\n'
  for(let i=0;i<list.length;i+=2){
    text+='<tr>\n'
    for(const [file,shot] of list.slice(i,i+2))
      text+=`<td width="50%"><a href="${file}.jpg"><img src="${file}.jpg" alt="${shot.pie}"></a><br><sub>${shot.pie}</sub></td>\n`
    text+='</tr>\n'
  }
  text+='</table>\n'
}
text+=`
## Cómo se hacen

Son capturas del juego con WebGL 2 por software, en calidad Cine y a 1600 × 900. No miden fluidez. Cada foto se repite con el mismo nombre en cada versión:

1. \`npx vite --host 127.0.0.1 --port 5191 --strictPort\`
2. \`node scripts/galeria/fotos.mjs\` hace las tomas con cámara libre de [tomas.json](tomas.json). Con nombres detrás, solo esas.
3. \`node scripts/galeria/juego.mjs\` hace las pantallas del juego de [pantallas.json](pantallas.json): inicio, selector y Fariña Express.
4. Las de «Mapas nuevos» salen de \`scripts/mapas/vistas.mjs\`, con las cámaras guardadas en [mapas.json](mapas.json).
5. Pon al día [nota.md](nota.md) o bórrala si ya no hace falta.
6. Mira cada foto antes de guardarla y, al terminar, \`node scripts/galeria/indice.mjs\` vuelve a escribir esta página.

Una foto nueva es una entrada nueva en \`tomas.json\`: salida o posición, barco, patrón, rumbo, viento, luz y cámara. Las claves están explicadas en [TOMAS.md](TOMAS.md).
`
await writeFile(new URL('README.md',here),text)
console.log(full.map(([n,l])=>n+' '+l.length).join(' · '))
if(missing.length)console.log('Sin foto: '+missing.join(', '))
