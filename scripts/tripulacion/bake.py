import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from compose import *
from cloth import resting
from scipy.spatial import cKDTree
from scipy import ndimage as nd
from PIL import Image
import json,struct,time
id=sys.argv[1];SZ=2048;t0=time.time()
def log(*a):print(id,*a,round(time.time()-t0,1),flush=True)
p,H,parts,hs,fn,brim=assemble(id);nb=len(BONES);r=p.rest[:13380];hip=p.h('upperleg01.L')[2];neck=p.h('neck01')[2]
# the .blend may predate a change of expression: put the current face on
setco(parts['skin'],p.body[:13380][:len(parts['skin'].data.vertices)]) if len(parts['skin'].data.vertices)==13380 else None
low={};dens={'head':2.1,'arms':1.05,'jacket':1,'trousers':.72,'hat':1.1,'vest':1,'shoes':.75,'eyes':2.4,'scarf':1,'tail':1,'crown':.8,'emblem':2.2,'web':.7,'lapel':1.1,'coat':.95,'skirt':.75,'boots':.8,'cuff':1.,'waistcoat':1.1,'sash':1.1,'frame':1.,'lens':1.6,'lock':.45,'bead':.8,'gilt':1.2,'gilt0':.6,'knot':.8}
def dele(ob,keep):
    b=bmesh.new();b.from_mesh(ob.data);bad=[f for f in b.faces if not any(keep[v.index] for v in f.verts)]
    bmesh.ops.delete(b,geom=bad,context='FACES');bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS');b.to_mesh(ob.data);b.free()
def copy(ob,n):
    o=ob.copy();o.data=ob.data.copy();o.name=n;bpy.context.scene.collection.objects.link(o);return o
def decimate(ob,tris):
    b=bmesh.new();b.from_mesh(ob.data);bmesh.ops.triangulate(b,faces=b.faces[:]);b.to_mesh(ob.data);b.free();n=len(ob.data.polygons)
    if n>tris:
        active(ob);m=ob.modifiers.new('d','DECIMATE');m.ratio=tris/n;bpy.ops.object.modifier_apply(modifier='d')
B=p.body[:13380];G=p.G[:13380];gi=lambda *n:G[:,[i for i,x in enumerate(BONES) if x.split('.')[0] in n]].sum(1)
az=np.arctan2(B[:,0],-(B[:,1]-H.c[1]));el=np.arctan2(B[:,2]-H.c[2],np.hypot(B[:,0],B[:,1]-H.c[1]));under=el>np.array([brim(a) for a in az])+(.20 if id not in('patoso','sobrina','ventas') else 9) # her parting shows the scalp
if id=='gabi':
    from hair import opening
    under&=~np.array([opening(q,H,.08) for q in B])
