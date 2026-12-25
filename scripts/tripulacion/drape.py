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
bare=id=='patoso';loose=id in HANG # a fleece hangs straight from the chest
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
    if ob.name=='trousers' and id!='pirata':pin[R[:,2]<hip]=0
    if ob.name=='jacket':pin=np.where(R[:,2]<hip+.10,0.,pin);pin=np.maximum(pin,smooth01(*((neck-.25,neck-.16) if loose else (hip+.24,hip+.34)),R[:,2])) # above that the seated cloth is good
    simulate(ob,body,pin,frames=frames,**k)
tr,jk=O['trousers'],O['jacket']
leg=(lambda R:0) if id=='pirata' else straight(p,*((.092,.092) if bare else LEG.get(p.P.get('prenda'),())))
stand(tr,lambda R:.013+.006*smooth01(hip-.2,hip-.5,R[:,2])+leg(R),14,**(dict(grow=-.06,bend=2.5,gravity=.8) if id=='pirata' else dict(grow=-.045,bend=2.5,gravity=1,stiff=24)));even_edge(tr,3)
if not bare and id!='pirata':cuff(tr,p,False)
active(tr);tr.modifiers.new('col','COLLISION');tr.collision.thickness_outer=.004;tr.collision.cloth_friction=8
if bare:stand(jk,lambda R:.014+.014*smooth01(hip+.22,hip,R[:,2]),14,grow=-.03,bend=1.5,gravity=1,mass=.15)
elif loose:ease=fall(p);stand(jk,lambda R:.024+(.014-.026*smooth01(.02,.08,R[:,1]))*smooth01(neck-.18,hip+.05,R[:,2])+.95*HANG[id]*ease(R),26,grow=-.015,bend=4,gravity=1,stiff=22,mass=.3)
else:stand(jk,lambda R:.021+.012*smooth01(hip+.1,hip-.04,R[:,2]),26,grow=-.04,bend=4,gravity=.8,stiff=22,mass=.3)
for o in (tr,jk):setco(o,relax(o,co(o),2,boundary(o)))
even_edge(jk,10)
if id=='patoso':pit_open(jk,p.h('upperarm01.L'),body)
if loose: # cut level: the body it was cut on rises and dips between the legs
    q=co(jk);R=attr(jk,'rest');e=boundary(jk)&(R[:,2]<hip+.02);cy=q[e][:,1].mean();a=np.arctan2(q[:,0],-(q[:,1]-cy));w=np.exp(-(np.angle(np.exp(1j*(a[:,None]-a[e])))/.10)**2);here=(w@q[e][:,2])/np.maximum(1e-9,w.sum(1))
    level=q[e][:,2].mean()-.008*np.cos(a)-.004*np.sin(2*a+.6);q[:,2]+=(level-here)*np.clip((hip+.20-R[:,2])/.25,0,1)*(abs(R[:,0])<.26);q[e,2]=level[e];setco(jk,relax(jk,q,3,e))
if id!='pirata': # room for the thigh when the weight goes to one leg
    t_=BVHTree.FromObject(tr,bpy.context.evaluated_depsgraph_get());R=attr(jk,'rest');q=co(jk);add=np.zeros((len(q),3))
    for i in np.nonzero(R[:,2]<hip+.10)[0]:
        c,n_,_,d=t_.find_nearest(Vector(q[i]));n_=np.array([n_[0],n_[1],0]);g=float((q[i]-np.array(c))@n_)
        if d<.05 and g<.024:add[i]=n_*(.024-g)
    for _ in range(3):add=relax(jk,add,2,None,.5)
    setco(jk,q+add)
# rigid move of every bone from the standing body to the seated one
B=np.zeros((len(H['bones']),4,4))
for i,b in enumerate(H['bones']):
    j=BONES.index(b);w=G[:,j]*(G[:,j]>.5*G[:,j].max());a,c=p.rest[:13380],p.body[:13380];w=w/w.sum();ma,mc=w@a,w@c
    U,_,V=np.linalg.svd(((a-ma)*w[:,None]).T@(c-mc));R=V.T@np.diag([1,1,np.sign(np.linalg.det(V.T@U.T))])@U.T;B[i,:3,:3]=R;B[i,:3,3]=mc-R@ma;B[i,3,3]=1
