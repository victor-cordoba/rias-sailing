"""Builds public/gaspar: python build.py [parts|bake|paint]. Needs bpy, scikit-image, scipy and Pillow."""
import sys,os,time,json,struct,math,pickle
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
TMP=os.environ.get('GASPAR_TMP','/tmp/gaspar');os.makedirs(TMP,exist_ok=True);OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/gaspar');SZ=2048;t0=time.time()
def log(*a):print(*a,round(time.time()-t0,1),flush=True)
# Texture pixels per metre, relative. The face is what the player looks at.
DENS=dict(head=1.0,rear=.42,crown=1.5,brim=1.35,under=.6,edge=.7,button=1,frames=1.15,lens=.5,tag=3.2,speaker=.8,teeth=1.2)
def mesh(v,t,name):
    import bpy
    me=bpy.data.meshes.new(name);me.vertices.add(len(v));me.vertices.foreach_set('co',np.asarray(v,'f').ravel());me.loops.add(3*len(t));me.loops.foreach_set('vertex_index',np.asarray(t,'i').ravel())
    me.polygons.add(len(t));me.polygons.foreach_set('loop_start',np.arange(0,3*len(t),3,dtype='i'));me.update();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def read(o):
    me=o.data;v=np.zeros(3*len(me.vertices),'f');me.vertices.foreach_get('co',v);t=np.zeros(len(me.loops),'i');me.loops.foreach_get('vertex_index',t);return v.reshape(-1,3).astype(float),t.reshape(-1,3)
def reduce(v,t,n,f):
    import bpy
    o=mesh(v,t,'r');bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;m=o.modifiers.new('d','DECIMATE');m.ratio=n/len(t);m.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d');v,t=read(o);bpy.data.objects.remove(o)
    for _ in range(3):
        g=grad(f,v,.001);d=f(v);v=v-g*np.clip(d,-.003,.003)[:,None]*.8
    g=grad(f,v,.0025);c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if (c*g[t[:,0]]).sum()<0:t=t[:,::-1]
    return v,t,g
def one(k):
    import bpy;bpy.ops.wm.read_factory_settings(use_empty=True);p={}
    if k=='body':
        v,t=march(dolphin,(-.56,-.62,-1.42),(.56,.66,1.52),.005);log('grid',len(t));front=(v[t][...,2].mean(1)<-.30)
        # Decimate as one piece so that both halves share their border.
        v,t,g=reduce(v,t,19000,dolphin);front=v[t][...,2].mean(1)<-.30
        for n,m in(('head',front),('rear',~front)):
            u,i=np.unique(t[m],return_inverse=True);p[n]=dict(v=v[u],t=i.reshape(-1,3),n=g[u])
    elif k=='frames':
        v,t=march(frames,(-.24,-.02,-1.25),(.24,.13,-.76),.0020);v,t,g=reduce(v,t,4600,frames);p[k]=dict(v=v,t=t,n=g)
    elif k=='speaker':
        v,t=march(speaker,SO-.32,SO+.32,.0036);v,t,g=reduce(v,t,6200,speaker);p[k]=dict(v=v,t=t,n=g)
    elif k=='tag':
        c,o,*_=plate();v,t=march(tag,o-[.13,.03,.07],o+[.13,.03,.07],.0016);v,t,g=reduce(v,t,900,tag);p[k]=dict(v=v,t=t,n=g)
    else:
        for n,(v,t,g,u) in cap().items():p[n]=dict(v=v,t=orient(v,t,g),n=g,u=u)
        for i,(v,t,g,u) in enumerate(lenses()):p['lens%d'%i]=dict(v=v,t=orient(v,t,g),n=g,u=u)
        v,t,g,pin=chain();p['chain']=dict(v=v,t=t,n=g,pin=pin)
        c,o,*_=plate()
        for i,(v,t,g) in enumerate(hoops()):p['hoop%d'%i]=dict(v=v,t=orient(v,t,g),n=g,pin=np.repeat(o[None],len(v),0))
        T=teeth();b=np.cumsum([0]+[len(x[0]) for x in T]);p['teeth']=dict(v=np.concatenate([x[0] for x in T]),t=np.concatenate([x[1]+q for x,q in zip(T,b)]),n=np.concatenate([x[2] for x in T]),up=np.concatenate([[x[3]]*len(x[0]) for x in T]))
    log(k,{n:len(x['t']) for n,x in p.items()});return p
KINDS=['body','frames','speaker','tag','sheets']
def parts():
    import subprocess;ks=sys.argv[2:] or KINDS;ps=[subprocess.Popen([sys.executable,'-W','ignore',__file__,'one',k]) for k in ks]
    assert not any(p.wait() for p in ps);r={}
    for k in KINDS:r.update(pickle.load(open(f'{TMP}/{k}.pkl','rb')))
    pickle.dump(r,open(f'{TMP}/parts.pkl','wb'))