face=(gi('head','neck')>.35)&(r[:,2]>neck-.05)&~under
from cuello import scraps,brim as peak
made=p.P.get('cabeza')
if made:
    # The neck of the body stays and is drawn to the generated skin: under it
    # the two surfaces run together, and outside the pull fades like a membrane.
    from mathutils.bvhtree import BVHTree
    from scipy.sparse import identity
    from scipy.sparse.linalg import spsolve
    K=np.load(f'{TMP}/cabeza-{id}.npz');M_=K['marks'];chin=M_[152];Q_,T_=K['q'],K['T'];c_=Q_[T_].mean(1);U_=K['uv'].mean(1);n_=K['colour'].shape[0]
    tone=K['colour'][np.clip(((1-U_[:,1])*n_).astype(int),0,n_-1),np.clip((U_[:,0]*n_).astype(int),0,n_-1)]/255.
    keep_=~scraps(c_,tone,M_,made);T_=T_[keep_];c_=Q_[T_].mean(1)
    E_=np.sort(np.concatenate([T_[:,[0,1]],T_[:,[1,2]],T_[:,[2,0]]]),1);e_,k_=np.unique(E_,axis=0,return_counts=True);e_=e_[k_==1];e_=e_[(__import__('cuello').slant(Q_[e_],chin,made)<.012).all(1)] if 'bajo' in made else e_;nape=('tope' in made)&(c_[:,2]<chin[2]+made.get('tope',0)+.03)&~peak(K,T_);T_=T_[((c_[:,1]<M_[234][1]+(.06 if made.get('placas') else .012))|nape)&(c_[:,2]<M_[234][2]+.02)];rim=cKDTree(np.concatenate([Q_[e_[:,0]]*(1-t)+Q_[e_[:,1]]*t for t in (0,.25,.5,.75)]))
    bt=BVHTree.FromPolygons(Q_.tolist(),T_.tolist());sk=parts['skin'];q=co(sk);nq=normals(sk);zone=(gi('head','neck')>.35)&(r[:,2]>neck-.05);aim_=np.zeros_like(q);under_=np.zeros(len(q),bool);deep=np.zeros(len(q))
    for i in np.nonzero(zone&(q[:,2]<np.where(('tope' in made)&(q[:,1]>M_[234][1]+.03),chin[2]+made.get('tope',0)+.03,M_[234][2])))[0]:
        l_,m_,_,d_=bt.find_nearest(Vector(q[i]))
        if l_ is None or d_>.035 or np.dot(m_,nq[i])<.3:continue
        e=rim.query(l_)[0]
        if e<.0012:continue
        under_[i]=True;deep[i]=e;aim_[i]=np.array(l_)-np.array(m_)*(.009 if made.get('placas') and l_[1]>M_[234][1]+.06 else min(.0026,.0004+.22*e))-q[i]
    A_=adjacency(sk);free=zone&~under_;D_=np.zeros(len(q));D_[~free]=1;from scipy.sparse import diags as dg
    L=dg(D_)+dg(1-D_)@(1.002*identity(len(q))-A_);mv=np.stack([spsolve(L.tocsc(),aim_[:,a]*under_) for a in range(3)],1)
    setco(sk,q+mv);print('cuello: bajo la piel',under_.sum(),'mayor tirón mm',(abs(mv).max()*1e3).round(1))
    up_=(q+mv)[:,2]-chin[2];face=zone&((under_&(deep<.022)&(up_<.075-.55*np.clip((q[:,1]*-1+chin[1]+.075),0,1)))|(~under_&((up_<.062) if made.get('placas') else ((__import__('cuello').slant(q+mv,chin,made) if 'bajo' in made else up_+made['corte']-((q+mv)[:,1]-chin[1])*.62)<.030))))