def filed(k):
    """Vertices of the file that belong to a part, and which of its own each one is.

    Counted in the order paint.py writes them. Looking for the nearest instead would mix
    two layers of cloth that touch on the seat, and leave a slit once the person stands."""
    o=0
    for n,I in D['info'].items():
        T=I['T'];u=I['uv'];un=np.unique(np.concatenate([T.reshape(-1,1).astype(float),np.round(u.reshape(-1,2)*65535)],1),axis=0)
        if n==k:
            v=un[:,0].astype(int);assert np.linalg.norm(app(I['q'])[v]-P[o:o+len(v)],axis=1).max()<.0005;return np.arange(o,o+len(v)),v
        o+=len(un)
def unfold(T,R,Q,M):
    """The middle of the back hem, spread flat between the cloth around it.

    The rest shape follows the cleft of the seat there, so the cloth that falls from it keeps
    a tuck turned inside out. Every vertex goes to the mean of its neighbours; the hem, only
    of its neighbours along the hem."""
    from scipy.sparse import coo_matrix,diags,identity
    from scipy.sparse.linalg import spsolve
    key=np.unique(np.round(R,6),axis=0,return_inverse=True)[1].ravel();m=key.max()+1;K=key[T];first=np.zeros(m,int);first[key]=np.arange(len(R));r=R[first];q=Q[first]
    e=np.sort(np.concatenate([K[:,[0,1]],K[:,[1,2]],K[:,[2,0]]]),1);e=e[e[:,0]!=e[:,1]];e,c=np.unique(e,axis=0,return_counts=True);rim=np.zeros(m,bool);rim[e[c==1]]=1
    z0=R[:,2].min();free=(abs(r[:,0])<.05)&(r[:,1]>0)&(r[:,2]<z0+.11)
    d=np.concatenate([e,e[:,::-1]]);cc=np.concatenate([c,c]);d=d[~rim[d[:,0]]|(cc==1)];d=d[free[d[:,0]]]
    W=coo_matrix((np.ones(len(d)),(d[:,0],d[:,1])),(m,m)).tocsr();W=diags(1/np.maximum(1,np.asarray(W.sum(1)).ravel()))@W
    q=np.stack([spsolve((identity(m)-W).tocsc(),np.where(free,0,q[:,i])) for i in range(3)],1)
    n=np.zeros((m,3));f=np.cross(q[K[:,1]]-q[K[:,0]],q[K[:,2]]-q[K[:,0]])
    for i in range(3):np.add.at(n,K[:,i],f)
    n/=np.maximum(1e-12,np.linalg.norm(n,axis=1,keepdims=True));at=free[key][:,None];return np.where(at,q[key],Q),np.where(at,n[key],M)
