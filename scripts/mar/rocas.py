"""Roca sumergida para el fondo: las rocas escaneadas, vistas desde arriba.

Uso: python scripts/mar/rocas.py
Lee martino-rocas.bin, martino-roca.webp y martino-roca-relieve.webp, que
scripts/costa/playa/escaneos.py saca de modelos CC0 de Poly Haven, y reparte
las piezas en un mosaico continuo de 34 m. Escribe public/geodata/arrecife.webp:
R, piedra con su sombra. G, altura sobre la arena. B, manchas de alga.
"""
import os,struct
import numpy as np
from PIL import Image
from scipy import ndimage as nd
geo=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/geodata/')
N,SPAN=1024,34.
data=open(geo+'martino-rocas.bin','rb').read()
head=struct.unpack_from('<I',data)[0];sizes=struct.unpack_from(f'<{2*head}I',data,4);at=start=4+8*head
pieces=[]
for k in range(head):
    n,m=sizes[2*k:2*k+2]
    r=np.frombuffer(data,dtype=[('p','<i2',3),('u','<u2',2),('n','i1',3),('_','u1',3)],count=n,offset=at);at+=16*n
    t=np.frombuffer(data,'<u2',m,at).reshape(-1,3);at+=2*m;at+=-(at-start)%4
    pieces.append((r['p']/16383.5,r['u']/65535,r['n']/127,t))
# Los dos frentes de roca se tumban de cara al cielo: son las losas grandes.
for k in (0,1):
    p,u,n,t=pieces[k];w=n.mean(0)/np.linalg.norm(n.mean(0));a=np.cross([0,1,0],w);a/=np.linalg.norm(a);b=np.cross(w,a)
    turn=np.stack([a,w,b],1);p=p@turn;p[:,1]-=np.percentile(p[:,1],50);pieces[k]=(p,u,n@turn,t)
skin=np.asarray(Image.open(geo+'martino-roca.webp').convert('L')).astype('f4')/255
hollow=np.asarray(Image.open(geo+'martino-roca-relieve.webp').convert('RGB')).astype('f4')[...,2]/255
side=skin.shape[0]
tone=np.zeros((N,N),'f4');high=np.full((N,N),-9.,'f4')
random=np.random.default_rng(4871)
cut=pieces[:2]
def lay(piece,x,z,r,yaw,flat,sunk):
    p,uv,normal,faces=piece;c,s=np.cos(yaw),np.sin(yaw)
    px=(x+r*(p[:,0]*c-p[:,2]*s))/SPAN*N;pz=(z+r*(p[:,0]*s+p[:,2]*c))/SPAN*N;py=r*flat*(p[:,1]-sunk)
    # El borde recto de los frentes se hunde en la arena, roto por el ruido.
    if any(piece is q for q in cut):py=py-r*1.5*np.clip(np.hypot(p[:,0],p[:,2])-.62,0,2)**1.2
    light=np.clip(.45+.62*normal[:,1],.2,1.05)
    for a,b,d in faces:
        X=px[[a,b,d]];Z=pz[[a,b,d]];area=(X[1]-X[0])*(Z[2]-Z[0])-(X[2]-X[0])*(Z[1]-Z[0])
        if abs(area)<1e-6:continue
        i,j=np.meshgrid(np.arange(int(X.min()),int(X.max())+2),np.arange(int(Z.min()),int(Z.max())+2))
        u=((i-X[0])*(Z[2]-Z[0])-(X[2]-X[0])*(j-Z[0]))/area;v=((X[1]-X[0])*(j-Z[0])-(i-X[0])*(Z[1]-Z[0]))/area
        ok=(u>=-.001)&(v>=-.001)&(u+v<=1.001)
        if not ok.any():continue
        w=np.stack([1-u-v,u,v],-1)[ok];h=w@py[[a,b,d]];q=w@uv[[a,b,d]]
        ii,jj=i[ok]%N,j[ok]%N;top=h>high[jj,ii]
        tx=np.clip((q[:,0]*side).astype(int),0,side-1);tz=np.clip(((1-q[:,1])*side).astype(int),0,side-1)
        c0=(skin[tz,tx]*(.35+.65*hollow[tz,tx])*(w@light[[a,b,d]]))
        ii,jj,h,c0=ii[top],jj[top],h[top],c0[top];high[jj,ii]=h;tone[jj,ii]=c0
# Grupos de losas y bolos con piedra menuda alrededor, como en las fotos.
for g in range(19):
    gx,gz=random.random(2)*SPAN;axis=random.random()*3.14
    for k in range(random.integers(1,4)):
        lay(pieces[random.integers(0,2)],gx+random.normal(0,1.6),gz+random.normal(0,1.6),1.7+2.1*random.random(),axis+random.normal(0,.3),1.,-.18+.2*random.random())
    for k in range(random.integers(5,10)):
        far=random.normal(0,2.6);wide=random.normal(0,1.2);r=max(.35,2.1*random.random()**1.3*(1.15 if k<2 else .7))
        lay(pieces[random.choice([2,3,4,5])],gx+far*np.cos(axis)-wide*np.sin(axis),gz+far*np.sin(axis)+wide*np.cos(axis),r,random.random()*6.28,.42+.3*random.random(),.05+.3*random.random())
for k in range(150):
    lay(pieces[random.choice([8,9])],*random.random(2)*SPAN,.12+.35*random.random()**2,random.random()*6.28,.7,.1)
# La arena se amontona y se oscurece junto a cada piedra.
bare=high<=0;high=np.maximum(high,0);tone[bare]=0
at=nd.distance_transform_edt(np.pad(bare,64,'wrap'),return_distances=False,return_indices=True)
tone=np.pad(tone,64,'wrap')[tuple(at)][64:-64,64:-64]
tone=np.where(bare,nd.gaussian_filter(tone,5,mode='wrap'),tone)
tone=np.clip(tone/tone[~bare].mean()*.5,0,1)
height=np.sqrt(np.clip(high/1.8,0,1));height=nd.gaussian_filter(height,.8,mode='wrap')
def cloud(cut,seed):
    f=np.fft.fftfreq(N)*N;k=np.hypot(*np.meshgrid(f,f));a=np.fft.fft2(np.random.default_rng(seed).normal(size=(N,N)))
    w=np.real(np.fft.ifft2(a*np.where((k>0)&(k<cut),1/np.maximum(k,1)**1.45,0)));return w/w.std()
weed=np.clip(.5+.19*cloud(130,3),0,1)
image=Image.fromarray((np.stack([tone,height,weed],-1)*255+.5).astype('u1'))
image.save(geo+'arrecife.webp',quality=78,method=6)
print(os.path.getsize(geo+'arrecife.webp'),'roca',round(float((~bare).mean()),3))
