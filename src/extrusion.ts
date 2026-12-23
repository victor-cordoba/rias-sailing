// An extruded spar: a flattened oval with the groove that takes the bolt rope.
// `frame` places a point of the section, given across, along the groove and
// by distance from the first end.
export function extrusion(across:number,deep:number,ends:[number,number],frame:(u:number,v:number,t:number)=>[number,number,number]){
  const outline:[number,number][]=[],steps=30
  for(let i=0;i<steps;i++){
    // Start and finish beside the groove, which faces +v.
    const a=Math.PI/2+.10+(2*Math.PI-.20)*i/(steps-1),c=Math.cos(a),s=Math.sin(a)
    outline.push([across*Math.sign(c)*Math.abs(c)**.8,deep*Math.sign(s)*Math.abs(s)**.8])
  }
  const [first,last]=[outline[0],outline[steps-1]]
  outline.push([last[0]*.8,deep*.80],[first[0]*.8,deep*.80])
  return ends.map(t=>outline.map(([u,v])=>frame(u,v,t)))
}
