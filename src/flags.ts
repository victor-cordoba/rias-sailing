import * as T from 'three/webgpu'
import {attribute,float,positionGeometry,sin,texture,uniform,uv,varying,vec2,vec3} from 'three/tsl'
import {nightfall} from './daylight.ts'

// Cloth that flies with the wind of the game, and the sheet of flags it is
// cut from. Drawn here in flat colours, without arms or seals: scenery, not
// a record of what is hoisted each day.
/** Direction the air moves to, in x and z, and the game clock. */
export const breeze=uniform(new T.Vector2(0,1)),clock=uniform(0)

const columns=8,rows=5,w=128,h=84
type Draw={
  box:(c:string,x:number,y:number,a:number,b:number)=>void
  path:(c:string,...q:number[])=>void
  disc:(c:string,x:number,y:number,r:number)=>void
  star:(c:string,x:number,y:number,r:number)=>void
}
const across=(...c:string[])=>(d:Draw)=>c.forEach((k,i)=>d.box(k,0,i/c.length,1,1/c.length))
const upright=(...c:string[])=>(d:Draw)=>c.forEach((k,i)=>d.box(k,i/c.length,0,1/c.length,1))
const also=(base:(d:Draw)=>void,more:(d:Draw)=>void)=>(d:Draw)=>{base(d);more(d)}
const sky='#74acdf',navy='#1b3f94',red='#cf1f2e',gold='#f6c915',green='#12804a',white='#f4f4ef',blue='#2456b4'
const wedge=(c:string)=>(d:Draw)=>d.path(c,0,0,.42,.5,0,1)
const quarters=(a:string,b:string,c:string,e:string)=>(d:Draw)=>{d.box(a,0,0,.5,.5);d.box(b,.5,0,.5,.5);d.box(c,0,.5,.5,.5);d.box(e,.5,.5,.5,.5)}

