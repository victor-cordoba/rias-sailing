"""Materiales de la playa de San Martiño a partir de las fotos de León.

Uso: python texturas.py <carpeta con IMG_17xx> [carpeta de salida]
Solo se leen zonas sin personas. El resultado sale sin metadatos y las
fotos originales nunca entran en el repositorio.
"""
import glob,io,os,sys
import numpy as np
from PIL import Image,ImageCms,ImageDraw,ImageFilter,ImageOps
from scipy import ndimage as nd

SRC=sys.argv[1]
OUT=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../public/geodata/')
S=1.288  # las coordenadas se midieron sobre la foto reducida a 2000 px
rng=np.random.default_rng(17)

def photo(n):
    # El iPhone guarda en Display P3: sin convertir, los colores salen apagados.
    im=Image.open(glob.glob(f'{SRC}/*IMG_{n}*')[0]);icc=im.info.get('icc_profile')
    im=ImageOps.exif_transpose(im).convert('RGB')
    if icc:im=ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(io.BytesIO(icc)),ImageCms.createProfile('sRGB'))
    return im

def quad(im,corners,w,h,scale=S):
    """Endereza un cuadrilátero (sup. izq., sup. der., inf. der., inf. izq.)."""
    A=[];b=[]
    for (x,y),(u,v) in zip(corners,[(0,0),(w,0),(w,h),(0,h)]):
        x*=scale;y*=scale
        A+=[[u,v,1,0,0,0,-x*u,-x*v],[0,0,0,u,v,1,-y*u,-y*v]];b+=[x,y]
    return im.transform((w,h),Image.PERSPECTIVE,np.linalg.solve(np.array(A,float),np.array(b,float)),Image.BICUBIC)

def flatten(a,sigma,keep=.12):
    """Quita sombras amplias y el degradado de la foto, conserva el detalle."""
    a=a.astype('f');low=np.stack([nd.gaussian_filter(a[...,k],sigma,mode='reflect') for k in range(3)],-1)
    mean=a.reshape(-1,3).mean(0)
    return np.clip(a*(mean/np.maximum(low,8))**(1-keep),0,255)

