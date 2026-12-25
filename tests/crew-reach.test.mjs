import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {crewSolver,parseBody} from '../src/crew-body.ts'
import {stances} from '../src/castaways.ts'
import {build} from '../src/crew-greet.ts'
import {skipperPose} from '../src/skipper.ts'
import {start} from '../src/sim.ts'
import {buildTender} from '../src/tender.ts'

const load=name=>{
  const file=readFileSync(new URL('../public/tripulacion/'+name,import.meta.url))
  return file.buffer.slice(file.byteOffset,file.byteOffset+file.length)
}
const minus=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],length=a=>Math.hypot(...a),unit=a=>a.map(x=>x/length(a))
const angle=c=>Math.acos(Math.max(-1,Math.min(1,c)))

// One arm as the bones leave it: where shoulder, elbow and wrist are and how
// far each joint is from what an arm does.
function arm(header,m,side){
  const end=side?'.R':'.L',axes=name=>{const o=header.bones.indexOf(name)*16;return [[m[o],m[o+1],m[o+2]],[m[o+4],m[o+5],m[o+6]],[m[o+8],m[o+9],m[o+10]],[m[o+12],m[o+13],m[o+14]]]}
  const joint=name=>header.joints[name+end]
  const place=(bone,name)=>{const a=axes(bone+end),v=joint(name);return [0,1,2].map(k=>a[0][k]*v[0]+a[1][k]*v[1]+a[2][k]*v[2]+a[3][k])}
  const between=(a,b)=>{let trace=0;for(let c=0;c<3;c++)trace+=dot(a[c],b[c]);return angle((trace-1)/2)}
  const shoulder=place('ua1','ua1'),elbow=place('fa1','fa1'),wrist=place('hand','hand'),chest=axes('chest'),hand=axes('hand'+end)
  const bones=length(minus(joint('fa1'),joint('ua1')))+length(minus(joint('hand'),joint('fa1')))
  return {wrist,hand,stretch:(length(minus(elbow,shoulder))+length(minus(wrist,elbow)))/bones,
    behind:dot(unit(minus(elbow,shoulder)),chest[2]),twist:between(axes('ua1'+end),axes('ua2'+end)),roll:between(axes('fa1'+end),hand)}
}

test('a las tres no se les estira el brazo para llegar a la rueda, la caña o la escota',()=>{
  for(const id of ['ventas','bubba','sobrina']){
    const header=parseBody(load(id+'.bin')).header,solver=crewSolver(header)
    for(const boat of ['oceanis','j80','ilca'])for(const post of [-1,1]){
      const s=start(boat);s.post=post
      for(let n=0;n<=60;n++){
        s.time=n/30
        const pose=skipperPose(s,.9*Math.sin(n/60*2*Math.PI)),m=solver.solve(pose.frames,pose.shafts??[],boat==='oceanis')
        for(const side of [0,1]){
          const stretch=arm(header,m,side).stretch
          assert.ok(stretch<1.04,`${id} en ${boat}, mano ${side}, caña ${n}: brazo estirado ${stretch.toFixed(2)} veces`)
        }
      }
    }
  }
})

test('en la hinchable nadie señala por detrás de la espalda ni gira la mano sobre el antebrazo',()=>{
  const {pins}=buildTender()
  for(const [seat,id,span] of [['stern','ventas',5.4],['bow','sobrina',3],['oars','bubba',6]]){
    const header=parseBody(load(id+'.bin')).header,solver=crewSolver(header),b=build(header.joints,header.box[0][1])
    const last=[]
    for(let n=0;n<=span*60;n++){
      const pose=stances[seat](b,n/60,pins),m=solver.solve(pose.frames,pose.shafts)
      for(const side of [0,1]){
        const a=arm(header,m,side),where=`${id}, mano ${side}, t=${(n/60).toFixed(2)}`
        assert.ok(a.stretch<1.04,`${where}: brazo estirado ${a.stretch.toFixed(2)} veces`)
        assert.ok(a.behind<.5,`${where}: el codo va ${a.behind.toFixed(2)} por detrás de la espalda`)
        assert.ok(a.twist<1.15,`${where}: el hombro tuerce ${a.twist.toFixed(2)} rad`)
        assert.ok(a.roll<1.6,`${where}: la mano gira ${a.roll.toFixed(2)} rad sobre el antebrazo`)
        if(last[side]){
          let trace=0
          for(let c=0;c<3;c++)trace+=dot(last[side].hand[c],a.hand[c])
          assert.ok(angle((trace-1)/2)<.25,`${where}: la mano salta ${angle((trace-1)/2).toFixed(2)} rad en un fotograma`)
          assert.ok(length(minus(a.wrist,last[side].wrist))*60<3.6,`${where}: la mano va a ${(length(minus(a.wrist,last[side].wrist))*60).toFixed(1)} m/s`)
        }
        last[side]=a
      }
    }
  }
})
