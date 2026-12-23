import {readFileSync,writeFileSync} from 'fs'
// Uso: node --experimental-strip-types posturas.mjs <carpeta> [id…]. Las matrices de los huesos en las
// posturas a bordo del ILCA, el Cat 16 y el J/80, para capas.py.
const R=new URL('../../',import.meta.url).pathname,[out,...ids]=process.argv.slice(2)
const {crewSolver,parseBody}=await import(R+'src/crew-body.ts')
const {catPose}=await import(R+'src/cat-pose.ts'),{dinghyPose}=await import(R+'src/ilca-pose.ts'),{start}=await import(R+'src/sim.ts')
const sk=await import(R+'src/skipper.ts')
const all=[]
for(const side of [-1,1]){
 for(const heel of [0,6,12,18,24])for(const helm of [-.5,0,.5])all.push(['ilca'+side+' '+heel+' '+helm,()=>dinghyPose({time:3,heel:heel*-side,boom:-25*side},helm).frames])
 for(const cs of [1,.5,0])for(const wire of [0,1,2])for(const st of [true,false]){if(cs<1&&wire)continue
  all.push(['cat'+side+' '+cs+' '+wire+st,()=>catPose(Object.assign(start('cat16'),{crewSide:side*cs,settle:0,wire,boom:-20*side,time:3,heel:-8*side}),0,st).frames])}
 for(const heel of [0,12,22])for(const helm of [-.6,0,.6])all.push(['j80'+side+' '+heel+' '+helm,()=>sk.skipperPose(Object.assign(start('j80'),{boom:-25*side,heel:-heel*side,time:3}),helm).frames])
}
for(const id of ids.length?ids:['gabi','infiesta','patoso','nemo','capitan']){
 const f=readFileSync(R+'public/tripulacion/'+id+'.bin'),{header}=parseBody(f.buffer.slice(f.byteOffset,f.byteOffset+f.length))
 const list=[]
 for(const [n,g] of all){const {matrices,solve}=crewSolver(header);solve(g());list.push([n,[...matrices]])}
 writeFileSync(out+'/posturas-'+id+'.json',JSON.stringify(list))
}
