// Ink on the sailcloth. PlaneGeometry has its head at canvas y=0 and
// its luff at u=0. Use metres in the flat sail first, then undo the
// taper, rake and raised clew in shapeCloth. The finished print bends
// with the cloth and gets the same weave and seam relief as the panels.
type Canvas=CanvasRenderingContext2D
type Point=[number,number]
type Ink=(colour:string,...segments:number[][])=>void

const navy='#15384d',blue='#336678',foam='#e3ebe6',sun='#cd5639'

export function paintSailArt(c:Canvas,jib:boolean,cut?:readonly number[]){
  const [,,height,foot,rake=0,rise=0]=cut??(jib?[0,0,7.35,2.6,3.19,.43]:[0,0,8.15,3.48])
  const {a:sharp}=c.getTransform?.()??{a:1},w=c.canvas.width/sharp,h=c.canvas.height/sharp
  const chord=(t:number)=>foot*t*(1+(cut?.[6]??(jib?-.055:.215))*(1-t))
  // t runs downwards from the head. The art's centre is measured
  // aft of the luff, independently of the size of the UV rectangle.
  function at(t:number,aft:number,unit:number,mirror=false):Ink{
    const centre=rake*(1-t)+aft,origin=t*(height-rise*aft/chord(t))
    function uv(x:number,y:number):Point{
      const z=centre+(mirror?-x:x)*unit
      const drop=origin+y*unit
      let row=drop/height
      // The raised clew also lifts each point by rise * row * u.
      if(rise)for(let i=0;i<5;i++){
        row=(drop+rise*row*(z-rake*(1-row))/chord(row))/height
      }
      return [w*(z-rake*(1-row))/chord(row),h*row]
    }
    // Each line is an endpoint, or two cubic controls and an endpoint.
    // Empty segments begin a cutout, e.g. the counter of the letter P.
    return (colour,...segments)=>{
      c.beginPath()
      let start=true
      for(const p of segments){
        if(!p.length){c.closePath();start=true;continue}
        if(start){c.moveTo(...uv(p[0],p[1]));start=false}
        else if(p.length===2)c.lineTo(...uv(p[0],p[1]))
        else c.bezierCurveTo(...uv(p[0],p[1]),...uv(p[2],p[3]),...uv(p[4],p[5]))
      }
      c.closePath()
      c.fillStyle=colour
      c.fill('evenodd')
    }
  }
  c.save()
  const sport=cut?.[6]!==undefined
  if(jib){
    const center=sport?.684:.639
    islands(at(center,chord(center)*.5,foot*.45/320))
  }else{
    // Stagger the country codes as on a racing sail, starboard higher.
    // An observer on +X sees the luff on the right. The reverse print
    // is intentionally visible through the same layer of cloth.
    const cap=Math.min(.44,Math.max(.255,height*.047)),inset=.068*foot+1.13*cap
    letters(at(sport?.3125:.347,inset,cap/100,true))
    letters(at(sport?.4375:.435,inset,cap/100))
    const center=sport?.6875:.635
    gaspar(at(center,chord(center)*.485,foot*.46/320))
  }
  c.restore()
}

// Hand-cut block letters with open spacing. No font download or fallback.
function letters(ink:Ink){
  ink(navy,[-112,-50],[-50,-50],[-50,-33],[-93,-33],[-93,-9],[-56,-9],
    [-56,8],[-93,8],[-93,33],[-50,33],[-50,50],[-112,50])
  ink(navy,[32,-22],[32,-42,19,-51,-1,-51],[-22,-51,-34,-40,-34,-22],
    [-34,-4,-24,2,-7,7],[6,11,15,12,15,22],[15,30,9,34,-1,34],
    [-13,34,-18,29,-18,20],[-36,20],[-36,41,-23,51,-1,51],
    [19,51,34,41,34,21],[34,4,24,-2,7,-8],[-8,-12,-15,-14,-15,-23],
    [-15,-30,-10,-34,-1,-34],[9,-34,14,-30,14,-22])
  ink(navy,[49,50],[49,-50],[82,-50],[103,-50,115,-39,115,-18],
    [115,3,103,15,82,15],[68,15],[68,50],[],
    [68,-33],[68,-2],[81,-2],[92,-2,96,-7,96,-18],[96,-28,92,-33,81,-33])
}

function disc(ink:Ink,x:number,y:number,r:number,colour:string){
  const b=r*.552285
  ink(colour,[x-r,y],[x-r,y-b,x-b,y-r,x,y-r],[x+b,y-r,x+r,y-b,x+r,y],
    [x+r,y+b,x+b,y+r,x,y+r],[x-b,y+r,x-r,y+b,x-r,y])
}