/** Every flag of the sheet, by name. Coordinates run from 0 to 1. */
const sheet:Record<string,(d:Draw)=>void>={
  galicia:d=>{d.box(white,0,0,1,1);d.path('#4f9fd6',0,0,.18,0,1,.83,1,1,.82,1,0,.17)},
  espana:d=>{across('#b3121d','#f2b705','#f2b705','#b3121d')(d);d.box('#9b2a1c',.23,.37,.12,.26)},
  europa:d=>{d.box('#133a94',0,0,1,1);for(let i=0;i<12;i++)d.star('#f7cf1b',.5+.2*Math.sin(i*Math.PI/6),.5-.3*Math.cos(i*Math.PI/6),.045)},
  baiona:d=>{d.box('#b81f2b',0,0,1,1);d.path('#1c4fa1',0,0,1,0,.5,.5);d.path('#1c4fa1',0,1,1,1,.5,.5)},
  portugal:d=>{d.box('#c8102e',0,0,1,1);d.box('#0b6b3a',0,0,.4,1);d.disc(gold,.4,.5,.15)},
  argentina:also(across(sky,white,sky),d=>d.disc('#f0b323',.5,.5,.09)),
  bolivia:across('#d52b1e','#f9e300','#007934'),
  brasil:d=>{d.box('#139b48',0,0,1,1);d.path('#fedf00',.5,.1,.92,.5,.5,.9,.08,.5);d.disc('#1f3a93',.5,.5,.2)},
  chile:d=>{d.box(white,0,0,1,.5);d.box('#d52b1e',0,.5,1,.5);d.box('#0039a6',0,0,.34,.5);d.star(white,.17,.25,.1)},
  colombia:across('#fcd116','#fcd116','#003893','#ce1126'),
  'costa rica':across('#002b7f',white,'#ce1126','#ce1126',white,'#002b7f'),
  cuba:also(across('#002a8f',white,'#002a8f',white,'#002a8f'),d=>{wedge('#cf142b')(d);d.star(white,.14,.5,.08)}),
  dominicana:d=>{quarters('#002d62','#ce1126','#ce1126','#002d62')(d);d.box(white,.42,0,.16,1);d.box(white,0,.38,1,.24)},
  ecuador:also(across('#ffdd00','#ffdd00','#034ea2','#ed1c24'),d=>d.disc('#8a6a3a',.5,.5,.1)),
  'el salvador':also(across('#0f47af',white,'#0f47af'),d=>d.disc('#c9a227',.5,.5,.07)),
  guatemala:also(upright('#4997d0',white,'#4997d0'),d=>d.disc('#5f8f4d',.5,.5,.08)),
  honduras:also(across('#00bce4',white,'#00bce4'),d=>{for(const [x,y] of [[.5,.5],[.4,.42],[.6,.42],[.4,.58],[.6,.58]])d.star('#00bce4',x,y,.035)}),
  mexico:also(upright('#006847',white,'#ce1126'),d=>d.disc('#8a5a2b',.5,.5,.09)),
  nicaragua:also(across('#0067c6',white,'#0067c6'),d=>d.path('#c9a227',.5,.4,.57,.6,.43,.6)),
  panama:d=>{quarters(white,'#d21034','#005293',white)(d);d.star('#005293',.25,.25,.1);d.star('#d21034',.75,.75,.1)},
  paraguay:also(across('#d52b1e',white,'#0038a8'),d=>d.disc('#c9a227',.5,.5,.06)),
  peru:upright('#d91023',white,'#d91023'),
  'puerto rico':also(across('#ed0000',white,'#ed0000',white,'#ed0000'),d=>{wedge('#0050f0')(d);d.star(white,.14,.5,.08)}),
  uruguay:d=>{d.box(white,0,0,1,1);for(let i=0;i<4;i++)d.box('#0038a8',0,(2*i+1)/9,1,1/9);d.box(white,0,0,.34,5/9);d.disc('#fcd116',.17,.28,.1)},
  venezuela:also(across('#ffcc00','#00247d','#cf142b'),d=>{for(let i=0;i<7;i++)d.star(white,.5+.17*Math.sin((i-3)*.42),.62-.2*Math.cos((i-3)*.42),.028)}),
  'estados unidos':d=>{for(let i=0;i<13;i++)d.box(i%2?white:'#b22234',0,i/13,1,1/13);d.box('#3c3b6e',0,0,.42,7/13);for(let i=0;i<12;i++)d.disc(white,.06+i%4*.1,.09+Math.floor(i/4)*.18,.022)},
  // Pennant of the yacht club: red, with the cross on a white hoist.
  grimpola:d=>{d.path(red,0,.08,1,.5,0,.92);d.box(white,0,.2,.24,.6);d.box(red,.1,.27,.04,.46);d.box(red,.03,.45,.18,.1)},
  // International code of signals: C, D, H, J, K, N, O, T and U.
  charlie:across(blue,white,red,white,blue),
  delta:across(gold,blue,blue,gold),
  hotel:upright(white,red),
  juliet:across(blue,white,blue),
  kilo:upright(gold,blue),
  november:d=>{for(let i=0;i<16;i++)d.box((i+Math.floor(i/4))%2?white:blue,i%4/4,Math.floor(i/4)/4,.25,.25)},
  oscar:d=>{d.box(gold,0,0,1,1);d.path(red,0,0,1,0,1,1)},
  tango:upright(red,white,navy),
  uniform:quarters(red,white,white,red)
}
const names=Object.keys(sheet)
/** Place of a flag in the sheet, for the instances of {@link cloth}. */
export const flag=(name:string)=>{
  const i=names.indexOf(name)
  if(i<0)throw new Error('No such flag: '+name)
  return i
}
export const americas=['argentina','bolivia','brasil','chile','colombia','costa rica','cuba','dominicana','ecuador','el salvador','guatemala','honduras',
  'mexico','nicaragua','panama','paraguay','peru','puerto rico','uruguay','venezuela','estados unidos'].map(flag)
export const signals=['charlie','delta','hotel','juliet','kilo','november','oscar','tango','uniform'].map(flag)

