"""La misma ropa con el cuerpo de pie.

Uso: drape.py <id>, después de bake.py, paint.py y hands.py. La prenda del archivo se arrugó
sentada; aquí el pantalón y el bajo de la chaqueta caen otra vez sobre el cuerpo erguido. El
resultado se devuelve a la postura del archivo y se añade a <id>-manos.bin como una lista de
vértices con su posición y su normal, para que los mismos huesos lo lleven a su sitio."""
import sys,struct,json,pickle;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from compose import *
from cloth import *
from scipy.spatial import cKDTree
from mathutils.bvhtree import BVHTree
STEP=2e-5 # metres per unit of the stored position
id=sys.argv[1];frames=int(sys.argv[2]) if len(sys.argv)>2 else 40
bare=id=='patoso';neck_=None
raw=open(OUTPUT+id+'.bin','rb').read();n=struct.unpack_from('<I',raw,4)[0];H=json.loads(raw[8:8+n]);A=H['arrays']
get=lambda k,t,c:np.frombuffer(raw,t,A[k][1]//np.dtype(t).itemsize,8+n+A[k][0]).reshape(-1,c)
lo,hi=map(np.array,H['box']);P=lo+(hi-lo)*get('position','<u2',3)/65535;skin,weight=get('skin','u1',4),get('weight','u1',4)/255.
app=lambda v:np.stack([-v[...,0],v[...,2],v[...,1]],-1)
D=pickle.load(open(f'{TMP}/bake-{id}.pkl','rb'))
bpy.ops.wm.open_mainfile(filepath=f'{TMP}/{id}.blend');p=Person(id);O=bpy.data.objects
for o in O:
    for m in list(o.modifiers):o.modifiers.remove(m)
    o.vertex_groups.clear()
hip,neck=D['hip'],D['neck'];G=p.G[:13380]
sat={k:co(O[k]) for k in ('trousers','jacket')}
body=O['skin'];setco(body,p.rest[:13380])
def stand(ob,off,smooth,**k):
    R=attr(ob,'rest').astype(float);q=relax(ob,R,smooth,boundary(ob));setco(ob,q);v=relax(ob,normals(ob),6);v/=np.linalg.norm(v,axis=1,keepdims=True)
    setco(ob,q+v*np.reshape(off(R),(-1,1)))
    bd=boundary(ob);pin=np.where(bd,1.,0)
    if ob.name=='jacket':pin=np.where(R[:,2]<hip+.10,0.,pin);pin=np.maximum(pin,smooth01(hip+.24,hip+.34,R[:,2])) # only the lower half is wanted
    simulate(ob,body,pin,frames=frames,**k)
tr,jk=O['trousers'],O['jacket']
stand(tr,lambda R:.013+.006*smooth01(hip-.2,hip-.5,R[:,2]),14,grow=-.06,bend=2.5,gravity=.8)
active(tr);tr.modifiers.new('col','COLLISION');tr.collision.thickness_outer=.004;tr.collision.cloth_friction=8
if bare:stand(jk,lambda R:.014+.014*smooth01(hip+.22,hip,R[:,2]),14,grow=-.03,bend=1.5,gravity=1,mass=.15)
else:stand(jk,lambda R:.021+.012*smooth01(hip+.1,hip-.04,R[:,2]),26,grow=-.04,bend=4,gravity=.8,stiff=22,mass=.3)
for o in (tr,jk):setco(o,relax(o,co(o),2,boundary(o)))
even_edge(jk,10)
# rigid move of every bone from the standing body to the seated one
B=np.zeros((len(H['bones']),4,4))
for i,b in enumerate(H['bones']):
    j=BONES.index(b);w=G[:,j]*(G[:,j]>.5*G[:,j].max());a,c=p.rest[:13380],p.body[:13380];w=w/w.sum();ma,mc=w@a,w@c
    U,_,V=np.linalg.svd(((a-ma)*w[:,None]).T@(c-mc));R=V.T@np.diag([1,1,np.sign(np.linalg.det(V.T@U.T))])@U.T;B[i,:3,:3]=R;B[i,:3,3]=mc-R@ma;B[i,3,3]=1
inv=np.linalg.inv(B);index=[];pos=[];nor=[]
for k in ('trousers','jacket'):
    I=D['info'][k];ob=O[k];me=ob.data;d,v=cKDTree(app(I['q'])).query(P);own=np.nonzero(d<.0004)[0];v=v[own]
    T=[];[T.extend(((f.vertices[0],f.vertices[a],f.vertices[a+1]) for a in range(1,len(f.vertices)-1))) for f in me.polygons];T=np.array(T)
    # the file's vertex, on the seated cloth, found again on the cloth that stands
    R=attr(ob,'rest').astype(float);S=sat[k];tree=BVHTree.FromPolygons(S.tolist(),T.tolist());stood=co(ob);N=normals(ob);q=I['q'];Q=np.zeros_like(q);M=np.zeros_like(q)
    for i,x in enumerate(q):
        near=tree.find_nearest_range(Vector(x),.012) or [tree.find_nearest(Vector(x))];best=None
        for c,_,t,l in near:
            a,b,e=S[T[t]];u=np.linalg.lstsq(np.stack([b-a,e-a],1),np.array(c)-a,rcond=None)[0];L=np.clip([1-u.sum(),*u],0,1);L/=L.sum();cost=l+.5*np.linalg.norm(L@R[T[t]]-I['R'][i])
            if best is None or cost<best[0]:best=(cost,t,L)
        _,t,L=best;Q[i]=L@stood[T[t]];M[i]=L@N[T[t]]
    Wm=np.zeros((len(own),4,4))
    for a in range(4):Wm+=weight[own,a,None,None]*inv[skin[own,a]]
    back=np.linalg.inv(Wm);x=np.einsum('vij,vj->vi',back[:,:3,:3],Q[v])+back[:,:3,3];m=np.einsum('vij,vj->vi',back[:,:3,:3],M[v]);m/=np.linalg.norm(m,axis=1,keepdims=True)
    f=np.ones(len(own)) if k=='trousers' else 1-smooth01(hip+.13,hip+.21,I['R'][v][:,2]);f=f*(k=='trousers' or 1)
    if k=='jacket':
        arm=sum(weight[own,a]*np.array([H['bones'][s].startswith(('ua','fa','hand')) for s in skin[own,a]]) for a in range(4));f=f*(arm<.3)
    s=I['q'][v];x=s+(x-s)*f[:,None];ns=I['N'][v];m=ns+(m-ns)*f[:,None];m/=np.maximum(1e-9,np.linalg.norm(m,axis=1,keepdims=True));keep=f>.002
    index.append(own[keep]);pos.append(app(x)[keep]-P[own[keep]]);nor.append(app(m)[keep]);print(k,len(own),'de',len(q),'movidos',int(keep.sum()),'máximo mm',round(abs(pos[-1]).max()*1e3))
index=np.concatenate(index);o=np.argsort(index);index=index[o];pos=np.concatenate(pos)[o];nor=np.concatenate(nor)[o]
assert abs(pos).max()/STEP<32700 and (np.diff(index)>0).all()
pad=lambda b:b+b'\0'*(-len(b)%4);path=OUTPUT+id+'-manos.bin';old=open(path,'rb').read()
# drop an earlier drape before adding this one
n=struct.unpack_from('<I',old,4)[0];up=lambda b:-(-b//4)*4;e=8+up(2*n)+2*(up(6*n)+4*n);e+=4+up(2*struct.unpack_from('<I',old,e)[0])
open(path,'wb').write(old[:e]+struct.pack('<I',len(index))+pad(index.astype('<u2').tobytes())+pad(np.round(pos/STEP).astype('<i2').tobytes())+np.c_[np.round(nor*127),np.zeros(len(nor))].astype('i1').tobytes())
print('listo',id,len(index),'vértices')
bpy.ops.wm.save_as_mainfile(filepath=f'{TMP}/{id}-pie.blend')
