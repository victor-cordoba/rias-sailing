// Time only CPU lookup on a frozen grid. No renderer, tide or frame limit.
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'

const root=process.env.BORDA_ROOT||process.cwd()
const {waterGrid}=await import(pathToFileURL(join(root,'src/water-grid.ts')).href)
const {pos,surfaceY}=waterGrid()
for(let i=0;i<pos.count;i++)pos.setY(i,.05*Math.sin(i*.93))
const n=4096,queries=64*n
const x=Float32Array.from({length:n},(_,i)=>6*Math.sin(.132*i)*Math.cos(i*.19))
const z=Float32Array.from({length:n},(_,i)=>6*Math.sin(-.5787*i))
const times=[]
let sum=0
for(let batch=0;batch<12;batch++){
  const start=process.cpuUsage()
  sum=0
  for(let i=0;i<queries;i++)sum+=surfaceY(x[i%n],z[i%n])
  const {user,system}=process.cpuUsage(start)
  if(batch>=3)times.push((user+system)/1000)
}
times.sort((a,b)=>a-b)
console.log({node:process.version,queries,sum,cpuMs:times[4],times})