// Gaspar, the local bottlenose. Keep his swept dorsal fin with the
// distinctive notch, short rostrum, light jaw and two horizontal flukes.
function gaspar(ink:Ink){
  disc(ink,-86,-25,51,sun)
  ink(blue,[-96,7],[-100,23,-99,31,-106,39],[-85,34,-81,20,-73,11])
  ink(navy,[-161,16],[-161,10,-148,6,-140,0],
    [-137,-25,-94,-50,-35,-49],[-12,-50,-8,-74,38,-76],
    [43,-76,46,-75,39,-71],[32,-67,27,-60,26,-53],[20,-51],[26,-48],
    [26,-41,35,-37,45,-30],[83,-6,88,32,113,39],
    [125,29,138,21,160,28],[147,30,144,46,123,49],
    [120,63,109,76,86,78],[95,70,98,54,104,47],
    [78,40,61,15,24,14],[-13,14,-41,30,-101,14],
    [-115,11,-119,12,-127,15],[-143,22,-157,25,-161,16])
  ink(blue,[-140,4],[-132,-18,-95,-34,-61,-30],
    [-27,-26,-1,-48,47,-20],[77,0,83,30,112,43],
    [84,38,66,12,24,11],[-31,13,-50,26,-109,8],
    [-125,4,-144,18,-157,15])
  ink('#8faeb5',[-131,5],[-117,-2,-93,-1,-77,-11],
    [-47,-29,-24,-10,6,-15],[45,-22,58,0,77,18],
    [53,1,33,4,12,7],[-21,10,-45,28,-108,10])
  ink(foam,[-156,17],[-135,15,-121,2,-108,6],[-39,21,-36,3,8,3],
    [36,3,51,6,63,14],[34,4,8,12,-28,16],
    [-80,22,-99,9,-119,10],[-129,11,-149,24,-156,17])
  ink(navy,[-98,3],[-86,23,-60,46,-25,47],[-34,43,-54,26,-61,12],
    [-73,7,-82,4,-98,3])
  ink(blue,[-85,8],[-64,31,-44,36,-38,41],[-58,27,-55,11,-85,8])
  ink('#a4bcc0',[-136,-3],[-124,-29,-76,-47,-42,-43],[-82,-42,-123,-19,-136,-3])
  ink(navy,[-158,15],[-139,14,-133,5,-110,5],[-136,2,-142,15,-158,15])
  disc(ink,-111,-1,4.2,navy)
  disc(ink,-112,-2,1.45,foam)
  ink(blue,[115,48],[113,58,103,68,94,73],[101,66,102,53,108,47])
  ink('#7ea2ac',[119,43],[127,35,144,28,152,29],[135,34,133,40,119,43])
  ink(blue,[-143,60],[-106,57,-94,40,-73,49],[-42,62,-9,67,39,46],
    [2,71,-38,75,-75,58],[-99,49,-118,69,-143,60])
  ink(navy,[-117,76],[-98,78,-91,63,-75,67],[-62,70,-54,77,-22,77],
    [-74,84,-73,70,-91,74],[-102,78,-105,79,-117,76])
}

// Cíes seen from the ría looking west. Derived from the game's IGN and
// Xunta terrain (CC BY 4.0, see FUENTES.txt). Orthographic silhouettes,
// south to north in 64 m bins. Heights stretched for a small sail print.
// tests/sail-art.test.mjs resamples both bands from the 3D height field.
const ridge=[
  0,40,86,113,122,112,96,90,115,133,160,170,170,143,114,113,114,121,
  118,104,108,118,100,89,82,77,64,42,30,12,0,0,0,0,0,0,
  0,35,55,106,150,174,167,159,173,173,153,137,95,95,95,93,71,63,
  60,39,50,43,33,13,20,51,69,71,94,104,106,106,112,107,107,110,
  117,105,82,77,89,87,87,82,59,58,71,74,68,75,82,97,122,140,
  135,171,173,137,134,150,175,187,183,180,178,159,129,101,53,23,3
]

const nearShore=[
  0,40,86,113,122,112,96,90,115,133,160,170,170,143,104,70,39,28,
  7,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
  0,0,0,0,0,5,7,25,47,47,48,50,49,38,29,20,8,6,
  6,6,6,5,5,4,19,51,69,70,94,99,98,87,82,74,70,71,
  69,70,72,65,66,63,58,53,49,50,52,52,52,43,54,51,62,66,
  59,54,37,1,0,0,0,0,0,0,0,0,0,0,0,0,0
]

function islands(ink:Ink){
  disc(ink,-56,-30,39,sun)
  function print(profile:number[],exaggeration:number,colour:string){
    let bank:number[][]=[]
    for(let i=0;i<profile.length;i++){
      const x=320*(i/(profile.length-1)-.5)
      if(profile[i]){
        if(!bank.length)bank.push([x-2,9])
        bank.push([x,9-profile[i]*exaggeration])
      }
      if(bank.length&&(!profile[i]||i===profile.length-1)){
        ink(colour,...bank,[x,9])
        bank=[]
      }
    }
  }
  print(ridge,.23,blue)
  print(nearShore,.18,navy)
  ink(blue,[-152,15],[-86,15],[-104,21])
  ink(sun,[-83,15],[-32,15],[-50,20],[-74,20])
  ink(blue,[-10,15],[157,15],[87,21],[37,20])
  ink(blue,[-122,27],[19,25],[109,29],[-34,33])
  ink(sun,[-95,38],[-22,38],[-37,44],[-72,43])
  ink(blue,[-74,50],[53,45],[18,53])
}
