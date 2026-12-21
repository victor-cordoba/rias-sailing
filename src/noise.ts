// Deterministic, smoothly interpolated 2D value noise.
export function noise(x:number,y:number){
  const i=Math.floor(x),j=Math.floor(y)
  const ease=(v:number)=>v*v*(3-2*v)
  const a=ease(x-i),b=ease(y-j)
  function value(m:number,n:number){
    let h=Math.imul(m,1442695041)^Math.imul(n,1013904223)
    h=Math.imul(h^(h>>>16),0x45d9f3b)
    return ((h^(h>>>16))>>>0)/4294967296
  }
  return ((1-a)*value(i,j)+a*value(i+1,j))*(1-b)
    +((1-a)*value(i,j+1)+a*value(i+1,j+1))*b
}
