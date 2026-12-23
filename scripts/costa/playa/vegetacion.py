"""Árboles y matas de San Martiño, modelados aguja a aguja en Blender (bpy 5.3).

Las siluetas siguen las fotos de León: pinos altos de copa abierta y ramas
secas bajo la copa, eucaliptos, pinos quemados, tojo y cañaveral. Salida:
martino-arboles.webp (4 x 2 celdas) y su relieve. Sin fotos ni recursos ajenos.
Uso: python vegetacion.py [salida] [celda ...]
"""
import bpy,math,os,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../public/geodata/')
TMP=os.environ.get('COSTA_TMP','/tmp');N=512;ONLY=[int(v) for v in sys.argv[2:]]
rng=np.random.default_rng(5);V=[];F=[];C=[];M=[];count=0
def add(v,n,c,f):
    global count
    v=np.asarray(v,float);V.append(v);M.append(n);C.append(c);F.append(np.asarray(f)+count);count+=len(v)
def tube(P,r,c,n=6):
    P=np.array(P,float);r=np.broadcast_to(r,len(P));t=np.arange(n)*2*np.pi/n;v=[];m=[]
    for i,p in enumerate(P):
        d=P[min(i+1,len(P)-1)]-P[max(i-1,0)];d/=np.linalg.norm(d)+1e-9;a=np.cross(d,[.31,.9,.2]);a/=np.linalg.norm(a);b=np.cross(d,a)
        ring=np.cos(t)[:,None]*a+np.sin(t)[:,None]*b;v.append(p+ring*r[i]);m.append(ring)
    k=np.arange(n);q=np.concatenate([np.stack([i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k],1) for i in range(len(P)-1)])
    v=np.concatenate(v);add(v,np.concatenate(m),np.array(c)*rng.uniform(.65,1.25,(len(v),1)),q)
def unit(v):return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
def blades(base,d,length,width,c,normal,spread=.25):
    """Una hoja o aguja por fila: rombo estrecho de base a punta."""
    n=len(base);side=unit(np.cross(d,rng.normal(0,1,(n,3))));L=np.broadcast_to(length,n)[:,None]*rng.uniform(.7,1.2,(n,1));W=np.broadcast_to(width,n)[:,None]
    v=np.stack([base,base+d*L*.45+side*W,base+d*L,base+d*L*.45-side*W],1).reshape(-1,3)
    nn=unit(normal+spread*rng.normal(0,1,(n,3)));tone=rng.uniform(.7,1.3,(n,1))*(1+rng.normal(0,.06,(n,3)))
    add(v,np.repeat(nn,4,0),np.repeat(np.array(c)*tone,4,0),np.arange(4*n).reshape(-1,4))
def pad(p,r,needles,length,c,flat=.42,tufts=None,upper=.35):
    """Ramillete de pino: penachos de agujas sobre una almohadilla irregular."""
    k=tufts or max(10,int(1500*r));q=unit(rng.normal(0,1,(k,3)));q[:,2]=np.abs(q[:,2])*rng.choice([1,-.45],k,p=[.78,.22]);rad=rng.uniform(.35,1.12,(k,1))
    o=p+q*rad*np.array([r,r,r*flat]);way=unit(q*[1,1,.6]+[0,0,.75]);b=np.repeat(o,needles,0);d=unit(np.repeat(way,needles,0)+.62*rng.normal(0,1,(k*needles,3)))
    lit=.62+.5*np.clip(q[:,2]*.6+.4,0,1);col=np.repeat(np.array(c)*lit[:,None]*rng.uniform(.75,1.25,(k,1)),needles,0)
    n=unit(np.repeat(unit(q*[1,1,1.3]+[0,0,upper]),needles,0));start=count;blades(b,d,length,length*.055,(1,1,1),n);C[-1]*=np.repeat(col,4,0)
