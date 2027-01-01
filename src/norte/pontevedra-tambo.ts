import {concrete,smallCraft,yards,type Ground} from './pontevedra-obra.ts'
import type {Area} from './zone.ts'

// Illa de Tambo: pier of the east point and small jetty of the south one,
// measured on the 2023 orthophoto of the Xunta (© Instituto de Estudos do
// Territorio. Xunta de Galicia), which blurs the inside of the island. The
// lighthouse follows photographs: granite shaft on a drum, with the stair
// winding round the outside.
export const tamboLight={x:1655.5,z:-18239}
export const tamboPads=[{...tamboLight,r:9},
  // Tall groves that the flight of 2009 reads as towers, here and on the
  // wooded slopes of both shores. Checked one by one on the photograph.
  ...([[1449,-18753],[1556,-18680],[1580,-18675],[1596,-18881],[1756,-18455],
    [1341,-16459],[1363,-16401],[1122,-15976],[357,-15585],[622,-15372],[656,-15353],[610,-15323],[547,-15016],[226,-15334],[92,-15096],
    [281,-15069],[250,-14960],[407,-14878],[439,-14851],[1459,-15212],[1440,-15190],[1625,-15234],[1618,-15228],[1679,-15106],[1669,-15074],[1700,-15058],
    [200,-19568],[227,-19580],[248,-19576],[228,-19527],[196,-19432],[217,-19435],[43,-19372],[56,-19356],[35,-19334],[452,-20174],[446,-20167],
    [-538,-20324],[1447,-20983],[1415,-20960],[1401,-20943],[1390,-20946],[1439,-20943],[1456,-20939],[1267,-20961],[1515,-20800],[1578,-20763],[1410,-21301],
    [-1466,-20266],[-1413,-20240],[-1398,-20233],[-1421,-20220],[-1482,-20214],[-1408,-20188],[-1444,-20172],[-1310,-20148],[-1389,-20129],[-1305,-20114],[-1415,-20036],[-1389,-20033]
  ] as const).map(([x,z])=>({x,z,r:2}))]

export function buildTambo(source:Area,height:Ground){
  const area=yards(source)
  const pier=area(1884,-18607,-.52)
  pier.quay(23,0,47,4.4,2.2)
  for(const u of [10,22,34,44])pier.put(0x4b4a44,u,2.75,-1.7,.35,1,.35)
  const jetty=area(1710,-18258,1.18)
  jetty.quay(9,0,18,3,1.9)
  // Bathing house by the jetty, small and blue.
  const hut=area(1700,-18252,.3),low=height(1700,-18252)
  hut.put(0x4f8290,0,low+1.4,0,4.6,2.8,3.4)
  hut.put(0x8f5b48,0,low+2.8,0,5.1,1,4,'gable')

  const {x,z}=tamboLight,y=Math.min(...[[0,0],[3,3],[-3,3],[3,-3],[-3,-3]].map(([a,b])=>height(x+a,z+b)))-.4
  const sides=6,drum=(r:number,base:number,high:number,tint:number,kind:'box'|'pane'='box')=>{
    // Crossed slabs make a twelve-sided prism.
    for(let i=0;i<sides;i++)area(x,z,i*Math.PI/sides).put(tint,0,base+high/2,0,2*r,high,2*r*Math.tan(Math.PI/12),kind)
  }
  const top=34.1,stone=0x91846f
  drum(3.3,y,5.1,0x887c69)
  drum(3.6,y+5.1,.45,0x9f937e)
  drum(1.75,y+5.5,top-y-6.2,stone)
  drum(2.3,top-.75,.4,0x9f937e)
  // Stair of a turn and a half, a parapet of rendered stone on its edge.
  const rise=top-y-7.5,steps=66
  for(let i=0;i<steps;i++){
    const t=i/steps,step=area(x,z,-t*3*Math.PI+.6),h=y+5.6+rise*t
    step.put(0x8f8474,2.15,h,0,.95,.5,.62)
    step.put(0x8a5f4c,2.6,h+.55,0,.13,1.15,.62)
  }
  drum(1.15,top-.3,1.9,0x9fb4b8,'pane')
  for(let i=0;i<8;i++){
    const rail=area(x,z,i*Math.PI/4)
    rail.put(0xe6e6df,1.13,top+.65,0,.09,1.9,.09)
    rail.put(0xe6e6df,2.1,top+.15,0,.06,1,.06)
    rail.put(0xe6e6df,2.1,top+.62,0,.06,.06,1.7)
  }
  drum(1.35,top+1.6,.25,0xdadcd6,'box')
  drum(.85,top+1.85,.4,0xdadcd6,'box')
  drum(.35,top+2.2,.5,0xdadcd6,'box')
  const door=area(x,z,-.5)
  door.put(0xd8d6cc,0,y+1.9,3.32,1.1,2.3,.12)
  // Visitors at anchor off Area da Illa.
  for(const [i,[u,v]] of [[1870,-18862],[1872,-18815],[1880,-18792],[1908,-18805],[1914,-18765]].entries()){
    if(height(u,v)!==0)continue
    const boat=area(u,v,2.4+.3*i,true),long=6+1.2*(i%3)
    boat.solid(0,0,2.4,long)
    smallCraft(boat,long,i*5+2,i===1)
  }
  area(x,z,0).put(concrete,0,y+.1,0,8.4,.6,8.4)
}
