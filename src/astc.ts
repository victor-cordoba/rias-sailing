// Encoder for the block format that iPhones and iPads read straight from the
// card: ASTC of 4 × 4, one byte for each pixel instead of four. A single mode
// out of the many: two RGB ends of eight bits and eight steps between them,
// placed along the axis where the colours of the block spread. No alpha.
// Plain arithmetic, without a page, so that the tests can decode it again.
const turned=[0,4,2,6,1,5,3,7]
const steps=[0,9,18,27,37,46,55,64].map(w=>w/64)
const p=new Float32Array(48),w=new Uint8Array(16)

/** RGBA pixels, rows from the top, to blocks. Edges repeat up to four. */
export function packBlocks(rgba:Uint8ClampedArray|Uint8Array,width:number,height:number){
  const columns=Math.ceil(width/4),rows=Math.ceil(height/4),out=new Uint32Array(columns*rows*4)
  let at=0
  for(let by=0;by<rows;by++)for(let bx=0;bx<columns;bx++,at+=4){
    let mr=0,mg=0,mb=0
    for(let j=0,n=0;j<4;j++){
      const line=Math.min(height-1,4*by+j)*width
      for(let i=0;i<4;i++,n+=3){
        const k=4*(line+Math.min(width-1,4*bx+i)),r=rgba[k],g=rgba[k+1],b=rgba[k+2]
        p[n]=r;p[n+1]=g;p[n+2]=b
        mr+=r;mg+=g;mb+=b
      }
    }
    mr/=16;mg/=16;mb/=16
    let rr=0,rg=0,rb=0,gg=0,gb=0,bb=0
    for(let n=0;n<48;n+=3){
      const r=p[n]-mr,g=p[n+1]-mg,b=p[n+2]-mb
      rr+=r*r;rg+=r*g;rb+=r*b;gg+=g*g;gb+=g*b;bb+=b*b
    }
    // Main axis of the colours, from the row of the channel that varies most.
    let x=rr,y=rg,z=rb
    if(gg>rr&&gg>=bb){x=rg;y=gg;z=gb}else if(bb>rr){x=rb;y=gb;z=bb}
    for(let n=0;n<3;n++){
      const a=x*rr+y*rg+z*rb,b=x*rg+y*gg+z*gb,c=x*rb+y*gb+z*bb,l=Math.max(Math.abs(a),Math.abs(b),Math.abs(c))
      if(l<1e-6)break
      x=a/l;y=b/l;z=c/l
    }
    const l=Math.sqrt(x*x+y*y+z*z)
    if(l>1e-6){x/=l;y/=l;z/=l}else{x=y=z=.57735}
    // The first end is the darker one: the format reads the order as a flag.
    if(x+y+z<0){x=-x;y=-y;z=-z}
    let low=1e9,high=-1e9
    for(let n=0;n<48;n+=3){
      const t=(p[n]-mr)*x+(p[n+1]-mg)*y+(p[n+2]-mb)*z
      if(t<low)low=t
      if(t>high)high=t
    }
    let r0=mr+low*x,g0=mg+low*y,b0=mb+low*z,r1=mr+high*x,g1=mg+high*y,b1=mb+high*z
    for(let pass=0;;pass++){
      r0=r0<0?0:r0>255?255:Math.round(r0);g0=g0<0?0:g0>255?255:Math.round(g0);b0=b0<0?0:b0>255?255:Math.round(b0)
      r1=r1<0?0:r1>255?255:Math.round(r1);g1=g1<0?0:g1>255?255:Math.round(g1);b1=b1<0?0:b1>255?255:Math.round(b1)
      if(r1+g1+b1<r0+g0+b0){let t=r0;r0=r1;r1=t;t=g0;g0=g1;g1=t;t=b0;b0=b1;b1=t}
      const dr=r1-r0,dg=g1-g0,db=b1-b0,d=dr*dr+dg*dg+db*db,scale=d?7/d:0
      for(let n=0,i=0;n<48;n+=3,i++){
        const t=((p[n]-r0)*dr+(p[n+1]-g0)*dg+(p[n+2]-b0)*db)*scale+.5
        w[i]=t<0?0:t>7?7:t
      }
      if(pass||!d)break
      // Least squares: the best pair of ends for those steps.
      let aa=0,ab=0,cc=0,ar=0,ag=0,az=0,cr=0,cg=0,cz=0
      for(let n=0,i=0;n<48;n+=3,i++){
        const t=steps[w[i]],s=1-t,r=p[n],g=p[n+1],b=p[n+2]
        aa+=s*s;ab+=s*t;cc+=t*t
        ar+=s*r;ag+=s*g;az+=s*b
        cr+=t*r;cg+=t*g;cz+=t*b
      }
      const det=aa*cc-ab*ab
      if(det<1e-4)break
      r0=(ar*cc-cr*ab)/det;g0=(ag*cc-cg*ab)/det;b0=(az*cc-cz*ab)/det
      r1=(cr*aa-ar*ab)/det;g1=(cg*aa-ag*ab)/det;b1=(cz*aa-az*ab)/det
    }
    let c=b1>>>7,e=turned[w[10]]>>>1
    for(let i=0;i<10;i++)e|=turned[w[i]]<<(29-3*i)
    c|=(turned[w[10]]&1)<<31
    for(let i=11;i<16;i++)c|=turned[w[i]]<<(61-3*i)
    // 0x53: grid of 4 × 4 with eight steps. 8: two RGB ends, as they are.
    out[at]=0x53|8<<13|r0<<17|(r1&127)<<25
    out[at+1]=r1>>>7|g0<<1|g1<<9|b0<<17|(b1&127)<<25
    out[at+2]=c
    out[at+3]=e
  }
  return new Uint8Array(out.buffer)
}

