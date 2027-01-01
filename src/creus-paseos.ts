import {made,type Kit,type P2,type P3} from './cadaques-kit.ts'

// The waterfronts of Portbou and Cerbère: sea walls, the long arches that hold
// the station over the town and the road that climbs the cliff on pillars.
// Lines read on the aerial photographs, shapes on photographs from the water.
type Height=(x:number,z:number)=>number
type Row={x:number,z:number,nx:number,nz:number,run:number}
/** Sea walls, walked with the sea on the right hand. */
export const walls={
  portbou:[[-10088.6,-15748.6],[-10093.6,-15740],[-10102,-15731.4],[-10120,-15735.7],[-10138.6,-15740.7],[-10149.3,-15745],[-10164.3,-15748.3],[-10190,-15757],[-10210,-15777],[-10228.6,-15799.3],[-10246,-15822],[-10258,-15846],[-10267,-15868]] as P2[],
  cerbere:[[-9801,-17338],[-9809.5,-17352],[-9814.5,-17379],[-9814,-17419],[-9808,-17452],[-9796,-17478],[-9789,-17490]] as P2[],
  harbour:[[-9756,-17488],[-9748.9,-17481],[-9731,-17476.7],[-9707.8,-17475.6],[-9691,-17471],[-9676.7,-17474.4],[-9640,-17491]] as P2[]
}
/** Concrete quay round the point, where the boats of Portbou land. */
export const quay:P2[]=[[-10088.6,-15748.6],[-10093.3,-15778.6],[-10098.9,-15777.9],[-10094.6,-15791.4],[-10083.6,-15813.6],[-10031.4,-15817.9],[-10000,-15812.9],[-10000,-15795.7],[-10018.6,-15805.7],[-10044.3,-15808.6],[-10070,-15806.4],[-10081.4,-15800],[-10087.4,-15787],[-10081.4,-15765.7],[-10080.7,-15748.6]]
/** Edge of the station of Cerbère over the town, from west to east. */
export const arches:P2[]=[[-9950,-17401],[-9916.7,-17424.4],[-9883,-17446.7],[-9861,-17464.4],[-9841,-17480],[-9816.7,-17502],[-9799,-17531]]
/** Road to France over the harbour: x, z and height of the tarmac. */
export const climb:P3[]=[[-9784,6.2,-17510],[-9771,6.6,-17507],[-9760,7.3,-17499],[-9743,8.9,-17493],[-9723,10.7,-17489],[-9706,12.3,-17488],[-9689,13.6,-17492],[-9672,14.8,-17503],[-9660,15.3,-17520],[-9653,15.8,-17545],[-9650,17.2,-17568],[-9643,20.2,-17598]]

