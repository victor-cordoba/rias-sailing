"""El pantalón, siempre por debajo de la prenda de arriba.

Uso: capas.py <id> <posturas.json>, una sola vez y al final: drape.py necesita el pantalón sin mover. Las dos prendas se
simulan en una sola postura; al colgarse por la banda cada una sigue a sus huesos y el pantalón
asomaba por el bajo. posturas.mjs escribe las posturas del juego y aquí se mide en todas cuánto
asoma. Primero se hunde hasta 25 mm el pantalón tapado, en la dirección que pide cada postura; y el
bajo de la prenda se abre hasta 22 mm si se mete en la cadera. El archivo guarda lo que aún asoma en `under` y el material dibuja el pantalón esa distancia más
lejos de la cámara: su silueta no cambia y la prenda de encima siempre lo tapa."""
import sys,struct,json,pickle,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import TMP,OUTPUT
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix,diags
from mathutils import Vector
from mathutils.bvhtree import BVHTree
id=sys.argv[1];path=OUTPUT+id+'.bin'
raw=open(path,'rb').read();n=struct.unpack_from('<I',raw,4)[0];H=json.loads(raw[8:8+n]);A=H['arrays']
get=lambda k,t,c:np.frombuffer(raw,t,A[k][1]//np.dtype(t).itemsize,8+n+A[k][0]).reshape(-1,c)
lo,hi=map(np.array,H['box']);P=lo+(hi-lo)*get('position','<u2',3)/65535;F=get('index','<u2',3).astype(int);F=F[:H['body']//3]
skin,weight=get('skin','u1',4),get('weight','u1',4)/255.
app=lambda v:np.stack([-v[...,0],v[...,2],v[...,1]],-1)
info=pickle.load(open(f'{TMP}/bake-{id}.pkl','rb'))['info']
class Cloth:
    def __init__(s,k):
        # vertices split at the seams of the atlas share one place on the cloth
        d,near=cKDTree(app(info[k]['q'])).query(P);s.own=np.nonzero(d<.0004)[0]
        _,s.of=np.unique(near[s.own],return_inverse=True);s.first=np.unique(s.of,return_index=True)[1];s.one=s.own[s.first]
        m=np.full(len(P),-1);m[s.own]=s.of;T=m[F];s.T=T[(T>=0).all(1)];s.q=P[s.one].copy();s.n=len(s.q)
        e=np.concatenate([s.T[:,[0,1]],s.T[:,[1,2]],s.T[:,[2,0]]]);u,c=np.unique(np.sort(e,1),axis=0,return_counts=True)
        s.edge=np.zeros(s.n,bool);s.edge[np.unique(u[c==1])]=True;e=np.concatenate([u,u[:,::-1]])
        a=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(s.n,s.n)).tocsr();s.mean=diags(1/np.maximum(1,np.asarray(a.sum(1)).ravel()))@a
    def pose(s,M):
        W=np.zeros((s.n,4,4))
        for a in range(4):W+=weight[s.one,a,None,None]*M[skin[s.one,a]]
        return np.einsum('vij,vj->vi',W[:,:3,:3],s.q)+W[:,:3,3],W[:,:3,:3]
    def normals(s,q):
        c=np.cross(q[s.T[:,1]]-q[s.T[:,0]],q[s.T[:,2]]-q[s.T[:,0]]);m=np.zeros_like(q)
        for a in range(3):np.add.at(m,s.T[:,a],c)
        return m/np.maximum(1e-12,np.linalg.norm(m,axis=1,keepdims=True))
low,top=Cloth('trousers'),Cloth('jacket')
poses=[(k,np.array(m).reshape(-1,4,4).transpose(0,2,1)) for k,m in json.load(open(sys.argv[2]))]
GAP=.004;TOP=.045 # metres; crew-body.ts reads the same top
# what the jacket covers in the bound pose, and how far inside its hem
nl,nt=low.normals(low.q),top.normals(top.q);tree=BVHTree.FromPolygons(top.q.tolist(),top.T.tolist());hem=cKDTree(top.q[top.edge])
cover=np.zeros(low.n,bool);over=np.zeros((low.n,3))
for i in range(low.n):
    c,_,f,d=tree.find_nearest(Vector(low.q[i]));over[i]=c;o=over[i]-low.q[i]
    cover[i]=d<.06 and hem.query(np.array(c))[0]>.004 and o@nt[top.T[f]].sum(0)>0 and o@nl[i]>0
t0,q0=top.q.copy(),low.q.copy()
def crossing(M):
    """How far each trouser vertex pokes out of the jacket, and the way back in, in the bound pose."""
    a,Wa=low.pose(M);b,Wb=top.pose(M);nb=top.normals(b);t=BVHTree.FromPolygons(b.tolist(),top.T.tolist())
    out=np.zeros(low.n);way=np.zeros((low.n,3))
    for i in np.nonzero(cover)[0]:
        c,nn,f,d=t.find_nearest(Vector(a[i]),.06)
        if c is None:continue
        T=top.T[f];v=T[np.argmin(((b[T]-np.array(c))**2).sum(1))];up=nb[T].mean(0);up/=np.linalg.norm(up);s=(a[i]-np.array(c))@up
        # the same stretch of jacket that lies over it, not another fold
        if s+GAP>0 and np.linalg.norm(t0[v]-over[i])<.07:out[i]=s+GAP;way[i]=np.linalg.solve(Wa[i],-up)
    return out,way
def report(when):
    r=[(k,crossing(M)[0]) for k,M in poses];w=sorted(((int((o>GAP+.001).sum()),round(o.max()*1e3),k) for k,o in r),reverse=True)
    print(id,when,'vértices que asoman',sum(x[0] for x in w),w[:4],flush=True)
SWAP=id in('gabi','patoso','ventas') # the coats and the fleece already clear the hips
if SWAP:report('antes')
# On all fours, crossing the trampoline, the cloth folds too much to ask it anything.
upright=[M for k,M in poses if SWAP and not k.startswith(('cat1 0','cat-1 0'))];sunk=np.zeros_like(q0)
for turn in range(9):
    pull,much=np.zeros_like(q0),np.zeros(low.n)
    for M in upright:o,way=crossing(M);pull+=(o*o)[:,None]*way;much+=o
    pull*=1.2/np.maximum(much,1e-9)[:,None]
    for _ in range(3):pull=.5*pull+.5*(low.mean@pull)
    sunk+=pull;sunk*=np.minimum(1,.025/np.maximum(np.linalg.norm(sunk,axis=1),1e-9))[:,None];low.q=q0+sunk
if SWAP:report('hundido')
# The other way round: a hem that slides over the hip must not dive into the trousers.
near=np.nonzero(hem.query(top.q)[0]<.075)[0];fade=np.zeros(top.n);fade[near]=np.clip(1.6-hem.query(top.q[near])[0]/.045,0,1)
outside=BVHTree.FromPolygons(low.q.tolist(),low.T.tolist());spot=np.array([outside.find_nearest(Vector(x))[0] for x in top.q[near]])
near,spot=(x[np.linalg.norm(spot-top.q[near],axis=1)<.05] for x in (near,spot))
def dive(M):
    a,_=low.pose(M);b,Wb=top.pose(M);na=low.normals(a);t=BVHTree.FromPolygons(a.tolist(),low.T.tolist());out=np.zeros(top.n);way=np.zeros((top.n,3))
    for i,x in zip(near,spot):
        c,_,f,d=t.find_nearest(Vector(b[i]),.06)
        if c is None:continue
        T=low.T[f];up=na[T].mean(0);up/=np.linalg.norm(up);s=(np.array(c)-b[i])@up
        if s+GAP>0 and np.linalg.norm(low.q[T].mean(0)-x)<.08:out[i]=s+GAP;way[i]=np.linalg.solve(Wb[i],up)
    return out,way
def diving(when):print(id,when,'el bajo se hunde',sum(int((dive(M)[0]>GAP+.001).sum()) for M in upright),'máximo mm',round(1e3*max(dive(M)[0].max() for M in upright)),flush=True)
if SWAP:diving('antes')
flare=np.zeros_like(t0)
for turn in range(9):
    push,much=np.zeros_like(t0),np.zeros(top.n)
    for M in upright:o,way=dive(M);push+=(o*o)[:,None]*way;much+=o
    push*=1.3/np.maximum(much,1e-9)[:,None]
    for _ in range(3):push=.5*push+.5*(top.mean@push)
    flare+=push*fade[:,None];flare*=np.minimum(1,.022/np.maximum(np.linalg.norm(flare,axis=1),1e-9))[:,None];top.q=t0+flare
if SWAP:diving('abierto');report('abierto')
# The furthest it pokes in any posture, spread to the neighbours and a little past the hem.
need=np.zeros(low.n)
for k,M in poses if SWAP else ():need=np.maximum(need,crossing(M)[0])
wide=np.where(cover&SWAP,np.maximum(need+.006,.012),0)
for _ in range(5):wide=np.maximum(wide,.86*(low.mean@wide))
for _ in range(3):wide=.5*wide+.5*(low.mean@wide)
wide=np.minimum(np.maximum(wide,need*cover),TOP)
print('retranqueo mm: máximo',round(wide.max()*1e3),'vértices',int((wide>.001).sum()),'sin cubrir',int((need>TOP).sum()))
# Shins and socks inside the trouser leg must not show through a bent knee.
leg=np.zeros(len(P));T=F[~np.isin(F,np.concatenate([low.own,top.own])).any(1)];shin=[i for i,b in enumerate(H['bones']) if b.startswith(('shin','foot','th'))]
share=(np.isin(skin,shin)*weight).sum(1);mine=np.intersect1d(np.unique(T),np.nonzero(share>.5)[0])
cuffs=low.q[low.edge];pipe=BVHTree.FromPolygons(low.q.tolist(),low.T.tolist());nq=low.normals(low.q)
for i in mine:
    c,_,f,d=pipe.find_nearest(Vector(P[i]),.09)
    if c is None:continue
    if (np.array(c)-P[i])@nq[low.T[f]].mean(0)>-.004:
        # An instep stays under the front of the hem, a sole keeps its place on the deck.
        far=np.linalg.norm(cuffs-P[i],axis=1);edge=cuffs[far.argmin(),1]
        leg[i]=.026*max(np.clip((far.min()-.012)/.03,0,1),np.clip((P[i,1]-edge+.012)/.02,0,1))
# The sock was as stiff as the shoe and its top came through the cloth when
# the ankle turned: above the joint it goes with the shin.
sock=np.zeros(0,int);skin,weight=skin.copy(),weight.copy()
if 'shoes' in info:
    J_=H['joints'];assert P[np.argmin(((P-J_['foot.L'])**2).sum(1)),0]*J_['foot.L'][0]>0
    sock=np.nonzero(cKDTree(app(info['shoes']['q'])).query(P)[0]<.0004)[0]
    for i in sock:
        side='.L' if P[i,0]*J_['foot.L'][0]>0 else '.R';up=np.clip((P[i,1]-J_['foot'+side][1]+.008)/.04,0,1);up=round(255*up*up*(3-2*up))/255
        skin[i]=[H['bones'].index('foot'+side),H['bones'].index('shin'+side),0,0];weight[i]=[1-up,up,0,0]
# The end of the neckerchief stood over the mouth when he leant back: it drops with the chin.
if 'tail' in info:
    b_=[H['bones'].index(k) for k in ('chest','neck','head')];own=np.nonzero(cKDTree(app(info['tail']['q'])).query(P)[0]<.0004)[0]
    y=P[own,1];up=(y-y.min())/np.ptp(y);print('pañuelo',np.round([y.min(),y.max(),H['joints']['neck'][1],H['joints']['head'][1]],3))
    skin[own]=[*b_,0];weight[own]=np.round(np.c_[.45-.45*up,.55+0*up,.45*up,0*up]*255)/255;weight[own,0]=1-weight[own,1]-weight[own,2]
print('pierna tapada',int((leg>.001).sum()),'de',len(mine))
if '--medir' in sys.argv:sys.exit()
under=np.zeros(len(P));under[low.own]=wide[low.of];under=np.maximum(under,leg)
Q=P.copy();Q[low.own]=low.q[low.of];Q[top.own]=top.q[top.of];lo,hi=np.minimum(lo,Q.min(0)),np.maximum(hi,Q.max(0));H['box']=[lo.round(5).tolist(),hi.round(5).tolist()];lo,hi=map(np.array,H['box'])
arrays={k:raw[8+n+o:8+n+o+c] for k,(o,c) in A.items() if k!='under'}
index=arrays.pop('index');arrays['skin']=skin.astype('u1').tobytes();arrays['weight']=np.round(weight*255).astype('u1').tobytes();arrays['position']=np.round(np.clip((Q-lo)/(hi-lo),0,1)*65535).astype('<u2').tobytes();arrays['under']=np.round(under/TOP*255).astype('u1').tobytes();arrays['index']=index
A.clear();B=b''
for k,b in arrays.items():A[k]=[len(B),len(b)];B+=b+b'\0'*(-len(b)%4)
j=json.dumps(H,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
open(path,'wb').write(raw[:4]+struct.pack('<I',len(j))+j+B)
