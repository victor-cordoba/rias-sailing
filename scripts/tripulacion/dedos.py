"""Dedos articulados: huesos, pesos y posturas de las dos manos.

Uso: dedos.py <id>. Lee public/tripulacion/<id>.bin, no lo cambia, y escribe <id>-dedos.bin:
los huesos de cada dedo con su eje de giro, las posturas (puño del archivo, suelta, cerrada y
peineta) como giros de cada hueso respecto a su padre, y, por cada vértice de las manos, su
posición con la mano plana, la parte que no depende de los dedos y sus cuatro huesos.
El juego gira los huesos de una postura a otra (src/crew-fingers.ts): los dedos se doblan por
sus nudillos y no se encogen por el camino. Solo necesita numpy, scipy y los datos CC0."""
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
from scipy.spatial.transform import Rotation
id=sys.argv[1]
p=Person(id)
M=np.array([[-1,0,0],[0,0,1],[0,1,0]],float) # del cuerpo a los ejes del juego
# Grados de cada falange hacia la palma (índice, corazón, anular, meñique), abanico y pulgar.
# El abanico ya no se usa: cada dedo gira por el eje con que el modelo cierra la mano.
# El pulgar apunta cada falange hacia (dedos, palma, índice). Con el corazón estirado, el anular
# y el índice no cierran del todo: comparten tendones con él.
# No se cierran más: con unos grados de más la yema cruza la palma y asoma por el dorso.
FIST=((76,82,28),(82,84,34),(80,84,34),(78,80,30))
# El pulgar se dobla por delante de los dedos cerrados y se apoya en ellos: desde el dorso casi no asoma.
THUMB=((.60,.55,.55),(.45,.25,-.85),(.15,-.10,-.98))
POSES={
    'suelta':([(20+2.5*(g-2),30+2.5*(g-2),18+2.5*(g-2)) for g in (2,3,4,5)],0,None),
    'cerrada':(FIST,-7,THUMB),
    'peineta':(((70,84,28),(-6,2,3),(68,88,40),(76,80,30)),-7,THUMB),
}
names=['puño']+list(POSES)
bones=[];parent=[];pivot=[];palm=[];finger=[];quats={n:[] for n in names};chunks=[]
raw=open(OUTPUT+id+'.bin','rb').read();n=struct.unpack_from('<I',raw,4)[0];H=json.loads(raw[8:8+n]);A=H['arrays']
get=lambda k,t,c:np.frombuffer(raw,t,A[k][1]//np.dtype(t).itemsize,8+n+A[k][0]).reshape(-1,c)
lo,hi=map(np.array,H['box']);P=lo+(hi-lo)*get('position','<u2',3)/65535
d,near=cKDTree((p.body[:13380])@M.T).query(P)
skin,weight=get('skin','u1',4),get('weight','u1',4)
quads=p.a['faceVerts'].reshape(-1,4).astype(int);quads=quads[(quads<13380).all(1)]
def surface(x):
    n=np.zeros((len(x),3));f=np.cross(x[quads[:,2]]-x[quads[:,0]],x[quads[:,3]]-x[quads[:,1]])
    for k in range(4):np.add.at(n,quads[:,k],f)
    return n/np.maximum(1e-12,np.linalg.norm(n,axis=1,keepdims=True))
flat=surface(p.rest)
for sd in ('.L','.R'):
    W='wrist'+sd;Rw,Tw=p.R[W],p.T[W];B=M@Rw
    place=lambda x:(x@Rw.T+Tw)@M.T
    own=[b for b in p.names if b.endswith(sd) and b.startswith(('metacarpal','finger'))]
    depth=lambda b:0 if b not in own else 1+depth(p.bone(b)['parent'])
    own=sorted(own,key={b:depth(b) for b in own}.get) # los padres, antes que sus hijos
    i,q,m=(p.h(f'finger{k}-1{sd}') for k in (2,5,3));w=p.h(W)
    lat=i-q;lat/=np.linalg.norm(lat);f=m-w;f/=np.linalg.norm(f);nrm=np.cross(f,lat)
    if (p.h('finger1-3'+sd)-w)@nrm<0:nrm=-nrm
    ax=np.cross(f,nrm);away=np.sign(np.cross(nrm,f)@lat)
    # Giro de cada hueso respecto a la mano plana, en los ejes de la mano en reposo.
    # El puño del archivo ya dobla las falanges de cada dedo por su propio eje, con los dedos
    # paralelos: las demás posturas giran por ese mismo eje (el nudillo, por el de la falange
    # siguiente), más o menos grados, y así los dedos no se abren hacia los lados al cerrar.
    grip={b:Rw.T@p.R[b] for b in own}
    def hinge(b):
        v=Rotation.from_matrix(grip.get(p.bone(b)['parent'],np.eye(3)).T@grip[b]).as_rotvec();a=np.linalg.norm(v)
        return v/a,math.degrees(a)
    def pose(name):
        Q={}
        for b in own:
            par=p.bone(b)['parent'];Qp=Q.get(par,np.eye(3))
            if name=='puño':Q[b]=grip[b];continue
            curls,fan,thumb=POSES[name];Qb=Qp@grip.get(par,np.eye(3)).T@grip[b] if b.startswith('metacarpal') else Qp
            if b.startswith('finger1'):
                if thumb:
                    t=thumb[int(b[8])-1];Qb=aim(Qp@(p.t(b)-p.h(b)),t[0]*f+t[1]*nrm+t[2]*lat)@Qp
            elif b.startswith('finger'):
                g,j=int(b[6]),int(b[8]);Qb=Qp@rot(hinge(b[:8]+str(max(2,j))+b[9:])[0],curls[g-2][j-1])
            Q[b]=Qb
        return Q
    base=len(bones);palm.append([round(float(x),5) for x in B@nrm]) # hacia fuera de la palma, con el cuerpo del archivo
    for name in names:
        Q=pose(name)
        for b in own:
            par=p.bone(b)['parent'];Qp=Q.get(par,np.eye(3))
            quats[name].append(Rotation.from_matrix(B@Qp.T@Q[b]@B.T).as_quat())
    for b in own:
        par=p.bone(b)['parent'];parent.append(base+own.index(par) if par in own else -1)
        pivot.append(place(p.h(b)));finger.append(int(b[6]) if b.startswith('finger') else int(b[10])+1)
    bones+=own
    col=[p.names.index(b) for b in own];share=p.W[:,col]
    hand=H['bones'].index('hand'+sd);held=(np.isin(skin,[hand])*weight.astype(int)).sum(1)>40
    v=np.where(held&(d<.0006)&(share.sum(1)[near]>.004))[0];src=near[v]
    # Los cuatro huesos de dedo que más pesan; el resto del peso se queda con la mano.
    ws=share[src];top=np.argsort(-ws,1)[:,:4];wt=np.take_along_axis(ws,top,1);lost=ws.sum(1)-wt.sum(1)
    rest=place(p.rest[src])
    R0=np.einsum('ij,bjk,lk->bil',M,np.stack([p.R[b] for b in own]),M);T0=np.stack([p.T[b] for b in own])@M.T
    # Los pesos se guardan en un byte. Lo que no depende de los dedos se calcula con esos mismos
    # pesos ya redondeados: así, con el puño del archivo, cada vértice vuelve justo a su sitio.
    wt=np.round(wt*255)/255;flatly=p.rest[src]@M.T
    still=(np.einsum('vij,vj->vi',p.RB[src],p.rest[src])+p.TB[src])@M.T
    for k in range(4):still-=wt[:,k,None]*(np.einsum('vij,vj->vi',R0[top[:,k]],flatly)+T0[top[:,k]])
    print(id,sd,len(v),'vértices,',len(own),'huesos; peso de dedos que no cabe en cuatro huesos',round(float(lost.max()),4))
    o=np.argsort(v)
    chunks.append((v[o],rest[o],still[o],(flat[src]@B.T)[o],top[o]+base,wt[o]))
pad=lambda b:b+b'\0'*(-len(b)%4)
V=np.concatenate([c[0] for c in chunks]);cat=lambda k:np.concatenate([c[k] for c in chunks])
body=[V.astype('<u2').tobytes(),cat(1).astype('<f4').tobytes(),cat(2).astype('<f4').tobytes(),
    np.c_[np.round(cat(3)*127),np.zeros(len(V))].astype('i1').tobytes(),cat(4).astype('u1').tobytes(),
    np.round(cat(5)*255).astype('u1').tobytes(),np.array(pivot).astype('<f4').tobytes(),
    np.array([quats[k] for k in names]).astype('<f4').tobytes()]
head=json.dumps({'vertices':len(V),'left':len(chunks[0][0]),'body':H['vertices'],'bones':bones,'parent':parent,'finger':finger,'palm':palm,'poses':names},ensure_ascii=False).encode()
head+=b' '*(-len(head)%4)
open(OUTPUT+id+'-dedos.bin','wb').write(struct.pack('<II',0x31444544,len(head))+head+b''.join(pad(b) for b in body))
print(id,'dedos',sum(len(pad(b)) for b in body)+len(head)+8,'bytes')
