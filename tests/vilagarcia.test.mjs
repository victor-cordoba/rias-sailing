import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sheetField} from '../src/height-field.ts'
import {norte} from '../src/sheets.ts'
import {armour,moles,pontoons,quays,shelter,vilagarcia} from '../src/norte/vilagarcia.ts'

const buffer=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const {height}=await sheetField(await buffer(norte.relief),await Promise.all(norte.patches.map(buffer)))

// The brushes of port.ts, reduced to what they leave behind.
function build(){
  const solids=[],drawn=[]
  const area=(x0,z0,a,floating=false)=>{
    const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>({x:x0+u*c+v*s,z:z0-u*s+v*c})
    const solid=(u,v,w,d)=>solids.push({...at(u,v),a,w,d})
    return {moor:(_role,d,tone,y=.3)=>drawn.push([x0,y,z0,d*.3,1,d,tone,'hull',floating]),at,solid,put:(tint,u,y,v,w,h,d,kind='box')=>drawn.push([at(u,v).x,y,at(u,v).z,w,h,d,tint,kind,floating]),
      quay:(u,v,w,d)=>solid(u,v,w,d),slope:(tint,...n)=>drawn.push(n),beam:(tint,p,q,w)=>drawn.push([...p,...q,w]),facing:()=>{}}
  }
  vilagarcia.works(area,height)
  const inside=(x,z,gap=0)=>solids.some(o=>{
    const c=Math.cos(o.a),s=Math.sin(o.a),u=(x-o.x)*c-(z-o.z)*s,v=(x-o.x)*s+(z-o.z)*c
    return Math.abs(u)<=o.w/2+gap&&Math.abs(v)<=o.d/2+gap
  })
  return {solids,drawn,inside}
}
const one=build()
const along=(line,step=4)=>line.slice(1).flatMap(([bx,bz],i)=>{
  const [ax,az]=line[i],n=Math.ceil(Math.hypot(bx-ax,bz-az)/step)
  return Array.from({length:n+1},(_,k)=>[ax+(bx-ax)*k/n,az+(bz-az)*k/n])
})

test('Vilagarcía · las dos pasadas hacen lo mismo y todo son números',()=>{
  assert.deepEqual(build().drawn,one.drawn)
  for(const o of one.drawn)for(const n of o)if(typeof n==='number')assert.ok(Number.isFinite(n))
  for(const o of one.drawn)if(typeof o[7]==='string')assert.ok(o[3]>0&&o[4]>0&&o[5]>0)
})
test('Vilagarcía · muelles, espigones, pantalanes y escolleras frenan el barco',()=>{
  for(const q of quays)for(const [x,z] of along(q.line))assert.ok(one.inside(x,z,.1),x+','+z)
  for(const m of moles)for(const [x,z] of along(m.line))assert.ok(one.inside(x,z,.1),x+','+z)
  for(const p of pontoons)for(const [x,z] of along(p.line))assert.ok(one.inside(x,z,.1),x+','+z)
  for(const line of armour)for(const [x,z] of along(line))assert.ok(one.inside(x,z,.1),x+','+z)
})
test('Vilagarcía · se entra en los puertos y las salidas quedan libres',()=>{
  const start=vilagarcia.starts[0],cell=8,key=(i,j)=>i+','+j
  const free=(x,z)=>height(x,z)===0&&!one.inside(x,z,4)
  for(const s of vilagarcia.starts)for(let a=0;a<6.3;a+=.5)assert.ok(free(s.x+30*Math.cos(a),s.z+30*Math.sin(a)),s.name)
  const queue=[[Math.round(start.x/cell),Math.round(start.z/cell)]],seen=new Set([key(...queue[0])])
  for(const [i,j] of queue)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const u=i+a,v=j+b,x=u*cell,z=v*cell
    if(seen.has(key(u,v))||x<-5500||x>-3200||z<-41500||z>-38100||!free(x,z))continue
    seen.add(key(u,v))
    queue.push([u,v])
  }
  for(const [name,x,z] of [['dársena comercial',-4250,-39230],['dársena este',-3700,-39050],['puerto deportivo',-3430,-39650],['dársena interior',-3480,-39320],['Vilaxoán',-5130,-38470],['Carril',-4220,-41230]])
    assert.ok(seen.has(key(Math.round(x/cell),Math.round(z/cell))),name)
})
test('Cortegada · el bosque no se sale de la isla',()=>{
  assert.ok(shelter(-4650,-41600)>100)
  assert.ok(shelter(-4200,-41300)<0)
  const trees=one.drawn.filter(o=>o[7]==='tree'&&o[0]<-4120)
  assert.ok(trees.length>1500)
  for(const [x,,z] of trees)assert.ok(height(x,z)>1)
})