hippie=p.P.get('prenda') in('hippie','lino');tank=p.P.get('prenda')=='tirantes'
if hippie or tank or id=='sito':face|=(r[:,1]<.02)&(abs(r[:,0])<.105)&(r[:,2]>neck-(.15 if p.P.get('prenda')=='lino' else .19 if hippie else .23))&(r[:,2]<neck+.02) # open shirt
h=copy(parts['skin'],'head');dele(h,face)
arms=(gi('hand')>.02) if not hippie and not tank and id!='patoso' else (gi('hand','fa1','fa2','ua2')>.2)
if id=='patoso':t_=(np.stack([abs(r[:,0]),r[:,1],r[:,2]],1)-p.h('upperarm01.L'))@(lambda u:u/(u@u))(p.h('lowerarm01.L')-p.h('upperarm01.L'));arms&=t_>.44 # nothing to poke through the sleeve
if id=='patoso':arms|=r[:,2]<p.h('lowerleg01.L')[2]+.13;dens['arms']=.8
if hippie:arms|=r[:,2]<p.h('foot.L')[2]+.14
a=copy(parts['skin'],'arms');dele(a,(arms&(gi('chest','clav')<.2))|(tank&(gi('chest','clav','ua1')>.1)&(r[:,2]>neck-.24)))
low['head'],low['arms']=h,a
high={}
for k,o in list(parts.items()):
    if k=='skin' or k.startswith('hair'):continue
    if k in('jacket','trousers','vest','coat','boots'):
        if k=='jacket' and id=='capitan':dele(o,attr(o,'rest')[:,2]<neck+.028) # the scarf covers its collar
        l=copy(o,k+'_low');decimate(l,{'jacket':5200,'trousers':3400,'vest':2600,'coat':4600 if id=='sito' else 5200,'boots':2600}[k]);low[k]=l
        if k=='jacket' and id=='sito': # the coat hides most of the shirt
            R_=attr(o,'rest')[cKDTree(co(o)).query(co(l))[1]];al_,Lu_,sh_=__import__('ropa').shape(p);g_=.034+.036*smooth01(neck-.30,neck-.02,R_[:,2]);sleeve=abs(R_[:,0])>sh_[0]+.012
            dele(l,np.where(sleeve,False,(R_[:,2]<hip+.05)|(R_[:,2]>neck-.02)|((R_[:,1]<0)&(abs(R_[:,0])<g_+.030))))
            q=co(l);R_=attr(o,'rest')[cKDTree(co(o)).query(q)[1]];g_=.034+.036*smooth01(neck-.30,neck-.02,R_[:,2]);n_=np.array([v.normal for v in l.data.vertices]) # tuck what runs under the leather, or it shows through in a lean
            setco(l,q-n_*(.010*np.where(R_[:,1]<0,smooth01(-.004,.012,abs(R_[:,0])-g_),1.)*(R_[:,2]<neck-.005))[:,None])
        if k=='jacket' and id in('nemo','capitan'): # sitting, the seat of the trousers stays under the hem
            t_=bvh(parts['trousers'])
            for _ in range(3):
                for m_ in(o,l):
                    q=co(m_)
                    for i,x in enumerate(q):
                        if x[2]>hip+.25:continue
                        c,n_,_,d=t_.find_nearest(Vector(x));g=float((x-np.array(c))@np.array(n_))
                        if d<.03 and g<.009:q[i]=x+np.array(n_)*(.009-g)
                    setco(m_,relax(m_,q,1,None,.3))
        if k=='trousers' and 'cara' in p.P:q=co(o);setco(o,relax(o,q,4,boundary(o)));setco(l,relax(l,co(l),1,boundary(l),.3))
        subdivide(o,1);high[k]=o
    elif k=='shoes':
        # the sock follows the foot: tall or wide, it comes out through the shin of a seated trouser leg
        q=co(o);an=p.J['foot.L'];dele(o,q[:,2]<an[2]+.040);q=co(o);side=np.sign(q[:,0]);t_=smooth01(an[2]+.002,an[2]+.040,q[:,2])[:,None]
        for a_,c_ in((0,side*abs(an[0])),(1,an[1])):q[:,a_:a_+1]+=(np.reshape(c_,(-1,1))-q[:,a_:a_+1])*.16*t_
        setco(o,q);decimate(o,1900);low[k]=o
    else:
        if k in('lapel','web'):decimate(o,1500)
        low[k]=o
for k,o in low.items():
    b=bmesh.new();b.from_mesh(o.data);bmesh.ops.triangulate(b,faces=b.faces[:]);b.to_mesh(o.data);b.free()
for o in bpy.data.objects:
    if o.name.startswith('hair'):o.hide_render=True;o.hide_set(True)
parts['skin'].hide_render=True;parts['skin'].hide_set(True)
def tri(ob):
    me=ob.data;v=np.zeros(len(me.loops),'i');me.loops.foreach_get('vertex_index',v);return v.reshape(-1,3)
def getuv(ob,n):
    a=np.zeros(len(ob.data.loops)*2,'f');ob.data.uv_layers[n].data.foreach_get('uv',a);return a.reshape(-1,3,2).astype(float)
