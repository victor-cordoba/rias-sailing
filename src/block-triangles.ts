/** Triangles of a block of `size` cells of a grid of heights, from its corner
 *  (a, b), with one sample in `d`. It keeps every vertex of its rim and around
 *  any hole, so that blocks of different detail meet without a gap. `id` tells
 *  the vertices at hand (not negative): without one of them, a cell of `d`
 *  keeps all its samples. What lies whole under the sea is left out. */
export function blockTriangles({width:w,rows:h,surface:y}:{width:number,rows:number,surface:ArrayLike<number>},
  hole:ArrayLike<number>,a:number,b:number,size:number,d:number,id:ArrayLike<number>){
  const list:number[]=[],to=Math.min(w-1,a+size),end=Math.min(h-1,b+size)
  const tri=(a:number,b:number,c:number)=>{if(y[a]>0||y[b]>0||y[c]>0)list.push(a,b,c)}
  const whole=(i:number,j:number)=>{
    if(i<a||j<b||i+d>to||j+d>end)return false
    for(let v=0;v<=d;v++)for(let u=0;u<=d;u++){const k=(j+v)*w+i+u;if(id[k]<0||u<d&&v<d&&hole[k])return false}
    return true
  }
  for(let j=b;j<end;j+=d)for(let i=a;i<to;i+=d){
    const k=j*w+i
    if(d===1||!whole(i,j)){
      for(let v=j;v<Math.min(end,j+d);v++)for(let u=i;u<Math.min(to,i+d);u++){
        const q=v*w+u
        if(!hole[q]){tri(q,q+w,q+1);tri(q+1,q+w,q+w+1)}
      }
      continue
    }
    const sides=[whole(i-d,j),whole(i,j+d),whole(i+d,j),whole(i,j-d)],c=k+d*w
    if(sides.every(Boolean)){tri(k,c,k+d);tri(k+d,c,c+d);continue}
    const mid=k+d/2*(w+1)
    ;[[k,w],[c,1],[c+d,-w],[k+d,-1]].forEach(([at,by],n)=>{
      for(let q=0,s=sides[n]?d:1;q<d;q+=s)tri(mid,at+by*q,at+by*(q+s))
    })
  }
  return list
}