inv=np.linalg.inv(B);index=[];pos=[];nor=[]
for k in ('trousers','jacket'):
    I=D['info'][k];ob=O[k];me=ob.data;own,v=filed(k)
    T=[];[T.extend(((f.vertices[0],f.vertices[a],f.vertices[a+1]) for a in range(1,len(f.vertices)-1))) for f in me.polygons];T=np.array(T)
    # the file's vertex, on the seated cloth, found again on the cloth that stands
    R=attr(ob,'rest').astype(float);S=sat[k];tree=BVHTree.FromPolygons(S.tolist(),T.tolist());stood=co(ob);N=normals(ob);q=I['q'];Q=np.zeros_like(q);M=np.zeros_like(q)
    for i,x in enumerate(q):
        near=tree.find_nearest_range(Vector(x),.012) or [tree.find_nearest(Vector(x))];best=None
        for c,_,t,l in near:
            a,b,e=S[T[t]];u=np.linalg.lstsq(np.stack([b-a,e-a],1),np.array(c)-a,rcond=None)[0];L=np.clip([1-u.sum(),*u],0,1);L/=L.sum();cost=l+2*np.linalg.norm(L@R[T[t]]-I['R'][i])
            if best is None or cost<best[0]:best=(cost,t,L)
        _,t,L=best;Q[i]=L@stood[T[t]];M[i]=L@N[T[t]]
    if k=='trousers': # the hollow of the knee was a deep fold on the seat: iron what is left of it
        from scipy.sparse import coo_matrix,diags
        F_=I['T'];n_=len(Q);e=np.concatenate([F_[:,[0,1]],F_[:,[1,2]],F_[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);A_=(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n_,n_)).tocsr()>0).astype(float);A_=diags(1/np.maximum(1,np.asarray(A_.sum(1)).ravel()))@A_
        g=np.maximum(np.exp(-((I['R'][:,2]-D['knee'][2])/.07)**4),smooth01(hip-.17,hip-.10,I['R'][:,2])*(I['R'][:,1]<.03))[:,None] # and so was the groin
        for _ in range(14):Q+=.5*g*(A_@Q-Q)
        c=np.cross(Q[F_[:,1]]-Q[F_[:,0]],Q[F_[:,2]]-Q[F_[:,0]]);m=np.zeros_like(Q)
        for a in range(3):np.add.at(m,F_[:,a],c)
        m/=np.maximum(1e-12,np.linalg.norm(m,axis=1,keepdims=True));M=M*(1-g)+m*g
    e=np.unique(np.sort(np.concatenate([I['T'][:,[0,1]],I['T'][:,[1,2]],I['T'][:,[2,0]]]),1),axis=0);Q,M=mend(I['R'],Q,e,M)
    if (k=='jacket' and loose) or (k=='trousers' and id!='pirata'): # the hem goes to the hem, or it comes out frayed
        end=hip+.02 if k=='jacket' else D['knee'][2]+.10
        e,c=np.unique(np.sort(np.concatenate([I['T'][:,[0,1]],I['T'][:,[1,2]],I['T'][:,[2,0]]]),1),axis=0,return_counts=True);low=np.unique(e[c==1]);low=low[I['R'][low][:,2]<end]
        high=np.nonzero(boundary(ob)&(R[:,2]<end))[0];g=high[cKDTree(R[high]).query(I['R'][low])[1]];Q[low]=stood[g];M[low]=N[g]
        if k=='trousers': # a sewn hem: level, and round without dents
            for s_ in(1,-1):
                rim=low[I['R'][low][:,0]*s_>0];z0=I['R'][rim][:,2].mean();c=(Q[rim][:,:2].min(0)+Q[rim][:,:2].max(0))/2;zq=np.median(Q[rim][:,2]);near=np.nonzero((I['R'][:,0]*s_>0)&(I['R'][:,2]<z0+.055))[0]
                o_=Q[near][:,:2]-c;a=np.arctan2(o_[:,1],o_[:,0]);e=Q[rim][:,:2]-c;b=np.arctan2(e[:,1],e[:,0]);w=np.exp(-(np.angle(np.exp(1j*(a[:,None]-b)))/.42)**2);rr=(w@np.linalg.norm(e,axis=1))/w.sum(1)
                up=np.clip(I['R'][near][:,2]-z0,0,1);up[np.isin(near,rim)]=0;t=smooth01(.052,.018,up)[:,None];d=np.stack([np.cos(a),np.sin(a)],1)
                goal=np.c_[c+d*rr[:,None],zq+up];Q[near]+=t*(goal-Q[near]);M[near]=M[near]*(1-t)+np.c_[d,0*a]*t
    if k=='jacket':Q,M=unfold(I['T'],I['R'],Q,M)
    Wm=np.zeros((len(own),4,4))
    for a in range(4):Wm+=weight[own,a,None,None]*inv[skin[own,a]]
    back=np.linalg.inv(Wm);x=np.einsum('vij,vj->vi',back[:,:3,:3],Q[v])+back[:,:3,3];m=np.einsum('vij,vj->vi',back[:,:3,:3],M[v]);n_=np.linalg.norm(m,axis=1,keepdims=True);bad=~(n_[:,0]>1e-6);m=np.where(bad[:,None],I['N'][v] if 'N' in I else [0,0,1.],m/np.maximum(n_,1e-9)) # a vertex left without a normal keeps the seated one
    if bad.any():print(k,'sin normal',int(bad.sum()))
    f=np.ones(len(own)) if k=='trousers' else 1-smooth01(*((neck-.27,neck-.18) if loose else (hip+.13,hip+.21)),I['R'][v][:,2]);f=f*(k=='trousers' or 1)
    if k=='jacket':
        arm=sum(weight[own,a]*np.array([H['bones'][s].startswith(('ua','fa','hand')) for s in skin[own,a]]) for a in range(4));f=f*(1-smooth01(.05,.35,arm))
    s=I['q'][v];x=s+(x-s)*f[:,None];ns=I['N'][v];m=ns+(m-ns)*f[:,None];m/=np.maximum(1e-9,np.linalg.norm(m,axis=1,keepdims=True));keep=f>.002
    index.append(own[keep]);pos.append(app(x)[keep]-P[own[keep]]);nor.append(app(m)[keep]);print(k,len(own),'de',len(q),'movidos',int(keep.sum()),'máximo mm',round(abs(pos[-1]).max()*1e3))