/** Points every `pitch` metres with the direction to the sea, on the left. */
export function walk(line:readonly P2[],pitch:number):Row[]{
  const out:Row[]=[]
  let run=0
  line.forEach((a,i)=>{
    const b=line[i+1]
    if(!b){out.push({x:a[0],z:a[1],nx:0,nz:0,run});return}
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/pitch))
    for(let k=0;k<n;k++)out.push({x:a[0]+(b[0]-a[0])*k/n,z:a[1]+(b[1]-a[1])*k/n,nx:0,nz:0,run:run+l*k/n})
    run+=l
  })
  out.forEach((p,i)=>{const a=out[Math.max(0,i-1)],b=out[Math.min(out.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;p.nx=(b.z-a.z)/l;p.nz=-(b.x-a.x)/l})
  return out
}
const at=(p:Row,u:number,y:number):P3=>[p.x+p.nx*u,y,p.z+p.nz*u]

function seaWall(kit:Kit,line:readonly P2[],height:Height,top:number,deep:number,colour:number,posts:number){
  const back=[...line].reverse(),rows=walk(back,3)
  rows.forEach((s,i)=>{
    if(!i)return
    const r=rows[i-1],n:P3=[r.nx+s.nx,0,r.nz+s.nz],l=s.run-r.run
    kit.face([at(r,.35,0),at(s,.35,0),at(s,0,top),at(r,0,top)],n,colour,made.plaster,[[r.run,0],[s.run,0],[s.run,top],[r.run,top]])
    kit.face([at(r,.16,top-.28),at(s,.16,top-.28),at(s,.16,top),at(r,.16,top)],n,0xdedad0,made.plaster,[[0,0],[l,0],[l,.3],[0,.3]])
    // Pavement that follows the ground wherever it is higher than the wall.
    const y=(q:Row,u:number)=>{const [x,,z]=at(q,u,0);return Math.max(top,Math.min(top+1.6,(height(x,z)||0)+.07))}
    let a=.16
    for(const b of [-deep*.5,-deep]){
      const q=[at(r,a,a>0?top:y(r,a)),at(s,a,a>0?top:y(s,a)),at(s,b,y(s,b)),at(r,b,y(r,b))]
      kit.face([q[0],q[1],q[2]],[0,1,0],0xb5ada0,made.paving,[[0,0],[1,0],[1,1]]);kit.face([q[0],q[2],q[3]],[0,1,0],0xb5ada0,made.paving,[[0,0],[1,1],[0,1]])
      a=b
    }
  })
  // White bollards with a ball on top, joined by a low rail.
  if(posts)for(const p of walk(back,posts)){
    const [x,,z]=at(p,-.2,0)
    kit.box(x,top,z,.2,.85,.2,-p.nz,p.nx,0xf0eee6,made.plaster,true)
    kit.drum(x,z,[[.1,top+.85],[.23,top+1],[.23,top+1.15],[.02,top+1.3]],8,0,0xf0eee6,made.plaster)
  }
}

export function waterfronts(height:Height):{x:number,z:number,fill:(kit:Kit)=>void}[]{
  return [{x:-10180,z:-15780,fill:kit=>seaWall(kit,walls.portbou,height,3.3,7,0xa9a59b,4.2)},
  {x:-10070,z:-15790,fill:kit=>{
    kit.face(quay.map(([x,z]):P3=>[x,1.9,z]),[0,1,0],0xbdb7ab,made.paving,quay)
    quay.forEach((a,i)=>{
      const b=quay[(i+1)%quay.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])
      kit.face([[a[0],-2,a[1]],[b[0],-2,b[1]],[b[0],1.9,b[1]],[a[0],1.9,a[1]]],[b[1]-a[1],0,a[0]-b[0]],0x9d988d,made.plaster,[[0,-2],[l,-2],[l,1.9],[0,1.9]])
    })
  }},
  {x:-9800,z:-17420,fill:kit=>{
    seaWall(kit,walls.cerbere,height,4,8,0xc8dbe6,0);seaWall(kit,walls.harbour,height,2.2,5,0xaaa499,0)
    // Blind arches of dark brick under the sidings of the station.
    const top=22.9,rows=walk(arches,9)
    rows.forEach((s,i)=>{
      if(!i)return
      const r=rows[i-1],nx=-(r.nx+s.nx)/2,nz=-(r.nz+s.nz)/2,out=(q:Row,u:number,y:number):P3=>[q.x-q.nx*u,y,q.z-q.nz*u],n:P3=[nx,0,nz]
      const foot=(q:Row)=>(height(q.x-q.nx*7,q.z-q.nz*7)||4)-2
      kit.face([out(r,4,foot(r)),out(s,4,foot(s)),out(s,3.4,top-.5),out(r,3.4,top-.5)],n,0x705a4b,made.stone,[[r.run,0],[s.run,0],[s.run,top],[r.run,top]])
      kit.face([out(r,3.8,top-.5),out(s,3.8,top-.5),out(s,3.8,top+.5),out(r,3.8,top+.5)],n,0x8b7f70,made.plaster,[[0,0],[9,0],[9,1],[0,1]])
      kit.face([out(r,3.8,top+.5),out(s,3.8,top+.5),out(s,-5,top-.9),out(r,-5,top-.9)],[0,1,0],0x8b8275,made.paving,[[0,0],[9,0],[9,8],[0,8]])
      const x=(r.x+s.x)/2,z=(r.z+s.z)/2,low=(foot(r)+foot(s))/2+2.2,h=Math.min(8.2,top-1.6-low)
      if(h>3)kit.opening(x+nx*4.1,top-1.5-h,z+nz*4.1,[nx,nz],3.5,h,0x836c5a,made.arch,.02,false)
    })
  }},
  {x:-9700,z:-17510,fill:kit=>{
    const rows=walk(climb.map(([x,,z]):P2=>[x,z]),4),runs=walk(climb.map(([x,,z]):P2=>[x,z]),1e4)
    const rise=(run:number)=>{let i=1;while(i<runs.length-1&&runs[i].run<run)i++;const a=runs[i-1],b=runs[i],k=Math.min(1,(run-a.run)/(b.run-a.run));return climb[i-1][1]+(climb[i][1]-climb[i-1][1])*k+.35}
    // The sea is on the right hand here.
    const side=(q:Row,u:number,y:number):P3=>[q.x-q.nx*u,y,q.z-q.nz*u],wide=5.2
    rows.forEach((s,i)=>{
      const y=rise(s.run)
      if(i%2===0){
        const [x,,z]=side(s,wide-1.1,0),g=(height(x,z)||0)-1
        if(y-g>2.6)kit.box(x,g,z,.32,y-.9-g,.45,-s.nz,s.nx,0xa8a295,made.plaster)
        const [a,,b]=side(s,wide-.1,0)
        kit.box(a,y,b,.1,1,.1,-s.nz,s.nx,0xd9d6cc,made.plaster,true)
      }
      if(!i)return
      const r=rows[i-1],v=rise(r.run),n:P3=[-(r.nx+s.nx),0,-(r.nz+s.nz)],l=s.run-r.run
      for(const [u,d] of [[wide,1],[-wide,-1]])kit.face([side(r,u,v-1),side(s,u,y-1),side(s,u,y+.12),side(r,u,v+.12)],[n[0]*d,0,n[2]*d],0xb9b3a6,made.plaster,[[r.run,0],[s.run,0],[s.run,1],[r.run,1]])
      kit.face([side(r,-wide,v),side(s,-wide,y),side(s,wide,y),side(r,wide,v)],[0,1,0],0x6f6f6e,made.paving,[[0,0],[l,0],[l,9],[0,9]])
      kit.face([side(r,-wide,v-1),side(s,-wide,y-1),side(s,wide,y-1),side(r,wide,v-1)],[0,-1,0],0x8a857a,made.plaster,[[0,0],[l,0],[l,9],[0,9]])
      for(const e of [.55,1])kit.face([side(r,wide-.1,v+e-.06),side(s,wide-.1,y+e-.06),side(s,wide-.1,y+e),side(r,wide-.1,v+e)],n,0xdcdad2,made.plaster,[[0,0],[l,0],[l,.1],[0,.1]],true)
    })
  }}]
}
