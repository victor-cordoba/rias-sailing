// PNOA 5-3. Trace the seaward street alignments rather than individual
// properties. Coordinates refer to the 4 m derivative. Depths, divisions,
// heights and finishes are a scenic reconstruction, not cadastral data.
type Row=[number,number,number,number,number,number[]]
const rows:Row[]=[
  // Cánovas. Keep the footbridge outside the blocks.
  [383,779,393.1,771.3,14,[5,6,6]],
  [397.4,768.1,408.5,759.6,15,[6,6,5]],
  [409,758.7,421.4,749.3,15,[6,5,4]],
  [423,747,432,744,19,[7,9]],
  // Hotel Bahía: the pale slab that stands over the whole front.
  [434,744,442.8,743.6,17,[18]],
  [444,744,451,744,16,[7]],
  // Smaller plots climb the old town. Stagger the eaves on each slope.
  [402,773.4,411,766.5,13,[3,4,3]],
  [413,765,423,757.5,14,[4,4,3]],
  [425,756.5,436,752.8,15,[3,4,3]],
  [438,752.7,447,752.3,15,[4,3]],
  [402,782.1,416,772.4,14,[4,3,4,3]],
  [418,771.7,431,762.5,13,[3,4,3,3]],
  [433,762.3,444,761.1,12,[3,4,4]],
  // Parallel terraces behind the Náutico. Cross streets, the gardens
  // and the plaza between the terraces stay open towards the water.
  [461.8,741.1,477.8,740,18,[6,5,5]],
  [480.2,739.8,505,738.3,19,[5,7,6,5]],
  [508.6,738,530.8,736.7,19,[6,7,5,5]],
  [534.7,736.8,548.2,736.2,18,[6,5]],
  [462.2,752.9,478.9,752,16,[4,5,5]],
  [481.8,751.7,506.7,750.5,16,[5,6,5,7]],
  [509.9,750.2,531.8,749.2,17,[5,6,6,5]],
  [535.2,749.1,556.3,748.1,16,[6,4,6]],
  [562.1,756.9,590.5,755.2,17,[5,6,6,5,7]],
  [465,782.8,481.8,781.7,18,[6,6,7]],
  [485.1,781.1,507.9,779.4,17,[6,7,7,6]],
  [513.2,779.4,535.3,777.4,17,[6,5,6,6]],
  [540.1,777.3,561.6,775.8,17,[5,7,7]],
  [565.1,774.9,592.8,772.5,19,[5,6,7,6]]
]
export function vigoPoint(u:number,v:number){
  return {x:u*4-1536,z:v*4-2560}
}

export const terraces=rows.map(([u,v,endU,endV,depth,floors])=>{
  const x=4*(endU-u),z=4*(endV-v)
  return {...vigoPoint(u,v),angle:Math.atan2(-z,x),width:Math.hypot(x,z),depth,floors}
})

// Aim halfway along the first tall elevation, above the quay trees.
const tower=terraces[4]
export const avenues={x:tower.x+tower.width*.5*Math.cos(tower.angle),
  z:tower.z-tower.width*.5*Math.sin(tower.angle),y:23}

// The slender dispersal pattern on the hills stays unchanged. The mask is
// local to the new blocks and the tree-lined gap behind the first two rows.
export function inOldWaterfront(x:number,z:number){
  const u=(x+1536)/4,v=(z+2560)/4
  if(u<377||u>599||v<726||v>797)return false
  if(u>455)return v>728 && v<792-.074*(u-462)
  return v>Math.max(738,772-.75*(u-383))&&v<792
}

type Surface='facade'|'balcony'|'gallery'|'house'|'box'|'pane'|'hip'|'tree'
type Site={
  put:(tint:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:Surface,storeys?:number)=>void
  at:(x:number,z:number)=>{x:number,z:number}
}

