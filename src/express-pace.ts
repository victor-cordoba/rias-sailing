// Pixel ratios, sharpest first. A phone starts in the middle and gives up
// resolution long before it gives up frames.
export const ladder=[2,1.75,1.5,1.25,1,.85]

export function pacer(device:number,first=1.5){
  let step=ladder.findIndex(r=>r<=Math.min(first,Math.max(device,.85)))
  if(step<0)step=ladder.length-1
  let ceiling=0,sum=0,frames=0,rest=1.2,smooth=0
  while(ceiling<ladder.length-1&&ladder[ceiling]>device)ceiling++
  return {
    get ratio(){return Math.min(device,ladder[step])},
    // Returns true when the renderer has to change size. Only look for a
    // sharper picture outside the race, where nobody notices the switch.
    frame(seconds:number,calm:boolean){
      if(!(seconds>0)||seconds>.25)return false
      if(rest>0){rest-=seconds;sum=frames=0;return false}
      sum+=seconds;frames++
      if(sum<.75)return false
      const mean=sum/frames
      sum=frames=0
      if(mean>1/50&&step<ladder.length-1){
        ceiling=Math.max(ceiling,step+1)
        step+=mean>1/33&&step<ladder.length-2?2:1
        smooth=0;rest=1.5
        return true
      }
      smooth=mean<1/56?smooth+1:0
      if(calm&&smooth>=2&&step>ceiling){
        step--
        smooth=0;rest=.8
        return true
      }
      return false
    }
  }
}
