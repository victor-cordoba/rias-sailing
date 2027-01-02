import {immersion} from './submarina-luz.ts'

// Metres from the ear to the moving surface, positive under the water.
// The seven-centimetre blend avoids chatter as the listener skims a crest.
export function earMix(depth?:number){
  return depth!==undefined&&Number.isFinite(depth)?immersion(-depth,0):0
}
export function submergedLevel(depth:number){
  const wet=earMix(depth),metres=wet?Math.max(0,depth):0
  return {dry:1-wet,low:wet*.78*Math.exp(-metres*.035),cutoff:Math.max(340,1080/(1+metres*.24))}
}

// Only the sea and hull buses pass here. The score, menu sounds and launch
// engine keep their own routing. Normal sailing stays on a direct connection.
export function waterHearing(ctx:BaseAudioContext,master:GainNode,out:AudioNode){
  let split:{air:GainNode,dive:GainNode,filter:BiquadFilterNode}|undefined
  let drySince:number|undefined,live=false
  function clear(){
    if(!live)return
    master.disconnect()
    if(split){
      split.air.disconnect()
      split.filter.disconnect()
      split.dive.disconnect()
      split=undefined
    }
    live=false
    drySince=undefined
  }
  function update(depth?:number){
    const t=ctx.currentTime
    if(earMix(depth)>0){
      if(!split){
        if(live)master.disconnect()
        const air=ctx.createGain(),filter=ctx.createBiquadFilter(),dive=ctx.createGain()
        filter.type='lowpass'
        filter.frequency.value=1080
        filter.Q.value=-3
        dive.gain.value=0
        master.connect(air).connect(out)
        master.connect(filter).connect(dive).connect(out)
        split={air,filter,dive}
        live=true
      }
      drySince=undefined
    }else if(split){
      // Count from the first dry sample. A stalled frame must not cut a
      // sustained wave before the ramps recover, even if it lasted .45 s.
      drySince??=t
      if(t-drySince>.45)clear()
    }
    if(!live){master.connect(out);live=true}
    if(!split)return
    const {dry,low,cutoff}=submergedLevel(depth??-1)
    split.air.gain.setTargetAtTime(dry,t,.032)
    split.dive.gain.setTargetAtTime(low,t,.032)
    split.filter.frequency.setTargetAtTime(cutoff,t,.055)
  }
  return {update,clear}
}
