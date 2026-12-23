"""Atlas of four stands (maritime pine twice, eucalyptus, oak) and, with "copas", of two
single street-tree crowns, for src/trees.ts. Blender bpy."""
import bpy,math,os,sys,numpy as np
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/geodata/');TMP=os.environ.get('COSTA_TMP','/tmp');N=512;rng=np.random.default_rng(11)
V=[];F=[];C=[];M=[]
def tube(pts,r,c):
    global V;pts=np.array(pts,float);n=6;o=sum(map(len,V))
    for i,(p,q) in enumerate(zip(pts,r)):
        d=pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)];d/=np.linalg.norm(d)+1e-9;a=np.cross(d,[.3,1,.2]);a/=np.linalg.norm(a);b=np.cross(d,a)
        t=np.arange(n)*2*np.pi/n;ring=np.cos(t)[:,None]*a+np.sin(t)[:,None]*b;V.append(p+ring*q);M.append(ring);C.append(np.tile(np.array(c)*rng.uniform(.8,1.15),(n,1)))
        if i:
            for k in range(n):F.append((o+(i-1)*n+k,o+(i-1)*n+(k+1)%n,o+i*n+(k+1)%n,o+i*n+k))
def clump(p,rad,n,size,c,flat=.7,droop=0,centre=None):
    """Sprays of leaves; normals follow the clump so that it shades as one volume."""
    q=rng.normal(0,1,(n,3));q/=np.linalg.norm(q,axis=1,keepdims=True);q*=rng.uniform(.25,1,(n,1))**.5;out=q.copy();q=q*np.array([rad,rad,rad*flat])+p
    q[:,2]-=droop*rng.uniform(0,1,n)*rad;a=rng.normal(0,1,(n,3));a[:,2]-=droop*1.6;a/=np.linalg.norm(a,axis=1,keepdims=True);b=np.cross(a,rng.normal(0,1,(n,3)));b/=np.linalg.norm(b,axis=1,keepdims=True)
    s=size*rng.uniform(.6,1.3,(n,1));w=s*(.32 if droop else .42);v=np.stack([q-a*s-b*w*.4,q-a*s*.1+b*w,q+a*s,q-a*s*.1-b*w],1);o=sum(map(len,V));V.append(v.reshape(-1,3))
    nn=out+np.array([0,0,.35]);nn+=.35*rng.normal(0,1,(n,3));nn/=np.linalg.norm(nn,axis=1,keepdims=True);M.append(np.repeat(nn,4,0))
    light=.62+.5*np.clip(out[:,2:]*.5+.5,0,1);C.append(np.repeat(np.array(c)*light*rng.uniform(.72,1.28,(n,1))*(1+rng.normal(0,.07,(n,3))),4,0));F.extend((o+4*i,o+4*i+1,o+4*i+2,o+4*i+3) for i in range(n))
bark=(.20,.13,.095)
def pine(x,y,h,w):
    lean=rng.normal(0,.035,2);t=np.linspace(0,1,7);P=np.stack([x+lean[0]*h*t+.02*h*np.sin(3*t+x),y+lean[1]*h*t,h*t*.96],1);tube(P,.024*h*(1-.75*t)*.55,bark)
    for i in range(int(15+4*rng.random())):
        u=rng.uniform(.42,1);z=h*u*.95;a=rng.uniform(0,2*np.pi);r=w*(1.05-u)**.55*rng.uniform(.45,1.05)+.05*w;b=P[0]+(P[-1]-P[0])*u*.97;e=b+np.array([math.cos(a)*r,math.sin(a)*r,h*rng.uniform(.02,.09)])
        tube([b,(b+e)/2+[0,0,-.01*h],e],np.array([.007,.005,.002])*h*.7,bark)
        for k in range(3):clump(e+rng.normal(0,.045*h,3)*[1,1,.5],h*rng.uniform(.055,.095),150,h*.017,(.105,.165,.07),.58)
def euca(x,y,h,w):
    t=np.linspace(0,1,8);P=np.stack([x+.03*h*np.sin(2.3*t+x*3),y+.02*h*t,h*t*.97],1);tube(P,.017*h*(1-.8*t)*.6,(.46,.41,.35))
    for i in range(20):
        u=rng.uniform(.30,1);a=rng.uniform(0,2*np.pi);r=w*rng.uniform(.25,1)*(1.12-u)**.5;b=np.array([np.interp(u,t,P[:,k]) for k in range(3)]);e=b+np.array([math.cos(a)*r,math.sin(a)*r,h*rng.uniform(.05,.12)])
        tube([b,(b+e)/2,e],np.array([.005,.004,.0015])*h*.7,(.40,.35,.30))
        for k in range(3):clump(e+rng.normal(0,.04*h,3),h*rng.uniform(.05,.085),105,h*.019,(.15,.21,.125),1.05,.7)
def oak(x,y,h,w):
    tube([(x,y,0),(x,y,h*.5)],[.03*h,.02*h],(.17,.14,.11))
    for i in range(46):
        a=rng.uniform(0,2*np.pi);z=rng.uniform(.10,.88);r=w*math.sqrt(max(.02,1-((z-.42)/.52)**2))*rng.uniform(.55,.95);clump(np.array([x+math.cos(a)*r,y+math.sin(a)*r,h*z]),h*rng.uniform(.10,.17),170,h*.019,(.125,.185,.06),.85)
def scrub(x0,x1,h,c=(.12,.165,.055)):
    for i in range(26):clump(np.array([rng.uniform(x0,x1),rng.uniform(-.25,.25),h*rng.uniform(.1,.6)]),h*rng.uniform(.35,.65),190,.0105,np.array(c)*rng.uniform(.75,1.25),.9)