bark=(.125,.095,.075);green=(.112,.128,.048)
def pine(x,y,h,spread,crown=.55,lean=(0,0),pads=17,c=green,dead=6,flat=.55):
    t=np.linspace(0,1,10);wob=rng.uniform(0,6);P=np.stack([x+lean[0]*h*t**1.6+.012*h*np.sin(5*t+wob),y+lean[1]*h*t+.01*h*np.cos(4*t+wob),h*.94*t],1)
    tube(P,.0135*h*(1.08-.8*t),bark,8);at=lambda u:np.array([np.interp(u,t,P[:,k]) for k in range(3)])
    for i in range(dead):   # ramas secas bajo la copa
        u=rng.uniform(crown*.62,crown+.1);a=rng.uniform(0,6.28);b=at(u);r=spread*rng.uniform(.25,.75);e=b+[math.cos(a)*r,math.sin(a)*r,r*rng.uniform(-.25,.3)];mid=(b+e)/2+[0,0,-.06*r]
        tube([b,mid,e],np.array([.0028,.0018,.0007])*h,(.16,.135,.115),4)
        for j in range(3):s=b+(e-b)*rng.uniform(.4,.95);tube([s,s+rng.normal(0,.22*r,3)],np.array([.0011,.0005])*h,(.16,.135,.115),3)
    for i in range(pads):
        u=crown+(1-crown)*(i+rng.uniform(.1,.9))/pads;a=i*2.4+rng.uniform(-.5,.5);w=spread*(1.0-.62*((u-crown)/(1-crown))**1.7)*rng.uniform(.5,1.08);b=at(u*.97)
        e=b+np.array([math.cos(a)*w,math.sin(a)*w,h*rng.uniform(.03,.085)]);mid=(b+e)/2+[0,0,-.012*h]
        tube([b,mid,e],np.array([.0052,.0038,.0016])*h,bark,5)
        for j in range(4):
            z=b+(e-b)*rng.uniform(.5,1.08)+rng.normal(0,.034*h,3)*[1,1,.45];tube([mid,(mid+z)/2,z],np.array([.0024,.0017,.0008])*h,bark,3);pad(z,h*rng.uniform(.036,.066),13,h*.0175,c,flat)
    pad(P[-1]+[0,0,.0],h*.05,13,h*.0175,c,.6)
def euca(x,y,h,spread,c=(.105,.128,.062)):
    t=np.linspace(0,1,9);k=rng.uniform(0,6);P=np.stack([x+.022*h*np.sin(3*t+k)+rng.normal(0,.012)*h*t,y+.02*h*np.cos(3*t+k),h*.95*t],1);tube(P,.0105*h*(1.1-.85*t),(.20,.172,.145),7);at=lambda u:np.array([np.interp(u,t,P[:,j]) for j in range(3)])
    for i in range(24):
        u=.42+.57*(i+rng.random())/24;a=i*2.4+rng.uniform(-.6,.6);w=spread*(1.1-.55*(u-.4)/.6)*rng.uniform(.4,1);b=at(u);e=b+np.array([math.cos(a)*w,math.sin(a)*w,h*rng.uniform(.05,.13)]);tube([b,(b+e)/2,e],np.array([.004,.0028,.0009])*h,(.18,.152,.128),4)
        for j in range(4):
            z=b+(e-b)*rng.uniform(.5,1.1)+rng.normal(0,.028*h,3);m=int(rng.uniform(190,330));q=unit(rng.normal(0,1,(m,3)));r=h*rng.uniform(.028,.055);o=z+q*r*rng.uniform(.2,1,(m,1))*[1,1,.8];d=unit(rng.normal(0,.55,(m,3))+[0,0,-1]);s=count
            blades(o,d,h*.020,h*.0027,np.array(c),unit(q+[0,0,.55]));C[-1]*=np.repeat(.66+.5*np.clip(q[:,2:]*.5+.5,0,1),4,0)
def burnt(x,y,h,spread):
    grey=(.20,.175,.155);t=np.linspace(0,1,9);P=np.stack([x+.03*h*np.sin(3*t),y+0*t,h*.97*t],1);tube(P,.012*h*(1.05-.9*t),grey,7)
    for i in range(26):
        u=rng.uniform(.38,.98);b=np.array([np.interp(u,t,P[:,k]) for k in range(3)]);a=rng.uniform(0,6.28);w=spread*(1.15-u)*rng.uniform(.6,1.6);e=b+[math.cos(a)*w,math.sin(a)*w,w*rng.uniform(.1,.8)];mid=(b+e)/2+rng.normal(0,.05*w,3);tube([b,mid,e],np.array([.0036,.0022,.0008])*h,grey,4)
        for j in range(5):s=b+(e-b)*rng.uniform(.3,1);q=s+unit(rng.normal(0,1,3)+[0,0,.7])*w*rng.uniform(.15,.4);tube([s,q],np.array([.0012,.0004])*h,grey,3)
        if rng.random()<.2:pad(e,h*.03,10,h*.016,(.115,.10,.045),.5)
