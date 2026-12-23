"""Seamless relief of scrub canopy and split granite: slopes in red and green, shade in blue."""
import numpy as np,os
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/geodata/');N=1024;g=np.random.default_rng(4);y,x=np.mgrid[0:N,0:N]/N
def noise(f,seed,oct=5,gain=.5,ridge=False):
    out=0;amp=1
    for o in range(oct):
        k=int(f*2**o);r=np.random.default_rng(seed+o).normal(0,1,(k,k));a=nd.zoom(np.pad(r,3,mode='wrap'),N/k,order=3,mode='grid-wrap',grid_mode=True);m=int(round(3*N/k));a=a[m:m+N,m:m+N];a/=a.std()
        out=out+amp*(1-np.abs(a)*1.3 if ridge else a);amp*=gain
    return out
def cells(n,seed,wx=0,wy=0,k=2,stretch=1):
    p=np.random.default_rng(seed).random((n,2));q=np.concatenate([p+[i,j] for i in(-1,0,1) for j in(-1,0,1)]);q=q*[1,stretch];d,i=cKDTree(q).query(np.stack([(x+wx).ravel(),((y+wy)*stretch).ravel()],1),k);return d.reshape(N,N,k),(i%n).reshape(N,N,k)
def save(name,h,shade,strength):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*strength;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*strength;l=np.sqrt(gx**2+gy**2+1)
    Image.fromarray((np.clip(np.stack([-gx/l*.5+.5,-gy/l*.5+.5,shade],-1),0,1)*255+.5).astype('u1')).save(OUT+name+'.webp',quality=80,method=6)
# crowns of heath, gorse and young pine seen from above, with gaps between them
w=noise(30,1,5,.7)*.0042;v=noise(30,9,5,.7)*.0042;H=np.zeros((N,N));tone=np.zeros((N,N));dome=np.zeros((N,N))
for n,s,r in((260,2,.052),(900,3,.029),(2600,5,.016)):
    d,i=cells(n,s,w,v,1);R=r*np.random.default_rng(s).uniform(.35,1.1,n)[i[...,0]];z=np.sqrt(np.clip(1-(d[...,0]/R)**2,0,1))*R;t=np.random.default_rng(s+50).uniform(-1,1,n)[i[...,0]];m=z>H;H=np.where(m,z,H);tone=np.where(m,t,tone);dome=np.where(m,z/R,dome)
H=H*N+noise(90,20,4,.7)*1.25*(H>.0005);bl=nd.gaussian_filter(H,7,mode='wrap');ao=np.clip(.5+(H-bl)/26,0,1);dark=np.clip(H/9,0,1)
save('monte',H,np.clip((.10+.62*dome**1.3+.10*dark+.34*(ao-.5)+.10*tone*(H>0)+.055*noise(120,31,3)),0,1),.55)
# granite: big joints, exfoliated plates and grain
wx=noise(6,40,6,.6)*.026;wy=noise(6,50,6,.6)*.026;d1,i1=cells(30,60,wx,wy,2,1.0);d2,i2=cells(300,61,wx*.8,wy*.8,2,2.0);e1=d1[...,1]-d1[...,0];e2=d2[...,1]-d2[...,0]
t1=np.random.default_rng(1).uniform(-1,1,30)[i1[...,0]];t2=np.random.default_rng(2).uniform(-1,1,300)[i2[...,0]]
open1=np.clip(noise(4,200,3)*.7+.5,0,1);f1=1-(1-np.clip(e1/.012,0,1))*open1;f2=1-(1-np.clip(e2/.006,0,1))*np.clip(noise(6,210,3)*.6+.2,0,1);h=13*t1+15*np.sqrt(f1)+6*t2+3.5*np.sqrt(f2)+13*noise(6,70,8,.60)+6*noise(9,90,7,.62,True);h=nd.gaussian_filter(h,.8,mode='wrap')
ao=np.clip(.5+(h-nd.gaussian_filter(h,9,mode='wrap'))/34,0,1);lich=np.clip(noise(9,120,6,.65)-.5,0,1)
save('roca',h,np.clip(.50+.55*(ao-.5)-.16*(1-f1)-.07*(1-f2)+.07*np.clip(noise(4,300,6,.6),-2,2)+.05*t1+.045*t2-.16*lich+.04*noise(180,130,2),0,1),.34)