sets=[lambda:(pine(-.27,.05,.80,.17),pine(-.02,-.1,.97,.2),pine(.24,.08,.86,.18),scrub(-.42,.42,.13)),
      lambda:(pine(-.12,0,.93,.21),pine(.2,.1,.72,.17),euca(-.33,.1,.78,.1),scrub(-.42,.42,.16)),
      lambda:(euca(-.27,0,.88,.13),euca(-.05,.1,.98,.14),euca(.15,-.1,.83,.12),euca(.33,.1,.73,.1),scrub(-.42,.42,.14)),
      lambda:(oak(-.2,.05,.72,.26),oak(.19,-.05,.88,.27),scrub(-.44,.44,.24,(.14,.17,.05)))]
def crown(flat):
    for i in range(64):
        q=rng.normal(0,1,3);q/=np.linalg.norm(q);q*=rng.uniform(.2,1)**.4;clump(np.array([.5*q[0]*.74,.5*q[1]*.74,.5+.5*q[2]*.74*flat]),rng.uniform(.07,.125),190,.0165,(.125,.185,.06),.85)
name,rows='arboles',2
if 'copas' in sys.argv:name,rows,N,sets='copas',1,256,[lambda:crown(1),lambda:crown(.9)]
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
def build(name):
    me=bpy.data.meshes.new(name);me.from_pydata(np.concatenate(V).tolist(),[],F)
    for n,a in (('col',np.clip(np.concatenate(C),0,1)),('nrm',np.concatenate(M))):k=me.attributes.new(n,'FLOAT_VECTOR','POINT');k.data.foreach_set('vector',a.astype('f').ravel())
    o=bpy.data.objects.new(name,me);s.collection.objects.link(o);return o
mats=[]
for kind in('col','nrm'):
    m=bpy.data.materials.new(kind);m.use_nodes=True;t=m.node_tree;t.nodes.clear();a=t.nodes.new('ShaderNodeAttribute');a.attribute_name=kind;e=t.nodes.new('ShaderNodeEmission');o=t.nodes.new('ShaderNodeOutputMaterial')
    x=t.nodes.new('ShaderNodeVectorMath')
    if kind=='col':
        ao=t.nodes.new('ShaderNodeAmbientOcclusion');ao.samples=8;ao.inputs['Distance'].default_value=.16;p=t.nodes.new('ShaderNodeMath');p.operation='POWER';p.inputs[1].default_value=.9;t.links.new(ao.outputs['AO'],p.inputs[0])
        x.operation='SCALE';t.links.new(a.outputs['Vector'],x.inputs[0]);t.links.new(p.outputs[0],x.inputs['Scale'])
    else:x.operation='MULTIPLY_ADD';t.links.new(a.outputs['Vector'],x.inputs[0]);x.inputs[1].default_value=(.5,.5,.5);x.inputs[2].default_value=(.5,.5,.5)
    t.links.new(x.outputs[0],e.inputs['Color']);t.links.new(e.outputs[0],o.inputs['Surface']);mats.append(m)
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=20;s.cycles.use_denoising=False;s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=N;s.view_settings.view_transform='Raw';s.cycles.transparent_max_bounces=2
s.render.image_settings.file_format='OPEN_EXR' if 0 else 'PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.color_depth='16'
c=bpy.data.objects.new('c',bpy.data.cameras.new('c'));c.data.type='ORTHO';c.data.ortho_scale=1.04;c.location=(0,-3,.5);c.rotation_euler=(math.pi/2,0,0);s.collection.objects.link(c);s.camera=c
A=np.zeros((rows*N,2*N,4));B=np.zeros((rows*N,2*N,3))
for i,f in enumerate(sets):
    V.clear();F.clear();C.clear();M.clear();f();o=build(str(i));R=[]
    for m in mats:
        o.data.materials.clear();o.data.materials.append(m);s.render.filepath=f'{TMP}/arbol.png';bpy.ops.render.render(write_still=True)
        im=bpy.data.images.load(s.render.filepath);im.colorspace_settings.name='Non-Color';a=np.zeros(N*N*4,'f');im.pixels.foreach_get(a);bpy.data.images.remove(im);R.append(a.reshape(N,N,4)[::-1])
    bpy.data.objects.remove(o);y,x=i//2*N,i%2*N;k=R[0][...,3:];A[y:y+N,x:x+N]=np.concatenate([R[0][...,:3],k],2);B[y:y+N,x:x+N]=R[1][...,:3]
from scipy import ndimage as nd
al=A[...,3];idx=nd.distance_transform_edt(al<.5,return_distances=False,return_indices=True);col=A[idx[0],idx[1],:3];nn=B[idx[0],idx[1]]*2-1
# camera looks along +y: right x, up z, towards the viewer -y
n=np.stack([nn[...,0],nn[...,2],-nn[...,1]],-1);n[...,2]=np.abs(n[...,2])+.25;n/=np.linalg.norm(n,axis=2,keepdims=True)
sr=np.where(col<=.0031308,col*12.92,1.055*np.clip(col,1e-6,1)**(1/2.4)-.055)
Image.fromarray((np.dstack([np.clip(sr,0,1),al])*255+.5).astype('u1'),'RGBA').save(OUT+name+'.webp',quality=82,alpha_quality=85,exact=True,method=6)
Image.fromarray(((n*.5+.5)*255+.5).astype('u1')).save(OUT+name+'-relieve.webp',quality=75,method=6)