def quilt(src,size,block=96,lap=32,tries=260,skip=None):
    """Quilting de Efros y Freeman sobre un toro: la salida repite sin costura."""
    step=block-lap;n=size//step;size=n*step;H,W=src.shape[:2]
    big=np.zeros((size+lap,size+lap,3),'f');done=np.zeros(big.shape[:2],bool)
    ramp=np.linspace(0,1,lap);used=np.zeros((H,W),'f')
    for j in range(n):
        for i in range(n):
            y,x=j*step,i*step
            # el borde final ya conoce el principio de la fila y de la columna
            if i==n-1:big[y:y+block,size:size+lap]=big[y:y+block,:lap];done[y:y+block,size:size+lap]=done[y:y+block,:lap]
            if j==n-1:big[size:size+lap,x:x+block]=big[:lap,x:x+block];done[size:size+lap,x:x+block]=done[:lap,x:x+block]
            old=big[y:y+block,x:x+block];m=done[y:y+block,x:x+block]
            options=[]
            for _ in range(tries if m.any() else 1):
                a=rng.integers(0,H-block+1);b=rng.integers(0,W-block+1)
                if skip is not None and skip[a:a+block,b:b+block].any():continue
                p=src[a:a+block,b:b+block]
                e=((p[::3,::3]-old[::3,::3])**2).sum(-1)[m[::3,::3]].mean() if m.any() else 0
                options.append((e*(1+2.5*used[a:a+block:4,b:b+block:4].mean()),a,b))
            # una de las mejores al azar, y sin repetir la misma zona de la foto
            options.sort();_,a,b=options[int(rng.integers(0,max(1,len(options)//14)))]
            p=src[a:a+block,b:b+block];used[a:a+block,b:b+block]+=1
            if m.any():
                err=nd.gaussian_filter(((p-old)**2).sum(-1),1.2)
                # en cada lado con vecino, lo nuevo entra desde el borde hacia dentro
                t=np.arange(block)/lap;far=np.full((block,block),9.)
                if m[:lap].all():far=np.minimum(far,t[:,None])
                if m[:,:lap].all():far=np.minimum(far,t[None,:])
                if m[-lap:].all():far=np.minimum(far,t[::-1][:,None])
                if m[:,-lap:].all():far=np.minimum(far,t[::-1][None,:])
                w=np.clip((.5-far)*3+.5+.12*np.tanh((err-np.median(err[m]))/(err[m].std()+1))*(far>.15)*(far<.85),0,1)*m
                p=old*w[...,None]+p*(1-w[...,None])
            big[y:y+block,x:x+block]=p;done[y:y+block,x:x+block]=True
    big[:lap,:]=big[size:size+lap,:]*(1-ramp[:,None,None])+big[:lap,:]*ramp[:,None,None]
    big[:,:lap]=big[:,size:size+lap]*(1-ramp[None,:,None])+big[:,:lap]*ramp[None,:,None]
    return big[:size,:size]

def save(name,a,size=None,q=84,**k):
    im=a if isinstance(a,Image.Image) else Image.fromarray(np.clip(a,0,255).astype('u1'))
    if size:im=im.resize(size,Image.LANCZOS)
    clean=Image.new(im.mode,im.size);clean.paste(im)   # imagen nueva, sin EXIF
    clean.save(OUT+name+'.webp',quality=q,method=6,**k);print(name,im.size,os.path.getsize(OUT+name+'.webp'))

def ground(im,x0,x1,z0,z1,horizon,px,eye=1.6,f=1860):
    """Vista cenital del suelo: altura del ojo y focal aproximadas del iPhone."""
    w=int((x1-x0)*px);h=int((z1-z0)*px);cx=im.width/2
    p=lambda x,z:(cx+f*x/z,horizon+f*eye/z)
    return quad(im,[p(x0,z1),p(x1,z1),p(x1,z0),p(x0,z0)],w,h,1)

def sand():
    dry=np.asarray(ground(photo(1754),.12,1.95,3.35,5.6,524,330)).astype('f')
    dry=flatten(dry,60)
    a=quilt(dry,768,block=192,lap=64)
    save('martino-arena',a,(768,768),86)
    print('arena media',a.reshape(-1,3).mean(0))

def granite():
    im=photo(1763)
    parts=[]
    for b in [(10,742,275,802),(100,790,275,850),(385,778,505,838),(600,770,790,830),(290,742,400,802)]:
        parts.append(np.asarray(im.crop([int(v*S) for v in b])))
    joint=np.cumsum([p.shape[1] for p in parts])[:-1]*2
    h=min(p.shape[0] for p in parts);im2=np.concatenate([p[:h] for p in parts],1).astype('f')
    im2=np.asarray(Image.fromarray(im2.astype('u1')).resize((im2.shape[1]*2,h*2),Image.LANCZOS)).astype('f')
    cut=np.zeros(im2.shape[:2],bool);cut[:,joint]=True   # no cruzar de una zona de roca a otra
    a=quilt(flatten(im2,46,.25),768,block=128,lap=64,tries=600,skip=cut)
    save('martino-granito',a,(768,768),84);print('granito medio',a.reshape(-1,3).mean(0))

def scrub():
    im=photo(1763);b=(1690,380,2000,560)
    a=np.asarray(im.crop([int(v*S) for v in b])).astype('f')
    b=(20,585,480,690);c=np.asarray(im.crop([int(v*S) for v in b])).astype('f')
    w=min(a.shape[1],c.shape[1]);src=np.concatenate([a[:,:w],c[:,:w]],0);cut=np.zeros(src.shape[:2],bool);cut[a.shape[0]-1:a.shape[0]+1]=True
    red=(src[...,0]>src[...,1]*1.55)&(src[...,0]>120);cut|=nd.binary_dilation(red,iterations=4)
    t=quilt(flatten(src,40,.2),640,block=96,lap=32,tries=500,skip=cut)
    save('martino-matorral',t,(640,640),80);print('matorral medio',t.reshape(-1,3).mean(0))

def house():
    im=photo(1763);k=420/1600;p=lambda x,y:(380+x*k,340+y*k)
    front=quad(im,[p(78,293),p(950,268),p(947,850),p(76,836)],640,416)
    side=quad(im,[p(951,268),p(1466,297),p(1454,838),p(949,852)],384,416)
    roof=quad(im,[p(560,128),p(900,122),p(925,250),p(395,262)],512,256)
    r=flatten(np.asarray(roof),50,.3)
    # la cubierta repite en horizontal: se funden los dos extremos
    lap=96;ramp=np.linspace(0,1,lap)[None,:,None];r[:,:lap]=r[:,-lap:]*(1-ramp)+r[:,:lap]*ramp;r=r[:,:-lap]
    sheet=Image.new('RGB',(1024,672));sheet.paste(front,(0,0));sheet.paste(side,(640,0));sheet.paste(Image.fromarray(r.astype('u1')).resize((1024,256),Image.LANCZOS),(0,416))
    save('martino-casa',sheet.filter(ImageFilter.UnsharpMask(1.2,50,2)),None,86)

jobs=dict(arena=sand,granito=granite,matorral=scrub,casa=house)
for n in (sys.argv[3:] or jobs):jobs[n]()