const line=Float32Array.from({length:256},(_,i)=>i/255<.04045?i/255/12.92:((i/255+.055)/1.055)**2.4)
const back=Uint8Array.from({length:4096},(_,i)=>{const v=i/4095;return Math.round(255*(v<.0031308?v*12.92:1.055*v**(1/2.4)-.055))})
/** Half the size, averaged as light and not as numbers when it is a colour. */
export function halve(from:Uint8ClampedArray|Uint8Array,width:number,height:number,colour:boolean){
  const w=Math.max(1,width>>1),h=Math.max(1,height>>1),to=new Uint8Array(w*h*4),sx=width/w,sy=height/h
  for(let j=0,o=0;j<h;j++){
    const a=Math.min(height-1,Math.floor((j+.25)*sy))*width,b=Math.min(height-1,Math.floor((j+.75)*sy))*width
    for(let i=0;i<w;i++,o+=4){
      const c=Math.min(width-1,Math.floor((i+.25)*sx)),d=Math.min(width-1,Math.floor((i+.75)*sx))
      const p=4*(a+c),q=4*(a+d),r=4*(b+c),s=4*(b+d)
      for(let n=0;n<3;n++)to[o+n]=colour?
        back[((line[from[p+n]]+line[from[q+n]]+line[from[r+n]]+line[from[s+n]])*1023.75+.5)|0]:
        (from[p+n]+from[q+n]+from[r+n]+from[s+n]+2)>>2
      to[o+3]=255
    }
  }
  return to
}

export type Level={data:Uint8Array<ArrayBuffer>,width:number,height:number}
/** Every level of a picture whose sides are multiples of four. */
export function packLevels(rgba:Uint8ClampedArray|Uint8Array,width:number,height:number,colour:boolean){
  const levels:Level[]=[]
  for(;;){
    levels.push({data:packBlocks(rgba,width,height),width,height})
    if(width===1&&height===1)return levels
    rgba=halve(rgba,width,height,colour)
    width=Math.max(1,width>>1);height=Math.max(1,height>>1)
  }
}