# cut the jacket like a tailor, front, back and two halves a sleeve: merging
# the rings of the breast had folded the old layout over itself
for cut in(['jacket'] if 'cara' in p.P else [])+(['coat'] if id=='pirata' else []): # the body's own layout squeezes the back of a coat too
    o=low[cut];hj=high[cut];R=resting(hj,o);T_=np.array([list(f.vertices) for f in o.data.polygons]);c=R[T_].mean(1)
    s_,e_,w_=p.h('upperarm01.L'),p.h('lowerarm01.L'),p.h('wrist.L');A=np.stack([abs(c[:,0]),c[:,1],c[:,2]],1);d_=(w_-s_)/np.linalg.norm(w_-s_);t_=(A-s_)@d_;axis=np.where((t_<(e_-s_)@d_)[:,None],s_+(e_-s_)*np.clip(t_/((e_-s_)@d_),0,1)[:,None],e_+(w_-e_)*np.clip((t_-(e_-s_)@d_)/((w_-e_)@d_),0,1.2)[:,None])
    arm_=t_>.005;lab=np.where(arm_,2+(A[:,1]>axis[:,1])+2*(c[:,0]>0),(c[:,1]>.012).astype(int))
    b=bmesh.new();b.from_mesh(o.data);b.faces.ensure_lookup_table()
    for _ in range(3): # no crumbs along the cuts
        new=lab.copy()
        for f in b.faces:
            n_=[lab[g.index] for e in f.edges for g in e.link_faces if g is not f]
            if n_ and n_.count(lab[f.index])*2<len(n_):new[f.index]=max(set(n_),key=n_.count)
        lab=new
    for e in b.edges:e.seam=len({lab[f.index] for f in e.link_faces})>1
    b.to_mesh(o.data);b.free()
    q_=co(o);r_=attr(hj,'rest').astype(float);e_=boundary(hj);k_=smooth01(s_[0]-.02,s_[0]+.05,abs(r_[:,0]))[:,None];setco(o,resting(hj,o,relax(hj,r_,26,e_)*(1-k_)+relax(hj,r_,5,e_)*k_)) # flat pieces of the cloth at rest: seated, the hem is bunched up
    bpy.ops.object.select_all(action='DESELECT');active(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.unwrap(method='ANGLE_BASED',margin=0);bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT');setco(o,q_)
# atlas: every part starts at true scale times its importance
for k,o in low.items():
    q=co(o)[tri(o)];u=getuv(o,'mh');A3=np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1)/2;e1,e2=u[:,1]-u[:,0],u[:,2]-u[:,0];Au=abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0])/2
    f=math.sqrt(A3.sum()/max(1e-12,Au.sum()))*dens.get(k,1);n=o.data.uv_layers.new(name='atlas');n.data.foreach_set('uv',(u*f).astype('f').ravel());o.data.uv_layers.active=n
    n.active_render=True
bpy.ops.object.select_all(action='DESELECT')
for o in low.values():o.select_set(True);bpy.context.view_layer.objects.active=o
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True,rotate_method='CARDINAL',scale=True,margin_method='FRACTION',margin=.0035,shape_method='CONCAVE');bpy.ops.object.mode_set(mode='OBJECT')
top=0
for o in low.values():
    u=getuv(o,'atlas')*((1-STRIP*1.03) if 'cara' in p.P else .985);o.data.uv_layers['atlas'].data.foreach_set('uv',u.astype('f').ravel());top=max(top,u.max())