if id=='pirata':
    # The coat was pressed on the seated body. On his feet the back shortens and the
    # broadcloth overlaps itself in sharp teeth: iron the back and the sides as they stand.
    I=D['info']['coat'];own,v=filed('coat');first=np.zeros(len(I['q']),int);first[v[::-1]]=np.arange(len(v))[::-1];Wm=np.zeros((len(I['q']),4,4))
    for a in range(4):Wm+=weight[own[first],a,None,None]*inv[skin[own[first],a]]
    S=np.einsum('vij,vj->vi',Wm[:,:3,:3],I['q'])+Wm[:,:3,3];F_=I['T'];n_=len(S)
    from scipy.sparse import coo_matrix,diags
    e=np.concatenate([F_[:,[0,1]],F_[:,[1,2]],F_[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);A_=(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n_,n_)).tocsr()>0).astype(float);A_=diags(1/np.maximum(1,np.asarray(A_.sum(1)).ravel()))@A_
    arm=I['W'][:,[i for i,b in enumerate(D['bones']) if b.startswith(('ua','fa','hand'))]].sum(1);R_=I['R']
    g=((1-smooth01(.05,.35,arm))*smooth01(hip+.15,hip+.22,R_[:,2])*smooth01(neck+.01,neck-.06,R_[:,2])*smooth01(-.03,.04,R_[:,1]))[:,None];Q=S.copy()
    for _ in range(40):Q+=.5*g*(A_@Q-Q)
    c=np.cross(Q[F_[:,1]]-Q[F_[:,0]],Q[F_[:,2]]-Q[F_[:,0]]);m=np.zeros_like(Q)
    for a in range(3):np.add.at(m,F_[:,a],c)
    m/=np.maximum(1e-12,np.linalg.norm(m,axis=1,keepdims=True));back=np.linalg.inv(Wm)
    x=np.einsum('vij,vj->vi',back[:,:3,:3],Q)+back[:,:3,3];m=np.einsum('vij,vj->vi',back[:,:3,:3],m);m=I['N']*(1-g)+m*g;m/=np.maximum(1e-9,np.linalg.norm(m,axis=1,keepdims=True));keep=g[v,0]>.002
    index.append(own[keep]);pos.append(app(x[v])[keep]-P[own[keep]]);nor.append(app(m[v])[keep]);print('coat',len(own),'planchados',int(keep.sum()),'máximo mm',round(abs(pos[-1]).max()*1e3))
if id=='capitan': # buttons go where their cloth goes
    file=lambda I:cKDTree(app(I['q'])).query(P);d,_=file(D['info']['jacket']);cloth=np.nonzero(d<.0004)[0];move=np.zeros((len(P),3));move[index[1]]=pos[1];under=cKDTree(P[cloth])
    for k,I in D['info'].items():
        if not k.startswith('gilt'):continue
        d,i=under.query(app(I['q']).mean(0),5);w=1/(d+.004);w/=w.sum();d,v=file(I);own=np.nonzero(d<.0004)[0];own=own[~np.isin(own,index[1])]
        index.append(own);pos.append(np.repeat((w@move[cloth[i]])[None],len(own),0));nor.append(app(I['N'][v[own]]))
index=np.concatenate(index);o=np.argsort(index);index=index[o];pos=np.concatenate(pos)[o];nor=np.concatenate(nor)[o]
assert abs(pos).max()/STEP<32700 and (np.diff(index)>0).all()
pad=lambda b:b+b'\0'*(-len(b)%4);path=OUTPUT+id+'-manos.bin';old=open(path,'rb').read()
# drop an earlier drape before adding this one
n=struct.unpack_from('<I',old,4)[0];up=lambda b:-(-b//4)*4;e=8+up(2*n)+2*(up(6*n)+4*n);e+=4+up(2*struct.unpack_from('<I',old,e)[0])
open(path,'wb').write(old[:e]+struct.pack('<I',len(index))+pad(index.astype('<u2').tobytes())+pad(np.round(pos/STEP).astype('<i2').tobytes())+np.c_[np.round(nor*127),np.zeros(len(nor))].astype('i1').tobytes())
print('listo',id,len(index),'vértices')
bpy.ops.wm.save_as_mainfile(filepath=f'{TMP}/{id}-pie.blend')
