"""Rocas escaneadas para San Martiño, reducidas y horneadas en un atlas.

Origen: siete modelos de Poly Haven (CC0), carpeta con los glTF de 2k.
De cada escaneo sale una pieza ligera con el relieve en un mapa de normales.
Salida: martino-rocas.bin, martino-roca.webp (color) y
martino-roca-relieve.webp (RG normal tangente, B oclusión).
Binario: cabecera de enteros (piezas, luego vértices e índices de cada una) y,
por vértice, xyz y uv en 16 bits, normal en 8 y relleno en 8 (16 bytes).
Uso: python escaneos.py <carpeta de escaneos> [salida]
"""
import os,struct,sys
import bpy,numpy as np
from PIL import Image
SRC=os.path.abspath(sys.argv[1])
OUT=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../public/geodata/')
SIZE=2048
# nombre, casilla (x, y desde arriba, lado), triángulos, versión lejana
PIECES=[('namaqualand_cliff_02',(0,0,1024),2200),('namaqualand_cliff_01',(1024,0,1024),1500),('rock_face_01',(0,1024,1024),1100),
        ('namaqualand_boulder_03',(1024,1024,512),420),('namaqualand_boulder_04',(1536,1024,512),420),
        ('namaqualand_boulder_05',(1024,1536,512),380),('namaqualand_boulder_06',(1536,1536,512),380)]
SMALL=[('namaqualand_boulder_05',90),('namaqualand_boulder_06',90)]

def bake(name,cell,faces):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.device='CPU'
    bpy.ops.import_scene.gltf(filepath=f'{SRC}/{name}/{name}.gltf')
    parts=[o for o in bpy.context.scene.objects if o.type=='MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    if len(parts)>1:bpy.ops.object.join()
    high=bpy.context.view_layer.objects.active;high.parent=None
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    v=np.empty(len(high.data.vertices)*3);high.data.vertices.foreach_get('co',v);v=v.reshape(-1,3)
    lo,hi=v.min(0),v.max(0);k=2/max(hi[:2]-lo[:2])
    high.data.vertices.foreach_set('co',((v-(lo+hi)/2)*k).ravel());high.data.update()
    lows=[]
    for i,n in enumerate([faces]+[f for m,f in SMALL if m==name]):
        low=high.copy();low.data=high.data.copy();s.collection.objects.link(low)
        bpy.ops.object.select_all(action='DESELECT');low.select_set(True);bpy.context.view_layer.objects.active=low
        d=low.modifiers.new('d','DECIMATE');d.ratio=n/len(low.data.polygons);d.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier='d')
        low.data.normals_split_custom_set([(0,0,0)]*len(low.data.loops))
        bpy.ops.object.shade_smooth()
        if i==0:
            bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.012);bpy.ops.object.mode_set(mode='OBJECT')
        lows.append(low)
    low=lows[0];side=cell[2]
    # la versión lejana toma las coordenadas de la cercana
    for far in lows[1:]:
        t=far.modifiers.new('t','DATA_TRANSFER');t.object=low;t.use_loop_data=True;t.data_types_loops={'UV'};t.loop_mapping='POLYINTERP_NEAREST'
        bpy.context.view_layer.objects.active=far;bpy.ops.object.modifier_apply(modifier='t')
    m=bpy.data.materials.new('low');m.use_nodes=True;low.data.materials.clear();low.data.materials.append(m)
    node=m.node_tree.nodes.new('ShaderNodeTexImage');m.node_tree.nodes.active=node
    out={}
    for kind in ('DIFFUSE','NORMAL','AO'):
        im=bpy.data.images.new(kind,side,side,float_buffer=kind!='DIFFUSE');node.image=im
        if kind!='DIFFUSE':im.colorspace_settings.name='Non-Color'
        bpy.ops.object.select_all(action='DESELECT');high.select_set(True);low.select_set(True);bpy.context.view_layer.objects.active=low
        s.cycles.samples=48 if kind=='AO' else 1
        for l in lows[1:]:l.hide_render=True
        if kind=='AO':   # solo la pieza lejana estorba; la escaneada se sombrea a sí misma
            low.hide_render=False
        bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=.05,max_ray_distance=.12,margin=10,
            pass_filter={'COLOR'} if kind=='DIFFUSE' else set())
        a=np.empty(side*side*4,'f');im.pixels.foreach_get(a);out[kind]=a.reshape(side,side,4)[::-1,:,:3]
    meshes=[]
    for l in lows:
        me=l.data;me.calc_loop_triangles();uv=me.uv_layers.active.data
        seen={};P=[];N=[];U=[];T=[]
        for t in me.loop_triangles:
            for li in t.loops:
                vi=me.loops[li].vertex_index;u=uv[li].uv;key=(vi,round(u.x,4),round(u.y,4))
                if key not in seen:
                    seen[key]=len(P);P.append(me.vertices[vi].co[:]);N.append(me.vertices[vi].normal[:])
                    U.append(((cell[0]+u.x*side)/SIZE,1-(cell[1]+(1-u.y)*side)/SIZE))
                T.append(seen[key])
        meshes.append(tuple(np.array(x) for x in (P,N,U,T)))
    return meshes,out

colour=np.zeros((SIZE,SIZE,3),'f');relief=np.zeros((SIZE,SIZE,3),'f');near=[];far=[]
for name,cell,faces in PIECES:
    meshes,o=bake(name,cell,faces);near.append(meshes[0]);far+=meshes[1:]
    x,y,n=cell;c=o['DIFFUSE']
    # El granito de Cíes es gris pardo: menos naranja y misma media en todas.
    lum=c@np.array([.2126,.7152,.0722],'f');ok=lum>.002
    grey=lum[...,None]*np.array([1.07,.99,.86],'f');c=grey*.68+c*.32;c*=.20/lum[ok].mean()
    colour[y:y+n,x:x+n]=c;relief[y:y+n,x:x+n]=np.dstack([o['NORMAL'][...,:2],o['AO'][...,0]])
    print(name,[len(m[0]) for m in meshes],[len(m[3])//3 for m in meshes],c[ok].mean(0),o['AO'][ok].mean())
def save(name,a,q):Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).save(OUT+name+'.webp',quality=q,method=6);print(name,os.path.getsize(OUT+name+'.webp'))
save('martino-roca',np.where(colour<=.0031308,colour*12.92,1.055*np.maximum(colour,1e-6)**(1/2.4)-.055),82)
save('martino-roca-relieve',relief,86)
head=[len(near+far)];body=b''
for P,N,U,T in near+far:
    head+=[len(P),len(T)];r=np.zeros(len(P),dtype=[('p','<i2',3),('u','<u2',2),('n','i1',3),('_','u1',3)])
    P=P[:,[0,2,1]]*[1,1,-1];N=N[:,[0,2,1]]*[1,1,-1];assert np.abs(P).max()<2
    r['p']=np.round(P/2*32767);r['u']=np.round(np.clip(U,0,1)*65535);r['n']=np.round(N*127)
    body+=r.tobytes()+T.astype('<u2').tobytes();body+=b'\0'*(-len(body)%4)
data=struct.pack(f'<{len(head)}I',*head)+body;open(OUT+'martino-rocas.bin','wb').write(data);print(len(data))
