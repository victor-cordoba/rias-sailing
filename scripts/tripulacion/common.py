import bpy,mh,numpy as np,math
from mathutils import Vector,Matrix
from mh import TMP,OUTPUT
TX=mh.A+'textures/'
def fit(name,v):
    m,a=mh.pack('proxies/'+name+'.pack')
    r=a['refs'].reshape(-1,3).astype(int);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3)
    s=np.array([abs(v[i][ax]-v[j][ax])/d for ax,(i,j,d) in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
    # scale rows are x,y,z reference spans
    p=(v[r]*w[...,None]).sum(1)+o*s
    return p,a
def polys(a):
    sizes=a['faceSizes'] if 'faceSizes' in a else np.full(len(a['faceVerts'])//4,4)
    return sizes,a['faceVerts'],a['faceUVs'],a['uvs'].reshape(-1,2)
def mesh(name,p,sizes,fv,fu,uv,keep=None):
    faces=[];uvs=[];o=0
    for s in map(int,sizes):
        f=list(map(int,fv[o:o+s]));t=fu[o:o+s];o+=s
        if len(set(f))<len(f):
            q=[i for i in range(len(f)) if f[i] not in f[:i]];f=[f[i] for i in q];t=[t[i] for i in q]
            if len(f)<3:continue
        if keep is not None and not all(keep[i] for i in f):continue
        faces.append(f);uvs+=[uv[i] for i in t]
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(x) for x in p],[],faces)
    l=me.uv_layers.new(name='mh');l.data.foreach_set('uv',np.array(uvs,'f').ravel())
    me.polygons.foreach_set('use_smooth',[True]*len(faces))
    ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob)
    bm_clean(me);return ob
def bm_clean(me):
    import bmesh
    b=bmesh.new();b.from_mesh(me);bmesh.ops.delete(b,geom=[x for x in b.verts if not x.link_faces],context='VERTS');b.to_mesh(me);b.free()
def mat(name,tex=None,color=(1,1,1),rough=.5,alpha=False,tint=None,sss=0,normal=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=rough
    b.inputs['Base Color'].default_value=(*color,1)
    if tex:
        t=n.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(tex,check_existing=True)
        out=t.outputs['Color']
        if tint:
            x=n.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1
            n.links.new(out,x.inputs[6]);x.inputs[7].default_value=(*tint,1);out=x.outputs[2]
        n.links.new(out,b.inputs['Base Color'])
        if alpha:n.links.new(t.outputs['Alpha'],b.inputs['Alpha'])
    if sss:
        b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(.012,.004,.002)
        b.inputs['Subsurface Scale'].default_value=1
    if normal:
        t=n.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(normal,check_existing=True);t.image.colorspace_settings.name='Non-Color'
        q=n.nodes.new('ShaderNodeNormalMap');n.links.new(t.outputs[0],q.inputs['Color']);n.links.new(q.outputs[0],b.inputs['Normal'])
    return m
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def render(path,cam,look,lens=60,res=(500,600),samples=24):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=samples;s.cycles.use_denoising=True
    s.render.resolution_x,s.render.resolution_y=res;s.render.filepath=path;s.render.image_settings.file_format='JPEG'
    s.view_settings.view_transform='AgX'
    if not s.world:
        w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.7,.95,1);w.node_tree.nodes['Background'].inputs[1].default_value=.6
        l=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN'));l.data.energy=4;l.data.angle=.02;l.rotation_euler=(.8,.35,.5);s.collection.objects.link(l)
    c=s.camera
    if not c:c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));s.collection.objects.link(c);s.camera=c
    c.data.lens=lens;c.location=cam;c.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat('-Z','Y').to_euler();c.data.clip_start=.01
    bpy.ops.render.render(write_still=True)
