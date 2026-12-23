"""Centra en el puño el punto por el que pasa la caña.

Uso: agarre.py <id>... Lee <id>.bin, busca en cada mano el hueco que rodean los dedos y
guarda su centro como articulación `grip`. Solo cambia la cabecera. Se pasa después de
bake.py en los cuerpos sin cabeza generada (nemo, capitan), cuyo puño se cerró a ojo."""
import sys,json,struct
import numpy as np
from scipy.spatial import cKDTree
from mh import OUTPUT
for id in sys.argv[1:]:
    path=OUTPUT+id+'.bin';raw=open(path,'rb').read();n=struct.unpack_from('<I',raw,4)[0];H=json.loads(raw[8:8+n]);A=H['arrays']
    get=lambda k,t,c:np.frombuffer(raw,t,A[k][1]//np.dtype(t).itemsize,8+n+A[k][0]).reshape(-1,c)
    lo,hi=map(np.array,H['box']);P=lo+(hi-lo)*get('position','<u2',3)/65535;N=get('normal','i1',4)[:,:3]/127.;s,w=get('skin','u1',4),get('weight','u1',4).astype(int)
    for sd in ('.L','.R'):
        own=((s==H['bones'].index('hand'+sd))*w).sum(1)>200;V,Q=P[own],N[own]
        g,t=(np.array(H['joints'][k+sd],float) for k in ('grip','thumb'));t/=np.linalg.norm(t)
        a=np.cross(t,(0,0,1.));a/=np.linalg.norm(a);c=np.cross(t,a);D=V-g;M=abs(D@t)<.035
        q=np.c_[D@a,D@c][M];nq=np.c_[Q@a,Q@c][M];r=np.linspace(-.035,.035,71);U=np.stack(np.meshgrid(r,r),-1).reshape(-1,2);U=U[np.hypot(*U.T)<.035]
        d,i=cKDTree(q).query(U)
        # aire, no carne, y con mano alrededor
        air=((U-q[i])*nq[i]).sum(1)>0;around=np.array([np.histogram(np.arctan2(*(q-u).T),12,(-np.pi,np.pi))[0].astype(bool).sum() for u in U])
        d=np.where(air&(around>10),d,0);j=d.argmax();new=g+U[j,0]*a+U[j,1]*c
        print(id,sd,'se mueve',((new-g)*1e3).round(1),'mm; radio libre',round(d[j]*1e3,1));H['joints']['grip'+sd]=[round(float(v),5) for v in new]
    head=json.dumps(H,separators=(',',':')).encode();head+=b' '*(-len(head)%4)
    assert n%4==0
    open(path,'wb').write(raw[:4]+struct.pack('<I',len(head))+head+raw[8+n:])
