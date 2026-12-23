"""Manos sueltas y gesto de saludo para el selector de tripulantes.

Uso: hands.py <id> <abierta|firme|pulgar>. Lee public/tripulacion/<id>.bin, no lo cambia,
y escribe <id>-manos.bin: por cada vértice de las manos, la posición y la normal con los
dedos relajados y con el gesto en la derecha, y la lista del bajo de la chaqueta, que de pie no se dibuja. Solo necesita numpy, scipy y los datos CC0."""
import sys,os,types,math,json,struct
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
try:import bpy
except ImportError:
    # rig.py solo usa de Blender la matriz de giro
    class Matrix:
        @staticmethod
        def Rotation(a,_,v):
            v=np.array(v,float);v/=np.linalg.norm(v);K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]])
            return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
    sys.modules['bpy']=types.ModuleType('bpy');m=types.ModuleType('mathutils');m.Matrix=Matrix;m.Vector=lambda v:v;sys.modules['mathutils']=m
from rig import Person,rot,aim
from mh import OUTPUT
from scipy.spatial import cKDTree
id,gesture=sys.argv[1:3]
p=Person(id)
# grados de cada falange hacia la palma, separación de los dedos y pulgar (delante, palma, índice)
POSE={'suelta':((20,30,18),0,None),'abierta':((-6,3,2),5,None),'firme':((-4,1,1),-3.2,(.86,.10,.50)),'pulgar':(None,0,(.16,-.06,1))}
def pose(right):
    R=dict(p.R);T=dict(p.T)
    for k,sd in ((1,'.L'),(-1,'.R')):
        curls,fan,thumb=POSE[right if sd=='.R' else 'suelta']
        i,q,m=(p.h(f'finger{n}-1{sd}') for n in (2,5,3));w=p.h('wrist'+sd)
        lat=i-q;lat/=np.linalg.norm(lat);f=m-w;f/=np.linalg.norm(f);n=np.cross(f,lat)
        if (p.h('finger1-3'+sd)-w)@n<0:n=-n
        ax=np.cross(f,n);away=np.sign(np.cross(n,f)@lat)
        for b in p.names:
            if not b.endswith(sd) or not b.startswith(('metacarpal','finger')):continue
            par=p.bone(b)['parent'];Rp,Tp=R[par],T[par];h=p.h(b);Rb=Rp
            if b.startswith('finger1'):
                if thumb:
                    d=R['wrist'+sd]@(thumb[0]*f+thumb[1]*n+thumb[2]*lat)
                    Rb=aim(Rp@(p.t(b)-h),d)@Rp
            elif b.startswith('finger'):
                g,j=int(b[6]),int(b[8])
                if curls is None:Rb=p.R[b]
                else:
                    Rb=Rp@rot(ax,curls[j-1]+(g-2)*(2.5 if curls[0]>9 else 0))
                    if j==1 and fan:Rb=Rb@rot(n*away,(3.3-g)*fan)
            R[b]=Rb;T[b]=Rp@h+Tp-Rb@h
    A=np.stack([R[b] for b in p.names]);B=np.stack([T[b] for b in p.names])
    return np.einsum('vb,bij->vij',p.W,A),p.W@B
raw=open(OUTPUT+id+'.bin','rb').read();n=struct.unpack_from('<I',raw,4)[0];H=json.loads(raw[8:8+n]);A=H['arrays']
get=lambda k,t,c:np.frombuffer(raw,t,A[k][1]//np.dtype(t).itemsize,8+n+A[k][0]).reshape(-1,c)
lo,hi=map(np.array,H['box']);P=lo+(hi-lo)*get('position','<u2',3)/65535;N=get('normal','i1',4)[:,:3]/127.
app=lambda v:np.stack([-v[...,0],v[...,2],v[...,1]],-1);M=np.array([[-1,0,0],[0,0,1],[0,1,0]],float)
fingers=p.W[:,[i for i,b in enumerate(p.names) if b.startswith(('finger','metacarpal'))]].sum(1)[:13380]
d,i=cKDTree(app(p.body[:13380])).query(P)
bones=[H['bones'].index('hand.L'),H['bones'].index('hand.R')]
skin,weight=get('skin','u1',4),get('weight','u1',4)
held=(np.isin(skin,bones)*weight.astype(int)).sum(1)>40
v=np.where(held&(d<.0006)&(fingers[i]>.004))[0];i=i[v]
print(id,gesture,len(v),'vértices, ajuste máximo en mm',round(float(d[v].max()*1e3),3),'sin pareja',int((held&(d>=.0006)).sum()))
quads=p.a['faceVerts'].reshape(-1,4).astype(int);quads=quads[(quads<13380).all(1)]
def surface(x):
    n=np.zeros((len(x),3));f=np.cross(x[quads[:,2]]-x[quads[:,0]],x[quads[:,3]]-x[quads[:,1]])
    for k in range(4):np.add.at(n,quads[:,k],f)
    return n/np.maximum(1e-12,np.linalg.norm(n,axis=1,keepdims=True))
out=[]
for g in ('suelta',gesture):
    RB,TB=pose(g);q=app(np.einsum('vij,vj->vi',RB[i],p.rest[i])+TB[i])
    # the skin of the open hand has its own normals: turning those of the fist leaves dark bars at the knuckles
    m=app(surface(np.einsum('vij,vj->vi',RB,p.rest)+TB))[i]
    out+=[np.round((q-P[v])*2e5).astype('<i2'),np.c_[np.round(m*127),np.zeros(len(m))].astype('i1')]
assert max(abs(out[0]).max(),abs(out[2]).max())<32700
# El bajo de la prenda se arrugó sobre el regazo. De pie lo sustituye un faldón que cuelga.
F=get('index','<u2',3).astype(int);_,weld=np.unique(get('position','<u2',3),axis=0,return_inverse=True);weld=weld.ravel()
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
E=weld[np.concatenate([F[:,:2],F[:,1:]])];_,part=connected_components(coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(weld.max()+1,)*2),False);part=part[weld]
share=lambda *n:(np.isin(skin,[k for k,b in enumerate(H['bones']) if b.split('.')[0] in n])*weight.astype(int)).sum(1)/255
sleeve=(share('ua1')>.4)&(d>.002);coat=part==np.bincount(part[sleeve]).argmax()
hip=H['joints']['pelvis'][1];lap=np.where(coat&(share('hand','fa1','fa2')<.1)&((P[:,1]<hip+.045)|(share('th1','th2')>.12)))[0]
print('prenda',int(coat.sum()),'bajo',len(lap))
o=np.argsort(v);v=v[o]
pad=lambda b:b+b'\0'*(-len(b)%4)
open(OUTPUT+id+'-manos.bin','wb').write(struct.pack('<II',0x314f4e4d,len(v))+pad(v.astype('<u2').tobytes())+b''.join(pad(a[o].tobytes()) for a in out)+struct.pack('<I',len(lap))+pad(lap.astype('<u2').tobytes()))
