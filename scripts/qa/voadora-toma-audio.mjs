// Es el motor de la lancha y el agua de la partida, sin música ni efectos de montaje.
// El navegador vuelve a leer los instrumentos y la velocidad a través del agua
// en los mismos instantes en que se tomó cada fotograma.
export async function listen({samples,fps}){
  const [{launchSound},{mix}]=await Promise.all([
    import('/src/launch-audio.ts'),import('/src/seascape-audio.ts'),import('/src/express-audio.ts')])
  const rate=48000,count=samples.length*rate/fps
  const ctx=new OfflineAudioContext(2,count,rate),out=ctx.createGain()
  out.gain.value=.85
  out.connect(ctx.destination)
  const sea=mix(ctx,out),motor=launchSound({graph:{ctx,out},running:true,level:1})
  motor(samples[0],false)
  // launchSound carga su módulo de forma asíncrona al arrancar.
  await new Promise(r=>setTimeout(r,0))
  function play(s){
    sea.play(1,s.knots,s.wind,s.time)
    motor(s,false)
  }
  play(samples[0])
  const gates=samples.slice(1).map((_,i)=>ctx.suspend((i+1)/fps))
  const rendering=ctx.startRendering()
  for(let i=1;i<samples.length;i++){
    await gates[i-1]
    play(samples[i])
    await ctx.resume()
  }
  const buffer=await rendering,L=buffer.getChannelData(0),R=buffer.getChannelData(1)
  const pcm=new Int16Array(2*count)
  let peak=0,sum=0
  for(let i=0;i<count;i++){
    peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]))
    sum+=L[i]**2+R[i]**2
    const ramp=Math.min(1,i/(.04*rate),(count-1-i)/(.16*rate))
    pcm[2*i]=Math.round(ramp*32767*L[i])
    pcm[2*i+1]=Math.round(ramp*32767*R[i])
  }
  if(!Number.isFinite(peak)||peak>=1||peak<.01)throw Error('Nivel de la mezcla '+peak)
  const bytes=new Uint8Array(pcm.buffer)
  let data=''
  // Un múltiplo de tres evita relleno entre los fragmentos Base64.
  for(let i=0;i<bytes.length;i+=24576)data+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)))
  return {rate,count,peak,rms:Math.sqrt(sum/(count*2)),data}
}
