"""Where a generated head ends, and what the crop leaves below the hair."""
import numpy as np
def slant(p,chin,made):
    """Height over the cut: it climbs from the throat and levels off at `tope`,
    under the hairline of the nape and the brim of a cap worn backwards."""
    return p[...,2]-chin[2]-np.minimum((p[...,1]-chin[1])*.62-made['corte'],made.get('tope',9))
def visor(p,tone,body,marks,made):
    """The brim of that cap, on the dense model: whatever stands off the nape
    behind the ears and below the crown, unless it is skin."""
    if 'gorra' not in made:return np.zeros(len(p),bool)
    from scipy.spatial import cKDTree
    ear,chin=marks[234],marks[152];k=(p[:,1]>ear[1]+.066)&(p[:,2]<ear[2]+.045)&(p[:,2]>chin[2]+.030)&(tone[:,0]-tone[:,1]<.06)
    k[k]=(cKDTree(body).query(p[k])[0]>.020)|(p[k,1]>chin[1]+.192);return k
AXIS=.105 # the brim is measured round a vertical line this far behind the chin
seam=lambda a:np.interp(abs(a),[0,30,45,60,75],[.106,.108,.111,.117,.127])
def round_(p,chin):
    d=p-chin;return np.degrees(np.arctan2(d[:,0],d[:,1]-AXIS)),np.hypot(d[:,0],d[:,1]-AXIS),d[:,2]
def layers(p,peak,chin):
    """The generated brim is several torn sheets: all of them, to be replaced."""
    a,r,z=round_(p,chin);return (z<seam(a)+.003)&(r>.0885)&((abs(a)<62)|(abs(a)<76)&peak)
def sheet(tree,chin,nu=45,nv=13):
    """One clean brim over the outer sheet: points of both sides and faces."""
    from mathutils import Vector
    wide=lambda z:np.interp(z,[.050,.053,.056,.060,.066,.072,.09,.11,.130],[43,50,54,57,60,62,66,70,74]);f=np.linspace(-1,1,nu);t=np.linspace(0,1,nv);A=np.zeros((nv,nu));Z=A.copy();R=np.full((nv,nu),np.nan)
    for j in range(nv):
        for i in range(nu):
            z=.09
            for _ in range(12):a=f[i]*wide(z);z=(seam(a)+.0055)*(1-t[j])+.0515*t[j]
            A[j,i],Z[j,i]=a,z;d=np.array([np.sin(np.radians(a)),np.cos(np.radians(a)),0]);o=chin+[0,AXIS,z];h=tree.ray_cast(Vector(o+d*.3),Vector(-d))[0]
            if h is not None:R[j,i]=np.linalg.norm(np.array(h)-o)
    R[R<.098]=np.nan;ok=~np.isnan(R)
    for j in range(nv):R[j]=np.interp(f,f[ok[j]],R[j,ok[j]])
    from scipy.ndimage import median_filter,gaussian_filter
    R[0]+=.0006;R[1]+=.0012;R[1:]=gaussian_filter(median_filter(R[1:],(3,5),mode='nearest'),(.6,1.2),mode='nearest')
    p=chin+np.stack([R*np.sin(np.radians(A)),AXIS+R*np.cos(np.radians(A)),Z],-1);n=np.cross(np.gradient(p,axis=1),np.gradient(p,axis=0));n/=np.linalg.norm(n,axis=-1,keepdims=True);n*=np.sign((n*(p-chin-[0,AXIS,0])).sum(-1).mean())
    edge=np.zeros((nv,nu));edge[-1]=1;edge[:,[0,-1]]=1;thick=.0042;low=p-n*thick
    k=np.arange(nv*nu).reshape(nv,nu);q=np.stack([k[:-1,:-1],k[:-1,1:],k[1:,1:],k[1:,:-1]],-1).reshape(-1,4)
    ring=np.r_[k[:,0],k[-1,1:],k[::-1,-1][1:]];out=np.zeros((nv,nu,3));out[-1]+=[0,0,-1];out[:,0]+=(p[:,0]-p[:,1])/np.linalg.norm(p[:,0]-p[:,1],axis=1,keepdims=True);out[:,-1]+=(p[:,-1]-p[:,-2])/np.linalg.norm(p[:,-1]-p[:,-2],axis=1,keepdims=True);out/=np.maximum(1e-9,np.linalg.norm(out,axis=-1,keepdims=True))
    mid=(p-n*thick/2+out*.0016).reshape(-1,3)[ring];N=nv*nu;m=2*N+np.arange(len(ring))
    F=[tuple(x) for x in q]+[tuple(x[::-1]+N) for x in q]+[(ring[i],m[i],m[i+1],ring[i+1]) for i in range(len(ring)-1)]+[(m[i],ring[i]+N,ring[i+1]+N,m[i+1]) for i in range(len(ring)-1)]
    rows=np.zeros((nv,nu),bool);rows[-2:]=1;rows[:3]=1;rows[:,:2]=1;rows[:,-2:]=1;return np.concatenate([p.reshape(-1,3),low.reshape(-1,3),mid]),F,np.r_[rows.ravel(),np.ones(N+len(ring),bool)]
def brim(K,T):
    """Faces of the brim among those of the light head."""
    return T.min(1)>=(int(K['visera']) if 'visera' in K else 1<<30)
def fill(uv,n):
    """Texels under some triangles of the layout."""
    from PIL import Image,ImageDraw
    from scipy.ndimage import binary_dilation
    m=Image.new('L',(n,n));d=ImageDraw.Draw(m)
    for t in uv:d.polygon([(x*n,(1-y)*n) for x,y in t],fill=1,outline=1)
    return binary_dilation(np.asarray(m)>0,iterations=2)
def scraps(c,tone,marks,made):
    """Faces, by centre and colour, that are torn bits of neck: the body has its own."""
    skin=(tone[:,0]-tone[:,2]>.10)&(tone.mean(1)>.22)
    if not made.get('placas'):return skin&(c[:,1]>marks[234][1]+.030)&(c[:,2]<marks[234][2]-.02)&bool(made.get('nuca'))
    back=c[:,1]>marks[152][1]+.0925
    return back&(c[:,2]<marks[152][2]+.074)&(tone[:,0]-tone[:,2]>.10)&(tone.mean(1)>.22)|back&(c[:,2]<marks[152][2]+.082)&(tone.mean(1)>.30)
