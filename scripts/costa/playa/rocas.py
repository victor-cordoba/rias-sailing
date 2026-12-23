"""Rocas de granito de San Martiño: lajas inclinadas, bolos y sillares.

Se parte de una esfera subdividida, se corta con planos (diaclasas), se
redondea la arista y se erosiona con ruido. Seis piezas, en binario propio:
cabecera de enteros (piezas, luego vértices e índices de cada una) y, por
vértice, x y z en 16 bits, normal en 8 y sombra propia en 8.
Uso: python rocas.py [salida]
"""
import bpy,bmesh,os,sys,struct,numpy as np
from mathutils import Vector,noise
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../public/geodata/')
def rock(seed,size,cuts,faces,rough,strata=0.):
    rng=np.random.default_rng(seed);bpy.ops.wm.read_factory_settings(use_empty=True);b=bmesh.new();bmesh.ops.create_cube(b,size=2)
    for i in range(cuts):
        n=rng.normal(0,1,3);n[1]*=.8;n/=np.linalg.norm(n);bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=Vector(n*rng.uniform(.62,.98)),plane_no=Vector(n),clear_outer=True)
        e=[x for x in b.edges if x.is_boundary]
        if e:bmesh.ops.edgeloop_fill(b,edges=e)
    m=bpy.data.meshes.new('r');b.to_mesh(m);o=bpy.data.objects.new('r',m);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o
    def apply(kind,**k):
        d=o.modifiers.new('m',kind)
        for a,v in k.items():setattr(d,a,v)
        bpy.ops.object.modifier_apply(modifier='m')
    apply('BEVEL',width=.10,segments=2);apply('REMESH',mode='VOXEL',voxel_size=.055,use_smooth_shade=True)
    off=Vector(rng.uniform(-50,50,3))
    for v in o.data.vertices:
        p=v.co.copy();d=noise.fractal(p*1.5+off,1.,2.,4)*rough+noise.ridged_multi_fractal(p*2.6+off,1.,2.1,3,1.,2.)*rough*.28
        if strata:d+=strata*(abs(((p.z+.35*p.x+.16*noise.noise(p*1.7+off))*2.7)%1-.5)**.5-.5)
        v.co=p+v.normal*d
    v=np.array([x.co[:] for x in o.data.vertices])
    # sombra propia: cuánto sobresale cada punto respecto a su entorno
    from scipy.spatial import cKDTree
    t=cKDTree(v);near=t.query(v,60)[0][:,-1].mean();N=np.array([x.normal[:] for x in o.data.vertices]);cav=np.array([((v[k]-p)@n).mean() for p,n,k in zip(v,N,t.query_ball_point(v,near*1.6))]);shade=np.clip(.78-cav/near*2.4,.25,1)
    apply('DECIMATE',ratio=faces/len(o.data.polygons)/2);bpy.ops.object.select_all(action='DESELECT');apply('TRIANGULATE')
    P=np.array([x.co[:] for x in o.data.vertices]);nn=np.array([x.normal[:] for x in o.data.vertices]);s=shade[t.query(P)[1]];T=np.array([p.vertices[:] for p in o.data.polygons])
    P*=np.array(size)/2;nn/=np.array(size);nn/=np.linalg.norm(nn,axis=1,keepdims=True)
    return P[:,[0,2,1]]*[1,1,-1],nn[:,[0,2,1]]*[1,1,-1],s,T   # Blender Z arriba -> Three Y arriba
pieces=[rock(3,(2.6,1.7,.95),9,300,.10,.10),rock(8,(2.2,1.9,1.25),11,300,.11,.08),rock(21,(2.9,1.4,.8),8,260,.09,.12),rock(34,(1.9,1.7,1.5),13,220,.12),rock(55,(2.,1.1,.92),2,150,.05),rock(71,(1.9,1.5,1.2),9,64,.09)]
head=[len(pieces)];body=b''
for P,n,s,T in pieces:
    head+=[len(P),T.size];r=np.zeros(len(P),dtype=[('p','<i2',3),('n','i1',3),('s','u1')]);assert np.abs(P).max()<2
    r['p']=np.round(P/2*32767);r['n']=np.round(n*127);r['s']=np.round(s*255);body+=r.tobytes()+T.astype('<u2').tobytes();body+=b'\0'*(-len(body)%4);print(len(P),len(T))
data=struct.pack(f'<{len(head)}I',*head)+body;open(OUT+'martino-rocas.bin','wb').write(data);print(len(data))
