import type {batch} from './deck.ts'

type Parts=ReturnType<typeof batch>
type Point=[number,number,number]

// Original horseshoe on the outside of the pushpit, open side down.
// The two stainless cradles, straps and line share the existing deck batches.
export function lifebuoy(deck:Parts,metal:Parts,cruiser:boolean){
  const x=cruiser?1.076:-.704,y=cruiser?1.395:1.014,z=cruiser?5.058:4.024
  const size=cruiser?1.08:1,width=.206*size,rise=.207*size
  const orange=0xe25d20,red=0xb2411d,steel=0xb6c4c9,charcoal=0x29363d,tape=0xe1e8e2
  const half=Math.PI/2,tail=.92
  // Angle parametrises the upper half and continues straight down both legs.
  function place(t:number,out:number,face:number):Point{
    const a=Math.min(half,Math.max(-half,t)),leg=Math.max(0,Math.abs(t)-half)
    return [x+(width+out)*Math.sin(a),y+(rise+out)*Math.cos(a)-rise*leg,z+face]
  }
  function ring(t:number,grow=1){
    const vertices:Point[]=[]
    for(let k=0;k<16;k++){
      const a=-k*Math.PI/8
      const round=(u:number)=>Math.sign(u)*Math.abs(u)**.53
      vertices.push(place(t,.071*size*grow*round(Math.cos(a)),.05*grow*round(Math.sin(a))))
    }
    return vertices
  }
  const end=half+tail
  const rows=[ring(-end,.01),ring(-end+.004,.85),ring(-end+.032,.97)]
  for(let i=-24;i<=24;i++)rows.push(ring(i*(end-.094)/24))
  rows.push(ring(end-.032,.97),ring(end-.004,.85),ring(end,.01))
  deck.loft(rows,orange)
  // Raised piping along the outside of the fabric and two lengths of
  // floating grab line. Bow the line between each of its webbing keepers.
  for(const sign of [-1,1]){
    let prev=place(0,.071*size,0)
    for(let i=1;i<=16;i++){
      const q=place(sign*i*(end-.08)/16,.071*size,0)
      deck.rod(prev,q,.003,red)
      prev=q
    }
    for(const t of [.18,1.29,2.22]){
      deck.loft([ring(sign*t-.102,1.023),ring(sign*t,1.026),ring(sign*t+.102,1.023)],t===1.29?charcoal:tape)
    }
    for(const [a,b] of [[.18,1.29],[1.29,2.22]]){
      let start=place(sign*a,.069*size,0)
      for(let i=1;i<=10;i++){
        const f=i/10
        const q=place(sign*(a+f*(b-a)),.071*size+.026*Math.sin(f*Math.PI),-.011*Math.sin(f*Math.PI))
        deck.rod(start,q,.004,tape)
        start=q
      }
    }
    const u=x+sign*width
    const base=y-rise*tail-.009
    const hook:Point=[x+sign*width*.55,y+.208*size,z-.123]
    metal.rod(hook,[hook[0],hook[1]+.059,hook[2]],.007,steel)
    metal.rod([hook[0],hook[1]+.053,hook[2]],[hook[0],hook[1]+.053,z-.149],.007,steel)
    metal.rod(hook,[u,base,z-.06],.0065,steel)
    metal.rod([u,base,z-.061],[u,base,z+.062],.0065,steel)
    metal.rod([u,base,z+.062],[u,base+.085,z+.062],.0065,steel)
    deck.box(u,base+.086,z+.062,.021,.029,.02,charcoal)
  }
  const y0=y-.137*size
  deck.rod([x-width+.068,y0,z],[x+width-.068,y0,z],.006,charcoal)
  deck.box(x+.05,y0,z,.041,.026,.018,charcoal)
}