def bush(x0,x1,h,n,c,leaf=.011,mix=((1,1,1),)):
    """Mata cerrada: un núcleo oscuro y capas de hojas sobre muchos bultos."""
    for i in range(n):
        x=x0+(x1-x0)*(i+rng.random())/n;edge=max(0,1-abs((x-(x0+x1)/2)/((x1-x0)/2))**2.2);r=h*rng.uniform(.17,.30);top=h*(.25+.75*edge)*rng.uniform(.62,1.02)
        tone=np.array(mix[int(rng.integers(len(mix)))])
        for z in np.arange(0,max(top-r,.001)+.6*r,.6*r):
            p=np.array([x+rng.normal(0,.2*r),rng.uniform(-.16,.16),min(z,max(0,top-r))]);m=int(520+9000*r*r*4);q=unit(rng.normal(0,1,(m,3)));q[:,1]=-np.abs(q[:,1]);o=p+q*r*rng.uniform(.75,1.08,(m,1));o[:,2]=np.maximum(o[:,2],0)
            d=unit(q+.6*rng.normal(0,1,(m,3))+[0,0,.45])
            blades(o,d,leaf,leaf*.34,np.array(c)*tone*rng.uniform(.75,1.2),unit(q+[0,0,.4]));C[-1]*=np.repeat(.42+.55*np.clip(q[:,2:]*.6+.3,0,1)+.35*np.clip(o[:,2:]/h,0,1),4,0)
            tube([p+[0,0,-r*.75],p+[0,0,-.3*r],p+[0,0,.3*r],p+[0,0,r*.75]],np.array([.3,.66,.66,.2])*r,np.array(c)*.35,9)
def reeds(n,h,c,width,lean=.16,spread=.37,dry=.25):
    b=np.stack([rng.uniform(-spread,spread,n),rng.uniform(-.2,.2,n),np.zeros(n)],1);H=h*rng.uniform(.55,1.05,n)*(1-.35*np.abs(b[:,0]/spread)**3);way=np.stack([rng.normal(.05,lean,n),rng.normal(0,lean,n),np.ones(n)],1)
    for s in range(3):   # tres tramos que se curvan
        a=b+way*(H*s/3)[:,None]+np.stack([.05*h*(s/3)**2*np.ones(n),0*H,0*H],1);d=unit(way+[[.07*s,0,-.05*s]]);col=np.where(rng.random((n,1))<dry,np.array([[.34,.27,.13]]),np.array([c]))
        blades(a,d,H*.42,width*(1.1-.25*s),(1,1,1),unit(way*[1,1,.4]+rng.normal(0,.4,(n,3))+[0,-.6,.3]));C[-1]*=np.repeat(col*(.5+.28*s),4,0)
def shadegrove():
    for i in range(6):
        x=-.36+.145*i+rng.uniform(-.03,.03);y=rng.uniform(-.2,.2);h=rng.uniform(.74,.97)
        if i%3==1:pine(x,y,h,.125,.5,pads=15,dead=4)
        else:euca(x,y,h,.115)
    bush(-.47,.47,.2,40,(.095,.112,.04),mix=((1,1,1),(1.5,1.0,.7),(.8,1,.9)))