log('packed',top)
tree=cKDTree(r);part={k:i for i,k in enumerate(low)}
def weights(R,k,ob=None):
    if k in('head','arms') :
        d,i=tree.query(R,1);return G[i]
    out=np.zeros((len(R),nb))
    if k in('eyes','hat','brim','brimlow','button','band','crown','visor','visorlow','cord','emblem','frame','lens','lock','bead','knot') or(id=='pirata' and k=='scarf'):out[:,BONES.index('head')]=1;return out
    if id=='pirata' and k=='skirt':return relax(ob,__import__('pirata').skirt_weights(p,R),3) # the way pirata.py seated them
    d,i=tree.query(R,10);w=1/(d+.004)**2;w/=w.sum(1,keepdims=True);out=(G[i]*w[...,None]).sum(1)
    if k in('vest','web'):
        for j,b in enumerate(BONES):
            if b.split('.')[0] not in('pelvis','spine','chest'):out[:,j]*=.0
        out[:,BONES.index('chest')]+=1e-6
    if k in('tail',) or k.startswith('gilt'):out[:]=0;out[:,BONES.index('chest')]=1
    if k=='shoes':
        for j,b in enumerate(BONES):
            if not b.startswith(('foot','shin')):out[:,j]=0
    if k in('jacket','coat'):
        for j,b in enumerate(BONES):
            if b in('head','hand.L','hand.R'):out[:,j]*=.15
            if b.startswith('th'):out[:,j]*=np.where(R[:,1]>-.02,.35*(1-smooth01(-.02,.03,R[:,1])),.35) if 'cara' in p.P else .35 # the seat of a shirt hangs from the hips, whole
            if id in HANG and b.startswith('th'):out[:,j]*=.3 # and so does the open hem of a fleece
    out/=out.sum(1,keepdims=True)
    if ob is not None and k!='shoes':out=relax(ob,out,14 if id in HANG and k=='jacket' else 5)
    return out
def restof(o,k):
    if 'rest' in o.data.attributes:
        R=attr(o,'rest').astype(float)
        if k in('head','arms') or len(R):
            return R
    return None
info={}
hirest={}
for k,o in low.items():
    q=co(o)
    if k in('head','arms'):d,i=cKDTree(B).query(q);R=r[i]
    elif k in high:
        R=resting(high[k],o)
    elif k=='shoes':d,i=cKDTree(B).query(q);R=r[i]
    else:R=attr(o,'rest').astype(float) if k in('lapel','web') or(id=='pirata' and 'rest' in o.data.attributes) else q.copy()
    W=weights(R,k,o)
    if k=='shoes':
        s=np.sign(q[:,0]);W[:]=0
        for sg,b in((1,'.L'),(-1,'.R')):W[s==sg,BONES.index('foot'+b)]=1
    info[k]=dict(q=q,R=R,W=W,N=normals(o),T=tri(o),uv=getuv(o,'atlas'),mh=getuv(o,'mh'))
if id=='pirata': # the buttons, each on its cloth: lapel, coat or skirt
    c_=[info[k] for k in('lapel','coat','skirt')];t_=cKDTree(np.concatenate([I['q'] for I in c_]));info['gilt']['W'][:]=np.concatenate([I['W'] for I in c_])[t_.query(info['gilt']['q'])[1]]
if id=='capitan': # every button rides on the cloth under it
    J=info['jacket'];t_=cKDTree(J['q'])
    for k,I in info.items():
        if k.startswith('gilt'):I['W'][:]=J['W'][t_.query(I['q'].mean(0),4)[1]].mean(0)
# rasterise parts into the atlas
pid=np.full((SZ,SZ),-1,'i2');PX={n:np.zeros((SZ,SZ,c),'f4') for n,c in(('R',3),('q',3),('mh',2),('extra',2))};pxm={}
glove=p.W[:13380,[i for i,b in enumerate(p.names) if b.startswith('finger') and b.split('.')[0][-1] in '23' or b.startswith('finger1-3')]].sum(1)
hand=p.G[:13380,[BONES.index('hand.L'),BONES.index('hand.R')]].sum(1)
def bearddens(q,n):return max((fn['beard'](q,n) if fn['beard'] else 0),(({'infiesta':.34,'patoso':.75,'wilmer':.45,'sito':.8}.get(id,1)) if fn['moustache'](q,n) else 0),fn['scalp'](q,n))
for k,I in info.items():
    ex=np.zeros((len(I['q']),2))
    if k in('head','arms'):
        d,i=cKDTree(B).query(I['q']);ex[:,0]=glove[i];ex[:,1]=hand[i]
        if k=='head':ex[:,0]=[bearddens(x,n) for x,n in zip(I['q'],I['N'])]
    U=I['uv'];U=np.stack([U[...,0]*SZ-.5,(1-U[...,1])*SZ-.5],-1);T=I['T'];A3=0;A2=0
    for t in range(len(T)):
        a,b,c=U[t];x0,y0=np.floor(U[t].min(0)-1).astype(int);x1,y1=np.ceil(U[t].max(0)+1).astype(int);x0,y0=max(0,x0),max(0,y0);x1,y1=min(SZ-1,x1),min(SZ-1,y1)
        den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(den)<1e-9:continue
        Y,X=np.mgrid[y0:y1+1,x0:x1+1];l1=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den;l2=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;l3=1-l1-l2
        m=(l1>=-.02)&(l2>=-.02)&(l3>=-.02)
        if not m.any():continue
        L=np.stack([l1[m],l2[m],l3[m]],1);yy,xx=Y[m],X[m];pid[yy,xx]=part[k];v=T[t]
        PX['R'][yy,xx]=L@I['R'][v];PX['q'][yy,xx]=L@I['q'][v];PX['mh'][yy,xx]=L@I['mh'][t];PX['extra'][yy,xx]=L@ex[v]
        A2+=abs(den)/2;A3+=np.linalg.norm(np.cross(I['q'][v[1]]-I['q'][v[0]],I['q'][v[2]]-I['q'][v[0]]))/2
    pxm[k]=math.sqrt(A2/A3)
