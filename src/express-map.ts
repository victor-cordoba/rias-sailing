import {canal,cutter,freighterHull,gateX,gates,goal,onRadar,patrols,pickupRadius,pierX,rafts,type Run} from './express.ts'

// Show the playable channel ahead, widening the projection at each end.
// The same metric rectangles drive collision and the timber frames.
export function plotCourse(map:CanvasRenderingContext2D,s:Run){
  const {width:w,height:h}=map.canvas,range=820
  const from=Math.min(goal-range,Math.max(0,s.distance-82)),to=from+range
  let left=Infinity,right=-Infinity
  for(let d=from;d<=to;d+=20){
    const bank=canal(d)
    left=Math.min(left,bank.x-bank.half)
    right=Math.max(right,bank.x+bank.half)
  }
  const across=(w-20)/(right-left),along=(h-32)/range
  const x=(n:number)=>10+(n-left)*across,y=(d:number)=>h-14-(d-from)*along
  map.clearRect(0,0,w,h)
  map.beginPath()
  for(const side of [-1,1])for(let i=0;i<=41;i++){
    const d=side===1?from+i*20:to-i*20,bank=canal(d)
    map.lineTo(x(bank.x+side*bank.half),y(d))
  }
  map.closePath()
  map.fillStyle='#31565f';map.fill()
  map.strokeStyle='#91b8b1';map.lineWidth=2;map.stroke()
  const ship=freighterHull
  if(from<ship.distance+ship.halfLength){
    map.fillStyle='#b6b7b3'
    map.fillRect(x(ship.x-ship.halfBeam),y(ship.distance+ship.halfLength),2*ship.halfBeam*across,2*ship.halfLength*along)
  }
  for(const r of rafts){
    if(r.distance+r.halfLength<from||r.distance-r.halfLength>to)continue
    const a=x(r.x-r.halfWidth),b=y(r.distance+r.halfLength)
    const width=r.halfWidth*2*across,height=r.halfLength*2*along
    map.fillStyle='#472e24';map.fillRect(a,b,width,height)
    map.strokeStyle='#ffae49';map.lineWidth=3
    map.strokeRect(a,b,width,height)
  }
  map.fillStyle='#7bffd3'
  for(let i=s.gate;i<=gates&&600*i<=to;i++){
    const u=x(gateX(i)),v=y(600*i),r=pickupRadius*across
    map.fillRect(u-r,v-1.5,r*2,3)
    for(const side of [-1,1])map.fillRect(u+side*r-3.5,v-4,7,8)
  }
  if(to>=goal){
    map.fillStyle='#ffda91'
    map.fillRect(x(pierX-11),y(goal)-10,22*across,10)
  }
  for(let i=Math.max(0,s.patrol-1);i<patrols.length;i++){
    if(!onRadar(s,i))continue
    const boat=cutter(i,s.distance)
    if(boat.distance<from||boat.distance>to)continue
    map.fillStyle=s.lock!==null&&i===s.patrol?'#ffffff':'#ff6158'
    map.beginPath()
    map.arc(x(boat.x),y(boat.distance),i===s.patrol?6:4,0,Math.PI*2)
    map.fill()
  }
  const px=x(s.x),py=y(s.distance)
  map.fillStyle='#fff';map.beginPath()
  map.moveTo(px,py-10);map.lineTo(px-7,py+7);map.lineTo(px,py+4);map.lineTo(px+7,py+7)
  map.closePath();map.fill()
}