function atlas(){
  if(typeof document==='undefined')return new T.Texture()
  const canvas=document.createElement('canvas')
  canvas.width=columns*w;canvas.height=rows*h
  const p=canvas.getContext('2d')!
  names.forEach((name,i)=>{
    const x0=i%columns*w,y0=Math.floor(i/columns)*h
    p.save();p.beginPath();p.rect(x0,y0,w,h);p.clip()
    const d:Draw={
      box:(c,x,y,a,b)=>{p.fillStyle=c;p.fillRect(x0+x*w,y0+y*h,a*w+.5,b*h+.5)},
      path:(c,...q)=>{p.fillStyle=c;p.beginPath();for(let k=0;k<q.length;k+=2)p.lineTo(x0+q[k]*w,y0+q[k+1]*h);p.fill()},
      disc:(c,x,y,r)=>{p.fillStyle=c;p.beginPath();p.arc(x0+x*w,y0+y*h,r*w,0,7);p.fill()},
      star:(c,x,y,r)=>{
        p.fillStyle=c;p.beginPath()
        for(let k=0;k<10;k++){const s=(k%2?.42:1)*r*w;p.lineTo(x0+x*w+s*Math.sin(k*Math.PI/5),y0+y*h-s*Math.cos(k*Math.PI/5))}
        p.fill()
      }
    }
    sheet[name](d)
    p.restore()
  })
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

export type Hoist={x:number,y:number,z:number,flag:number,size?:number,seed?:number}
/** One mesh for all the flags given. Each flies from its upper hoist corner. */
export function cloth(hoists:readonly Hoist[],name:string){
  // The fly runs along the wind in the shader; only the roots are instanced.
  const g=new T.PlaneGeometry(1,1,10,3).translate(.5,-.5,0)
  const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide,roughness:.9,alphaTest:.5}),root=attribute('root','vec4'),cut=attribute('cut','vec2')
  // The raw attribute: positionLocal already holds the displaced cloth.
  const u=positionGeometry.x,v=positionGeometry.y,air=vec2(breeze),strength=air.length().clamp(0,1),along=air.normalize(),size=cut.y
  const phase=clock.mul(5.2).add(root.w.mul(7.3)),wave=sin(u.mul(6.5).sub(phase).add(v.mul(1.4))).mul(.17).add(sin(u.mul(11).sub(phase.mul(1.7))).mul(.05)).mul(u)
  const reach=u.mul(2.9).mul(strength.mul(.45).add(.55)),drop=u.mul(u).mul(strength.oneMinus().mul(1.5).add(.16))
  m.positionNode=root.xyz.add(vec3(along.x.mul(reach).sub(along.y.mul(wave)),v.mul(1.9).sub(drop),along.y.mul(reach).add(along.x.mul(wave))).mul(size))
  const fold=varying(sin(u.mul(6.5).sub(phase).add(v.mul(1.4)).add(1.57)).mul(u).mul(.33))
  const cell=varying(vec2(cut.x.mod(columns),cut.x.div(columns).floor()))
  // Canvas rows run downwards and the texture is flipped: count them from the top.
  const dye=texture(atlas(),vec2(uv().x.mul(.96).add(.02).add(cell.x).div(columns),uv().y.mul(.94).add(.03).add(float(rows-1).sub(cell.y)).div(rows)))
  m.colorNode=dye.rgb.mul(fold.add(.9))
  m.opacityNode=dye.a
  m.emissiveNode=dye.rgb.mul(.10).mul(nightfall.oneMinus()).add(dye.rgb.mul(.03).mul(nightfall))
  const roots=new Float32Array(4*hoists.length),cuts=new Float32Array(2*hoists.length)
  hoists.forEach((p,i)=>{roots.set([p.x,p.y,p.z,p.seed??i%5+.37*(i%3)],4*i);cuts.set([p.flag,p.size??1],2*i)})
  const cloths=new T.InstancedBufferGeometry()
  cloths.index=g.index
  for(const [key,a] of Object.entries(g.attributes))cloths.setAttribute(key,a)
  cloths.setAttribute('root',new T.InstancedBufferAttribute(roots,4))
  cloths.setAttribute('cut',new T.InstancedBufferAttribute(cuts,2))
  cloths.instanceCount=hoists.length
  const mesh=new T.Mesh(cloths,m)
  mesh.name=name
  mesh.frustumCulled=false
  return mesh
}
