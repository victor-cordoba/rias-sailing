import type {P} from './formentera-site.ts'

// Plans and positions for Ses Salines, Cala Saona, Barbaria and La Mola, in
// metres of the Ibiza map. Plans, © OpenStreetMap contributors (ODbL); what
// the aerial photograph of the IGN adds is said on each line.
type Height=(x:number,z:number)=>number
export type Shed={x:number,z:number,turn:number,y:number,boat:boolean}
export type Shade={x:number,z:number,turn:number,kind:0|1|2}

export const mola={x:15032,z:28541,
  house:[[15018.9,28543],[15035.6,28554],[15046,28538.2],[15029.2,28527.2]] as P[],
  shed:[[15015.4,28515.1],[15019.6,28507.6],[15026.2,28511.2],[15022.1,28518.8]] as P[],
  // Yard of the lighthouse, read on the aerial photograph.
  wall:[[15018.9,28543],[14982.5,28519],[14992,28503],[15003,28496],[15012,28487.5],[15031,28504],[15046,28538.2]] as P[]}
export const barbaria={x:-1773.6,z:31011.9,
  wall:[[-1748.5,30962.4],[-1699.9,30950.3],[-1689.1,30998],[-1784.6,31024.7],[-1795.7,30974.7],[-1752.5,30963.5]] as P[]}
/** Stone stores of the salt works by the quay of sa Canal. */
export const stores:readonly {plan:P[],eaves:number,rise:number,flat?:boolean}[]=[
  {plan:[[-2271.8,8693.3],[-2260.8,8698.6],[-2277.8,8731.4],[-2289,8724.4]],eaves:7.2,rise:3.1},
  {plan:[[-2349.3,8774.8],[-2358.6,8789.7],[-2372.7,8781.1],[-2362.1,8766.2]],eaves:6.4,rise:2.8},
  {plan:[[-2381.1,8754.1],[-2391,8768.9],[-2373.9,8780.4],[-2363.7,8765]],eaves:6,rise:2.6},
  {plan:[[-2403.8,8752.5],[-2395.7,8757.9],[-2407.6,8774.1],[-2415.4,8769]],eaves:5,rise:1.8},
  {plan:[[-2368.3,8794.3],[-2381.1,8799.9],[-2389.9,8786.7],[-2376.5,8781.3]],eaves:5.2,rise:2.1},
  {plan:[[-2362.5,8754.8],[-2354.2,8743.9],[-2333.1,8758.1],[-2341.4,8768.3]],eaves:4.2,rise:0,flat:true},
  {plan:[[-2274,8737],[-2290.6,8761.1],[-2300.6,8753.2],[-2282.3,8729.7]],eaves:4.4,rise:0,flat:true}
]
/** The loading pier, from the shore to its head. */
export const pier={from:[-2362,8830] as P,to:[-2311.8,8946.8] as P,width:6.4,deck:3.3}
/** Salt waiting for the ship: ridge, half-width at the foot and height. */
export const salt:readonly {a:P,b:P,half:number,h:number}[]=[
  {a:[-2318,7452],b:[-2256,7407],half:27,h:15},
  {a:[-2243,7396],b:[-2206,7368],half:21,h:11}
]
export const hotel:P[]=[[-1631.8,25225],[-1616.5,25225.7],[-1616.5,25306.9],[-1635.5,25306.3]]
export const annex:P[]=[[-1616.5,25225.7],[-1579.5,25227.4],[-1580.2,25242.3],[-1616.5,25241]]
/** Old stone stores over the sheds of Cala Saona. */
export const casetes:P[]=[[-1979,25254],[-1958,25256],[-1958.4,25260.4],[-1979.4,25258.4]]
/** Beach restaurants: middle, turn of the sea front and size in metres. */
export const clubs:readonly {x:number,z:number,turn:number,w:number,d:number}[]=[
  {x:-2065,z:8598,turn:.2,w:22,d:12},{x:-1938,z:8613,turn:.25,w:26,d:13},{x:-1699,z:8691,turn:.3,w:24,d:11},
  {x:-1374,z:8886,turn:.62,w:30,d:9},{x:-645,z:8858,turn:1.57,w:20,d:12},{x:-724,z:8032,turn:1.45,w:34,d:14},
  {x:-1857,z:25267.5,turn:-2.9,w:8,d:5}
]
/** Hired beds as the photograph shows them, along the shore: start, end, rows
 *  and kind (straw, white cloth or any colour the bathers bring). */