SOLID=('chain','hoop0','hoop1')
def bake():
    import bpy;bpy.ops.wm.read_factory_settings(use_empty=True);P=pickle.load(open(f'{TMP}/parts.pkl','rb'));obs={}
    for k,x in P.items():
        obs[k]=o=mesh(x['v'],x['t'],k)
        if k in SOLID:continue
        o.data.uv_layers.new(name='uv');bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(72 if k in('head','rear') else 60),island_margin=0,scale_to_bounds=False,correct_aspect=False);bpy.ops.object.mode_set(mode='OBJECT')
        u=uv(o);q=x['v'][x['t']];A=np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1).sum();e,f=u[:,1]-u[:,0],u[:,2]-u[:,0];B=abs(e[:,0]*f[:,1]-e[:,1]*f[:,0]).sum();o.data.uv_layers[0].data.foreach_set('uv',(u*math.sqrt(A/B)*DENS[k.rstrip('01')]).astype('f').ravel())
    atlas=[o for k,o in obs.items() if k not in SOLID];bpy.ops.object.select_all(action='DESELECT')
    for o in atlas:o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,rotate_method='CARDINAL',scale=True,margin_method='FRACTION',margin=.003,shape_method='CONCAVE');bpy.ops.object.mode_set(mode='OBJECT')
    for o in atlas:
        # A strip along the top edge stays free for the plain gold of the chain.
        u=uv(o)*.985;o.data.uv_layers[0].data.foreach_set('uv',u.astype('f').ravel());P[o.name]['uv']=u
    log('packed')
    im=bpy.data.images.new('ao',1024,1024,float_buffer=True);im.colorspace_settings.name='Non-Color';m=bpy.data.materials.new('b');m.use_nodes=True;n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;m.node_tree.nodes.active=n
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=20;w=bpy.data.worlds.new('w');s.world=w;w.light_settings.distance=.22;obs['speaker'].hide_render=False
    for o in obs.values():o.data.materials.append(m)
    # He moves inside the chain and beside the speaker, so neither prints a shadow on the hide.
    for k in SOLID+('speaker','tag'):obs[k].location=(30,0,0)
    bpy.ops.object.select_all(action='DESELECT')
    for o in atlas:o.select_set(True);bpy.context.view_layer.objects.active=o
    for k in SOLID:obs[k].hide_render=True
    bpy.ops.object.bake(type='AO',use_clear=True,margin=4);a=np.zeros(1024*1024*4,'f');im.pixels.foreach_get(a);ao=a.reshape(1024,1024,4)[::-1,:,0]
    log('ao');keys=[k for k in P if k not in SOLID];pid=np.full((SZ,SZ),-1,'i2');pos=np.zeros((SZ,SZ,3),'f4');nor=np.zeros((SZ,SZ,3),'f4');par=np.zeros((SZ,SZ,2),'f4');dens={}
    for j,k in enumerate(keys):
        x=P[k];U=np.stack([x['uv'][...,0]*SZ-.5,(1-x['uv'][...,1])*SZ-.5],-1);prm=x.get('u',np.zeros((len(x['v']),2)));a2=a3=0
        for i,tr in enumerate(x['t']):
            a,b,c=U[i];lo=np.maximum(np.floor(U[i].min(0)-1),0).astype(int);hi=np.minimum(np.ceil(U[i].max(0)+1),SZ-1).astype(int);den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(den)<1e-7:continue
            Y,X=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];l1=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den;l2=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;l3=1-l1-l2;m=(l1>=-1e-3)&(l2>=-1e-3)&(l3>=-1e-3)
            if m.any():
                L=np.stack([l1[m],l2[m],l3[m]],1);yy,xx=Y[m],X[m];pid[yy,xx]=j;pos[yy,xx]=L@x['v'][tr];nor[yy,xx]=L@x['n'][tr];par[yy,xx]=L@prm[tr]
            a2+=abs(den)/2;a3+=np.linalg.norm(np.cross(x['v'][tr[1]]-x['v'][tr[0]],x['v'][tr[2]]-x['v'][tr[0]]))/2
        dens[k]=math.sqrt(a2/a3)
    log('raster',{k:round(v) for k,v in dens.items()},(pid>=0).mean());pickle.dump((P,keys,dens),open(f'{TMP}/bake.pkl','wb'));np.savez(f'{TMP}/bake.npz',pid=pid,pos=pos,nor=nor,par=par,ao=ao)
def uv(o):
    a=np.zeros(2*len(o.data.loops),'f');o.data.uv_layers[0].data.foreach_get('uv',a);return a.reshape(-1,3,2).astype(float)
if __name__=='__main__':
    step=sys.argv[1] if len(sys.argv)>1 else 'all'
    if step=='one':pickle.dump(one(sys.argv[2]),open(f'{TMP}/{sys.argv[2]}.pkl','wb'))
    if step in('parts','all'):parts()
    if step in('bake','all'):bake()
    if step in('paint','all'):
        from paint import paint;paint(TMP,OUT,SZ);log('done')