log('raster',(pid>=0).mean(),{k:round(v) for k,v in pxm.items()})
# folds from the simulation and contact shadow
img=bpy.data.images.new('n',SZ,SZ,float_buffer=True);img.colorspace_settings.name='Non-Color';img.pixels.foreach_set(np.tile(np.array([.5,.5,1,1],'f'),SZ*SZ))
ao=bpy.data.images.new('ao',SZ,SZ,float_buffer=True);ao.colorspace_settings.name='Non-Color'
def bakemat(im):
    m=bpy.data.materials.new('b');m.use_nodes=True;t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=im;m.node_tree.nodes.active=t;return m
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU'
mn,ma=bakemat(img),bakemat(ao)
for o in bpy.data.objects:
    if o.type=='MESH':o.data.materials.clear()
s.cycles.samples=1
for k,o in high.items():
    l=low[k];l.data.materials.append(mn);o.data.materials.append(bpy.data.materials.new('x'));bpy.ops.object.select_all(action='DESELECT');o.select_set(True);l.select_set(True);bpy.context.view_layer.objects.active=l
    bpy.ops.object.bake(type='NORMAL',use_selected_to_active=True,cage_extrusion=.006,max_ray_distance=.014,use_clear=False,margin=6,normal_space='TANGENT')
    o.hide_render=True;o.hide_set(True);l.data.materials.clear()
for o in low.values():o.data.materials.append(ma)
bpy.ops.object.select_all(action='DESELECT')
for o in low.values():o.select_set(True);bpy.context.view_layer.objects.active=o
s.cycles.samples=24;w=bpy.data.worlds.new('w2');s.world=w;w.light_settings.distance=.35
bpy.ops.object.bake(type='AO',use_clear=True,margin=6)
def px(im):
    a=np.zeros(SZ*SZ*4,'f');im.pixels.foreach_get(a);return a.reshape(SZ,SZ,4)[::-1,:,:3].copy()
np.savez(f'{TMP}/bake-{id}.npz',n=px(img),ao=px(ao)[...,0],pid=pid,**PX);
import pickle;pickle.dump(dict(info=info,pxm=pxm,part=part,hs=[(k,s) for k,s,_ in hs],J=p.J,Hc=H.c,top=H.top,hip=hip,neck=neck,sh=p.h('upperarm01.L'),el=p.h('lowerarm01.L'),wr=p.h('wrist.L'),eye=p.h('eye.L'),bones=BONES,mouth=p.h('oris05'),emb=co(parts['emblem']).mean(0) if 'emblem' in parts else None,G=G,B=B,knee=p.h('lowerleg01.L'),J0={'foot.L':p.h('foot.L')},nose=p.h('levator06.L'),ear=p.h('head'),edges=fn.get('edges'),lids=fn.get('lids')),open(f'{TMP}/bake-{id}.pkl','wb'))
log('baked')
