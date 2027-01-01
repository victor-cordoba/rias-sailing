// El dibujo y la escucha comparten posiciones, carriles y reloj de simulación.
export const roadLength=1558,roadY=48.4
type Vehicle={start:number,z:number,speed:number,truck:boolean}

function vehicles(){
  const traffic:Vehicle[]=[]
  for(const sign of [-1,1]){
    for(const [lane,z] of [2.65,6.55,18].entries()){
      const count=[8,10,7][lane]
      for(let i=0;i<count;i++){
        traffic.push({
          start:roadLength*(i+.1+.17*lane+.3*Math.sin(i*7+lane+sign))/count,
          z:sign*z,speed:sign*[25,21,18][lane],truck:lane!==0 && i%4===1
        })
      }
    }
  }
  return traffic
}
export const roadTraffic:readonly Vehicle[]=vehicles()

export function trafficX(start:number,speed:number,time:number){
  return ((start+time*speed)%roadLength+roadLength)%roadLength-roadLength/2
}
