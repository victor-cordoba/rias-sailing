import type {Fleet,Height} from './litoral.ts'

// Fishing boats along the quays of the south of Catalonia, as the orthophoto
// of the PNOA shows them: how many is real, which boat lies where is scenery.
/** From and to along the water, how many, their length and whether they lie across the quay. */
export type Row=readonly [x0:number,z0:number,x1:number,z1:number,n:number,length:number,across:boolean]
export const berths=(rows:readonly Row[],height:Height)=>rows.flatMap(([a,b,c,d,n,l,across],k)=>{
  const along=Math.atan2(c-a,d-b)
  return Array.from({length:n},(_,i)=>{const t=n>1?i/(n-1):.5;return {x:a+(c-a)*t,z:b+(d-b)*t,turn:along+(across?Math.PI/2:i%2?Math.PI:0),length:l*(.9+(i*7+k*3)%5*.05),tone:i*3+k}}).filter(s=>!((height(s.x,s.z)||0)>0))
})
export const fishermen=(moored:Fleet,rows:readonly Row[],height:Height)=>{for(const s of berths(rows,height))moored.add('pesca',s.x,s.z,s.turn,s.length,s.tone)}