const beds:readonly {a:P,b:P,rows:number,kind:0|1|2}[]=[
  {a:[-2100,8596],b:[-2010,8607],rows:3,kind:0},{a:[-1975,8622],b:[-1905,8640],rows:3,kind:1},
  {a:[-1740,8700],b:[-1660,8727],rows:3,kind:0},{a:[-1420,8862],b:[-1330,8925],rows:3,kind:0},
  {a:[-1890,8641],b:[-1750,8693],rows:1,kind:2},{a:[-1640,8735],b:[-1430,8855],rows:2,kind:2},
  {a:[-1320,8935],b:[-1180,9030],rows:1,kind:2},{a:[-2195,8600],b:[-2110,8593],rows:2,kind:2},
  {a:[-668,7960],b:[-668,8090],rows:3,kind:0},{a:[-665,8110],b:[-622,8600],rows:1,kind:2},{a:[-618,8800],b:[-605,8900],rows:2,kind:0},
  {a:[-1822,25205],b:[-1842,25246],rows:3,kind:1}
]
const toss=(x:number,z:number)=>Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1

/** Walks from dry land to the edge of the water along (dx, dz). */
export function shoreline(height:Height,x:number,z:number,dx:number,dz:number,reach=90):P|undefined{
  if(!(height(x,z)>.3))return
  for(let i=0;i<reach*2;i++){
    if(!(height(x+dx*.5,z+dz*.5)>.3))return [x,z]
    x+=dx*.5;z+=dz*.5
  }
}
function row(height:Height,a:P,b:P,pitch:number,dx:number,dz:number):Shed[]{
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.floor(l/pitch),list:Shed[]=[]
  for(let i=0;i<=n;i++){
    const at=shoreline(height,a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,dx,dz),h=toss(i,a[0])
    // Two gaps in a long row: nobody built them in a line.
    if(!at||i%6===5)continue
    list.push({x:at[0]-dx*(4.6+h),z:at[1]-dz*(4.6+h),turn:Math.atan2(dx,dz)+(h-.5)*.16,y:1.15+h*.35,boat:h<.5})
  }
  return list
}
/** Boat sheds of Cala Saona and sa Canal, seaward side at +Z of each. */
export const sheds=(height:Height):Shed[]=>[
  ...row(height,[-1889,25278],[-1968,25240],4.3,0,-1),
  ...row(height,[-2402,8848],[-2452,8878],4.6,.5,.866)]

export function shades(height:Height):Shade[]{
  const list:Shade[]=[]
  for(const {a,b,rows,kind} of beds){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,pitch=kind===2?7.5:3.9
    for(let i=0;i<l/pitch;i++)for(let j=0;j<rows;j++){
      const h=toss(i+a[0],j+a[1]),q=toss(j,i*3+a[1])
      if(h<(kind===2?.3:.1))continue
      const loose=kind===2?5:.5,u=i*pitch+(h-.5)*loose,v=(j-(rows-1)/2)*4.4+(q-.5)*loose
      const x=a[0]+ux*u-uz*v,z=a[1]+uz*u+ux*v,y=height(x,z)
      if(y>.55&&y<4.5)list.push({x,z,turn:Math.atan2(-uz,ux)+(h-.5)*.2,kind})
    }
  }
  return list
}
/** Ground kept clear of the general houses. */
export const cleared:readonly {x:number,z:number,r:number}[]=[
  {x:15032,z:28541,r:14},{x:15021,z:28513,r:6},{x:-1773,z:31011,r:10},
  ...stores.map(({plan})=>({x:plan.reduce((s,p)=>s+p[0],0)/plan.length,z:plan.reduce((s,p)=>s+p[1],0)/plan.length,r:9})),
  {x:-1624,z:25238,r:12},{x:-1626,z:25262,r:13},{x:-1626,z:25290,r:14},{x:-1594,z:25234,r:13},{x:-1968,z:25257,r:10},
  ...clubs.map(({x,z,w})=>({x,z,r:w*.55}))
]