sets=[lambda:pine(0,0,.99,.27,.60,(.03,0)),lambda:pine(-.05,0,.97,.24,.66,(.12,0),13,dead=9,flat=.46),lambda:(pine(-.13,.08,.86,.17,.62,(-.05,0),11),pine(.10,-.04,.98,.21,.58,(.05,0),14)),lambda:euca(0,0,.99,.19),
      shadegrove,lambda:burnt(0,0,.98,.30),lambda:bush(-.47,.47,.60,30,(.135,.142,.052),mix=((1,1,1),(1.45,1.05,.7),(.8,1.05,.9),(1.25,1.3,.8))),lambda:reeds(1500,.86,(.155,.175,.075),.0042)]
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;mats=[]
for kind in('col','nrm'):
    m=bpy.data.materials.new(kind);m.use_nodes=True;t=m.node_tree;t.nodes.clear();a=t.nodes.new('ShaderNodeAttribute');a.attribute_name=kind;e=t.nodes.new('ShaderNodeEmission');o=t.nodes.new('ShaderNodeOutputMaterial');x=t.nodes.new('ShaderNodeVectorMath')
    if kind=='col':
        ao=t.nodes.new('ShaderNodeAmbientOcclusion');ao.samples=6;ao.inputs['Distance'].default_value=.09;x.operation='SCALE';t.links.new(a.outputs['Vector'],x.inputs[0]);t.links.new(ao.outputs['AO'],x.inputs['Scale'])
    else:x.operation='MULTIPLY_ADD';t.links.new(a.outputs['Vector'],x.inputs[0]);x.inputs[1].default_value=(.5,.5,.5);x.inputs[2].default_value=(.5,.5,.5)
    t.links.new(x.outputs[0],e.inputs['Color']);t.links.new(e.outputs[0],o.inputs['Surface']);mats.append(m)
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.use_denoising=False;s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=N;s.view_settings.view_transform='Raw';s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.color_depth='16'
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));cam.data.type='ORTHO';cam.data.ortho_scale=1.03;cam.location=(0,-3,.505);cam.rotation_euler=(math.pi/2,0,0);s.collection.objects.link(cam);s.camera=cam
cells={}
for i,f in enumerate(sets):
    path=f'{TMP}/martino-celda-{i}.npy'
    if ONLY and i not in ONLY and os.path.exists(path):cells[i]=np.load(path);continue
    rng=np.random.default_rng(500+i);V.clear();F.clear();C.clear();M.clear();count=0;f()
    me=bpy.data.meshes.new(str(i));me.from_pydata(np.concatenate(V).tolist(),[],[r for q in F for r in q.tolist()])
    for n,a in(('col',np.clip(np.concatenate(C),0,1)),('nrm',np.concatenate(M))):k=me.attributes.new(n,'FLOAT_VECTOR','POINT');k.data.foreach_set('vector',a.astype('f').ravel())
    o=bpy.data.objects.new(str(i),me);s.collection.objects.link(o);R=[]
    for j,m in enumerate(mats):
        o.data.materials.clear();o.data.materials.append(m);s.cycles.samples=(40,24)[j];s.render.filepath=f'{TMP}/celda.png';bpy.ops.render.render(write_still=True)
        im=bpy.data.images.load(s.render.filepath);im.colorspace_settings.name='Non-Color';a=np.zeros(N*N*4,'f');im.pixels.foreach_get(a);bpy.data.images.remove(im);R.append(a.reshape(N,N,4)[::-1])
    bpy.data.objects.remove(o);cells[i]=np.concatenate(R,2);np.save(path,cells[i]);print('celda',i,count)
A=np.zeros((2*N,4*N,8),'f')
for i,c in cells.items():A[i//4*N:i//4*N+N,i%4*N:i%4*N+N]=c
al=A[...,3];ids=nd.distance_transform_edt(al<.55,return_distances=False,return_indices=True);col=A[ids[0],ids[1],:3];nn=A[ids[0],ids[1],4:7]*2-1
n=np.stack([nn[...,0],nn[...,2],-nn[...,1]],-1);n[...,2]=np.abs(n[...,2])+.25;n/=np.linalg.norm(n,axis=2,keepdims=True)
sr=np.where(col<=.0031308,col*12.92,1.055*np.clip(col,1e-6,1)**(1/2.4)-.055)
Image.fromarray((np.dstack([np.clip(sr,0,1),np.clip(al*1.25,0,1)])*255+.5).astype('u1')).save(OUT+'martino-arboles.webp',quality=80,alpha_quality=82,exact=True,method=6)
Image.fromarray(((n*.5+.5)*255+.5).astype('u1')).resize((2*N,N),Image.LANCZOS).save(OUT+'martino-arboles-relieve.webp',quality=74,method=6)
print({f:os.path.getsize(OUT+f) for f in('martino-arboles.webp','martino-arboles-relieve.webp')})
