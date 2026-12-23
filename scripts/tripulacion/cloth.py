from rig import *
import bmesh
from scipy.sparse import coo_matrix,diags
def region(p,sel,name,cuts=()):
    """Piece of the posed body as an independent mesh, verts chosen on the rest pose."""
    k=np.zeros(len(p.raw),bool);k[:13380]=sel[:13380]
    fv=p.a['faceVerts'].reshape(-1,4).astype(int);ok=k[fv].all(1);fu=p.a['faceUVs'].reshape(-1,4)
    ids=np.unique(fv[ok]);mp=np.full(len(p.raw),-1);mp[ids]=np.arange(len(ids))
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(x) for x in p.rest[ids]],[],mp[fv[ok]].tolist())
    uv=p.a['uvs'].reshape(-1,2)[fu[ok]].reshape(-1,2).astype('f');me.uv_layers.new(name='mh').data.foreach_set('uv',uv.ravel())
    r=me.attributes.new('posed','FLOAT_VECTOR','POINT');r.data.foreach_set('vector',p.body[ids].astype('f').ravel())
    b=bmesh.new();b.from_mesh(me)
    for c,n in cuts:  # keep the side the normal points away from
        side=c[0]
        def mine(v):return side==0 or v.co.x*side>.08
        g=[v for v in b.verts if mine(v)];g+=[e for e in b.edges if all(mine(v) for v in e.verts)]+[f for f in b.faces if all(mine(v) for v in f.verts)]
        bmesh.ops.bisect_plane(b,geom=g,plane_co=c,plane_no=n,clear_outer=True,dist=.0008)
    bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS');b.to_mesh(me);b.free()
    q=np.zeros(len(me.vertices)*3,'f');me.vertices.foreach_get('co',q);w=np.zeros_like(q);me.attributes['posed'].data.foreach_get('vector',w)
    r=me.attributes.new('rest','FLOAT_VECTOR','POINT');me.attributes['rest'].data.foreach_set('vector',q);me.vertices.foreach_set('co',w)
    me.attributes.remove(me.attributes['posed']);me.update()
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob)
    return ob
def active(ob):
    bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
def subdivide(ob,n=1):
    active(ob);m=ob.modifiers.new('s','SUBSURF');m.levels=n;m.render_levels=n;bpy.ops.object.modifier_apply(modifier='s')
def co(ob):
    a=np.zeros(len(ob.data.vertices)*3,'f');ob.data.vertices.foreach_get('co',a);return a.reshape(-1,3).astype(float)
def setco(ob,p):ob.data.vertices.foreach_set('co',p.astype('f').ravel());ob.data.update()
def attr(ob,n):
    a=np.zeros(len(ob.data.vertices)*3,'f');ob.data.attributes[n].data.foreach_get('vector',a);return a.reshape(-1,3)
def normals(ob):
    a=np.zeros(len(ob.data.vertices)*3,'f');ob.data.vertices.foreach_get('normal',a);return a.reshape(-1,3).astype(float)
def adjacency(ob):
    e=np.zeros(len(ob.data.edges)*2,'i');ob.data.edges.foreach_get('vertices',e);e=e.reshape(-1,2);n=len(ob.data.vertices)
    A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr()
    return diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A
def boundary(ob):
    b=bmesh.new();b.from_mesh(ob.data);r=np.array([v.is_boundary for v in b.verts]);b.free();return r
def relax(ob,q,n,fix=None,f=.5):
    A=adjacency(ob)
    for _ in range(n):
        r=q+f*(A@q-q)
        if fix is not None:r[fix]=q[fix]
        q=r
    return q
def shell(p,sel,name,off,smooth=14,sub=1,cuts=()):
    ob=region(p,sel,name,cuts);subdivide(ob,sub)
    q=co(ob);b=boundary(ob)
    q=relax(ob,q,smooth,b);setco(ob,q);n=normals(ob)
    n=relax(ob,n,6);n/=np.linalg.norm(n,axis=1,keepdims=True)
    o=off(attr(ob,'rest')) if callable(off) else off
    setco(ob,q+n*np.reshape(o,(-1,1)) if np.ndim(o) else q+n*o)
    return ob
def simulate(ob,body,pin,frames=36,grow=-.08,stiff=18,bend=1.5,gravity=.6,mass=.25):
    s=bpy.context.scene;active(body)
    if not body.modifiers.get('col'):
        c=body.modifiers.new('col','COLLISION');body.collision.thickness_outer=.006;body.collision.cloth_friction=12
    active(ob);g=ob.vertex_groups.new(name='pin')
    for w in np.unique(np.round(pin,2)):
        if w>0:g.add(np.nonzero(np.round(pin,2)==w)[0].tolist(),float(w),'REPLACE')
    m=ob.modifiers.new('cloth','CLOTH');c=m.settings;c.quality=6;c.mass=mass
    c.tension_stiffness=c.compression_stiffness=stiff;c.shear_stiffness=stiff*.6;c.bending_stiffness=bend
    c.tension_damping=c.compression_damping=c.shear_damping=8;c.bending_damping=1;c.air_damping=2
    c.vertex_group_mass='pin';c.pin_stiffness=2;c.shrink_min=grow;c.effector_weights.gravity=gravity
    k=m.collision_settings;k.distance_min=.005;k.collision_quality=3;k.use_self_collision=True;k.self_distance_min=.003;k.self_friction=4
    s.frame_start=1;s.frame_end=frames;m.point_cache.frame_end=frames
    for f in range(1,frames+1):s.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get();e=ob.evaluated_get(dg).to_mesh();a=np.zeros(len(e.vertices)*3,'f');e.vertices.foreach_get('co',a)
    ob.modifiers.remove(m);setco(ob,a.reshape(-1,3));s.frame_set(1)
def smooth01(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