export function buildOldWaterfront(area:(x:number,z:number,a:number)=>Site,height:(x:number,z:number)=>number){
  const wall=[0xd9cab1,0xc9b6a5,0xc1bdb6,0xf1eadb,0xe4cdb9,0xbeb8b0,0xf2f1e9]
  const clay=[0x83584a,0xa66348,0x875144,0x9c634d,0x614d46]
  const trim=0xd6cdbb,granite=0xafa99b,soffit=0x766f66
  for(const [i,row] of terraces.entries()){
    const {put,at}=area(row.x,row.z,row.angle)
    const span=row.width/row.floors.length
    for(const [k,f] of row.floors.entries()){
      // Seen from the marina the hotel is pale and its neighbours are
      // brown brick with cream bands, none of them glazed.
      const hotel=i===4,brick=i===3||i===5
      const id=13*i+k*7,tone=hotel?0xe8e4d8:brick?[0x9b7b63,0x8a6d5a][k%2]:wall[(id+k)%wall.length]
      const court=(i%7===1||k%3===1)&&i>5
      const near=i<6||i>=13&&i<17
      const tall=f>7,enclosed=!hotel&&!brick&&(tall||(f>=5&&id%5!==2))
      const x=span*(k+.5),w=span-.12,d=row.depth
      const q=at(x,0),g=height(q.x,q.z)
      const shop=g+4.18,h=3.19*(f-1),eaves=shop+h
      const left=at(x-w*.5,0),right=at(x+w*.5,0)
      const anchor=Math.min(g,height(left.x,left.z),height(right.x,right.z))-1
      // Recessed shop level with a projecting stone lintel.
      put(0x575754,x,(shop+anchor)/2,d*.5+.59,w,shop-anchor,d-1.18)
      put(0x293b41,x,shop-1.91,1.15,w-.32,3.4,.22,'pane')
      const bays=Math.round(w/4)
      for(let j=0;j<=bays;j++){
        const u=x+w*(j/bays-.5)
        put(granite,u,(shop+anchor)/2,.52,(j===0||j===bays) ? .72 : .54,shop-anchor,1.66,'balcony')
      }
      put(soffit,x,shop-.18,.12,w+.06,.34,2.26,'balcony')
      put(trim,x,shop,.12,w,.28,2.44,'balcony')
      // The street level is separate. One window row for each upper floor,
      // including odd numbers of storeys in the towers.
      put(tone,x,shop+h/2,d/2,w,h,d,f<5?'house':enclosed?'gallery':'facade',f-1)
      put(soffit,x,eaves-.29,d/2,w+.26,.38,d+.72)
      put(trim,x,eaves,d/2,w+.48,.36,d+1.12)
      if(!tall&&i!==1&&i!==2&&id%9!==3){
        put(clay[(id+k)%clay.length],x,eaves+.11,d/2,w+.24,2.43+(id%4)*.27,d+.74,'hip')
        put(tone,x-w*.33,eaves+1.94,d*.54,1.07,3.59,1.15)
        put(soffit,x-w*.33,eaves+3.8,d*.54,1.32,.25,1.47,'balcony')
        if(near){
          const ridge=eaves+2.54+(id%4)*.27
          put(0x6d493e,x,ridge,d/2,.54*w,.19,.29,'balcony')
          if(id%3!==2){
            const offset=x+(id%2?-1:1)*w*.145
            put(trim,offset,eaves+1.1,d*.29,2.47,1.88,d*.24,'balcony')
            put(0x2a3c43,offset,eaves+1.38,d*.17,1.88,1.13,.16,'balcony')
            put(granite,offset,eaves+1.38,d*.16,.107,1.14,.14,'balcony')
            put(0x674e49,offset,eaves+2.11,d*.29,2.86,.21,d*.31,'balcony')
          }
        }
      }else{
        put(granite,x+.09*w,eaves+1.77,d*.58,.47*w,3.32,d*.53,'house')
        put(soffit,x+.09*w,eaves+3.54,d*.58,.49*w,.39,d*.56)
        if(near){
          put(trim,x,eaves+.56,.06,w,.89,.29,'balcony')
          put(soffit,x,eaves+1.01,.06,w+.14,.14,.46,'balcony')
          if(id%3!==0){
            const pole=x-.085*w
            put(0x414747,pole,eaves+5.51,d*.43,.12,3.77,.12,'balcony')
            for(const side of [-1,1])put(0x414747,pole+side*.56,eaves+6.9+side*.25,d*.43,1.37,.083,.09,'balcony')
          }
        }
      }
      // Tall west wing with twin recessed stacks of smoked-glass
      // balconies and a cap independent from the lower blocks.
      if(f>9){
        for(const dir of [-1,1]){
          const end=x+dir*w*.318
          put(0x33484e,end,shop+h*.5,-.29,w*.245,h-.27,.9,'pane')
          // Three lights per recessed stack. Unequal curtains sit behind
          // the parapets, so the glazing still reads through the corners.
          for(const rib of [-1,1]){
            put(0x969e99,end+rib*w*.245/6,shop+h/2,-.79,.117,h-.18,.146,'balcony')
          }
          for(let j=1;j<f-1;j++){
            const y=shop+j*3.19
            const module=w*.245/3
            if((j*3+dir+1)%5<3){
              const left=((j+dir+1)%3)-1
              const drop=[.76,1.36,2.48,1.91][(j+dir)%4]
              put(j%2?0xc1b9a7:0x929789,end+left*module,y+3.02-drop/2,-.766,module-.14,drop,.045,'balcony')
            }
            put(0x293739,end,y+2.91,-.855,w*.245,.38,.22,'balcony')
            put(0x837d6c,end,y+2.67,-.859,w*.245,.094,.18,'balcony')
            put(soffit,end,y,-1.14,w*.26,.24,1.26,'balcony')
            put(trim,end,y+.09,-1.68,w*.26,.25,.23,'balcony')
            put((j+dir)%3?0x677574:0x7f8983,end,y+.61,-1.72,w*.26,.91,.116,'balcony')
            for(const step of [-1,1])put(0xa9aaa3,end+step*module*.5,y+.61,-1.79,.093,.92,.12,'balcony')
            put(0xedeae1,end,y+1.1,-1.73,w*.26,.067,.15,'balcony')
            for(const side of [-1,1])put(0x566164,end+side*w*.128,y+.61,-1.24,.1,.91,.95,'balcony')
          }
          put(granite,end,eaves+.29,-.59,w*.26,.56,2.64)
        }
      }
      if(enclosed){
        const divisions=Math.max(3,Math.round(w/4.8))
        for(let n=0;n<=divisions;n++){
          const u=x+(w-.52)*(n/divisions-.5)
          put(granite,u,shop+h/2,-.25,.49,h,.66,'balcony')
        }
      }
      // Short returns and valances on the first two seaward rows.
      // Keep all extra pieces in the existing near-detail sector.
      if(near&&!tall){
        const blind=[0x44695f,0x987561,0xb6a781,0x4d6675][id%4]
        if(id%3!==2){
          const u=x+(id%2?-1:1)*w*.14
          put(blind,u,shop-.72,-.63,w*.6,.163,2.07,'balcony')
          put(blind,u,shop-.891,-1.645,w*.6,.29,.085,'balcony')
        }
        if(enclosed){
          const edge=x+(id%2?-1:1)*w*.328
          put(0x6a6861,edge,shop+h*.5,-.51,w*.224,h-.08,.84,'balcony')
          for(let j=0;j<f-1;j++){
            const y=shop+j*3.19
            put(j%4===id%4?0xa6a296:0x51646b,edge,y+1.64,-.96,w*.209,2.71,.09,'balcony')
            put(0xdedbd0,edge,y+1.64,-1.025,.122,2.75,.115,'balcony')
            put(0xdedbd0,edge,y+.46,-1.03,w*.22,.19,.12,'balcony')
            put(0x373e3c,edge,y+2.83,-1.06,w*.215,.27,.08,'balcony')
            if((id+j)%3===1)put(0xb7b2a1,edge+w*.05,y+2.22,-1.04,w*.093,.95,.082,'balcony')
          }
        }
      }
      if(!court&&!enclosed)continue
      const wing=court?w*.51:w-.29
      const centre=x+(court?(k%2?1:-1)*w*.186:0)
      for(let j=1;j<f-1;j++){
        const y=shop+j*3.19
        put(soffit,centre,y-.087,-.45,wing,.19,1.16,'balcony')
        put(trim,centre,y+.05,-.51,wing,.15,1.26,'balcony')
        if(court){
          put(0x555857,centre,y+.62,-1.09,wing,.9,.14,'balcony')
          put(0xd3c9bb,centre,y+1.1,-1.09,wing,.1,.18,'balcony')
        }
      }
    }
  }
  // Two ranks of shade trees behind the club and irregular crowns
  // along the Alameda. These use the same crossed leaves as O Castro.
  for(const [u,v,count,delta,size] of [[466,731,20,-.175,9],[477,733,16,-.177,8],[466,770,36,-.17,14],[466,774,36,-.17,12]]){
    for(let j=0;j<count;j++){
      if(j===5||j===14||j===24)continue
      const p=vigoPoint(u+j*2.93+.28*Math.cos(j*2.3),v+delta*j+.21*Math.sin(j*5.7))
      const floor=height(p.x,p.z),site=area(p.x,p.z,0)
      if(floor<3)continue
      const d=size*(.92+.14*Math.cos(j*13.63))
      site.put(0x594d40,0,floor+2.18,0,.44,4.56,.43)
      site.put([0xc3cda9,0xe3ddc8,0xc5d3ba][j%3],0,floor+2.84+d*.34,0,d,d*.83,d,'tree')
    }
  }
}
