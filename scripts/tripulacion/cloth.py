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
    ob=region(p,sel,name,cuts)
    # the body has tight rings of faces on the breast; cloth would knot there
    b=bmesh.new();b.from_mesh(ob.data);L=b.verts.layers.float_vector['rest'];n=p.h('neck01')[2]
    g=[v for v in b.verts if v[L][1]<-.04 and .04<abs(v[L][0])<.19 and n-.30<v[L][2]<n-.06]
    bmesh.ops.remove_doubles(b,verts=g,dist=.014);b.to_mesh(ob.data);b.free();ob.data.polygons.foreach_set('use_smooth',[True]*len(ob.data.polygons))
    subdivide(ob,sub)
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

def even_edge(ob,n=30,where=None):
    """Turn the stepped outline of a cut into a clean line, posed and at rest."""
    b=bmesh.new();b.from_mesh(ob.data);b.verts.index_update();E=np.array([[v.index for v in e.verts] for e in b.edges if e.is_boundary]);b.free()
    R=attr(ob,'rest').astype(float);q=co(ob);bd=boundary(ob)
    if where is not None:E=E[where(R)[E].all(1)]
    k=np.zeros(len(q));np.add.at(k,E.ravel(),1);m=k>1
    for A in(q,R):
        for _ in range(n):
            t=np.zeros_like(A);np.add.at(t,E[:,0],A[E[:,1]]);np.add.at(t,E[:,1],A[E[:,0]]);A[m]=.5*A[m]+.5*t[m]/k[m,None]
    q=relax(ob,q,10,bd,.5);R=relax(ob,R,10,bd,.5);setco(ob,q);ob.data.attributes['rest'].data.foreach_set('vector',R.astype('f').ravel())

def pit_open(ob,sh,body,n=40):
    """Iron the cloth that bunched up under the arm until it lies in one layer."""
    R=attr(ob,'rest').astype(float);q=co(ob);X=np.stack([abs(R[:,0]),R[:,1],R[:,2]],1);k=np.clip(1.6*np.exp(-(((X-(np.asarray(sh)+np.array([-.01,.01,-.095])))/.070)**2).sum(1)),0,1)[:,None]
    b=boundary(ob)
    from mathutils.bvhtree import BVHTree
    skin=BVHTree.FromPolygons(co(body).tolist(),[list(f.vertices) for f in body.data.polygons]);near=np.nonzero(k[:,0]>.01)[0]
    for _ in range(3):
        q=q+(relax(ob,q,n,b)-q)*k
        for turn in range(3): # and never closer to the skin than the cloth is thick
            push=np.zeros_like(q)
            for i in near:
                c,m,_,_=skin.find_nearest(Vector(q[i]));d=(Vector(q[i])-c).dot(m)
                if d<.011:push[i]=np.array(m)*(.011-d)
            q=q+push
            for _ in range(2):q[near]=(q+.35*(relax(ob,q,1,b)-q)*k)[near]
    setco(ob,q)

# how much each upper garment hangs clear of the waist: a fleece all of it
HANG={'infiesta':.7,'nemo':.45,'capitan':.35,'sobrina':.45}
def fall(p):
    """Extra ease for a garment that hangs from the chest instead of following the waist.

    For each direction round the trunk, how far the widest point above stands out from the
    body here. Returns a function of the resting position, in metres."""
    r=p.rest[:13380];hip=p.h('upperleg01.L')[2];neck=p.h('neck01')[2];arm=p.G[:13380][:,[i for i,b in enumerate(BONES) if b.startswith(('ua','fa','hand'))]].sum(1)
    top=neck-.20;t=r[(arm<.25)&(r[:,2]>hip-.14)&(r[:,2]<top+.02)];cy=t[:,1].mean();na,nz=48,int((top-hip+.12)/.012)
    a=np.arctan2(t[:,0],-(t[:,1]-cy));d=np.hypot(t[:,0],t[:,1]-cy);A=np.arange(na)*2*np.pi/na-np.pi;Z=top-np.arange(nz)*.012;T=np.zeros((nz,na))
    for i in range(nz):
        for j in range(na):
            w=np.exp(-((t[:,2]-Z[i])/.010)**2-(np.angle(np.exp(1j*(a-A[j])))/.10)**2);T[i,j]=(w@d)/max(1e-9,w.sum())
    E=np.maximum.accumulate(T,0)-T
    for _ in range(4):E=.5*E+.25*(np.roll(E,1,1)+np.roll(E,-1,1));E[1:-1]=.5*E[1:-1]+.25*(E[2:]+E[:-2])
    from scipy.ndimage import map_coordinates
    def f(R):
        R=np.asarray(R,float);i=(top-R[:,2])/.012;j=(np.arctan2(R[:,0],-(R[:,1]-cy))+np.pi)*na/(2*np.pi);e=map_coordinates(np.c_[E,E[:,:1]],[np.clip(i,0,nz-1),np.clip(j,0,na)],order=1);return e*smooth01(-1,2,i)*(abs(R[:,0])<.26)
    return f

LEG={'lino':(.056,.050)} # a narrower leg for a smaller build, or the hem rings like a bell
def straight(p,knee=.068,hem=.071):
    """Extra ease for a straight trouser leg, that lets the thigh and the calf be guessed without clinging.

    Below mid thigh every section grows towards a circle round the leg, of the radius given
    at the knee and at the hem, in metres. Returns a function of the resting position."""
    r=p.rest[:13380];leg=p.G[:13380][:,[i for i,b in enumerate(BONES) if b.startswith(('th','shin','foot'))]].sum(1)>.6;hip=p.h('upperleg01.L')[2];kz=p.h('lowerleg01.L')[2];an=p.h('foot.L')[2]
    Z=np.linspace(an-.02,hip-.08,50);t=r[leg&(r[:,0]>.01)];C=np.array([(lambda s:(s[:,:2].min(0)+s[:,:2].max(0))/2)(t[abs(t[:,2]-z)<.032]) for z in np.maximum(Z,an+.05)])
    for _ in range(3):C[1:-1]=.5*C[1:-1]+.25*(C[2:]+C[:-2])
    def f(R):
        R=np.asarray(R,float);z=R[:,2];c=np.stack([np.interp(z,Z,C[:,i]) for i in(0,1)],1);d=np.hypot(abs(R[:,0])-c[:,0],R[:,1]-c[:,1]);want=np.interp(z,[an,kz,hip-.15],[hem,knee,.074]);return np.clip(want-d-.012,0,.05)*smooth01(hip-.12,hip-.26,z)
    return f
def cuff(ob,p,posed):
    """Open the end of both trouser legs: as wide as a hand above it, and cut square to the shin."""
    q=co(ob);R=attr(ob,'rest').astype(float);B=p.body if posed else p.rest;e=boundary(ob)
    J=lambda n:B[p.m['joints'][p.bone_(n)['head']]].mean(0)
    for s,x in((1,'.L'),(-1,'.R')):
        k,a=J('lowerleg01'+x),J('foot'+x);u=(k-a)/np.linalg.norm(k-a);m=(R[:,0]*s>0)&(R[:,2]<p.h('lowerleg01'+x)[2]-.05);i=np.nonzero(m)[0];d=q[i]-a;t=d@u;v=d-t[:,None]*u
        ref=(t>.10)&(t<.16);c=(v[ref].min(0)+v[ref].max(0))/2;v=v-c;r=np.linalg.norm(v,axis=1);n=v/np.maximum(1e-9,r)[:,None];w=np.exp((n@n[ref].T-1)/.03);want=(w@r[ref])/w.sum(1)
        g=smooth01(.12,.05,t);r=r+(np.maximum(r,want*.99)-r)*g;end=e[i];t=np.where(end&(t<.08),np.median(t[end&(t<.08)]) if (end&(t<.08)).any() else t,t);q[i]=a+c+t[:,None]*u+n*r[:,None]
    setco(ob,relax(ob,q,2,e))
def mend(q,R,E,*more):
    """Put right the vertices of `R` that were read from another fold of the cloth.

    Neighbours lie about as far apart in `R` as in `q`; one that jumped away takes the mean
    of the neighbours that did not. `more` holds arrays that follow the same repair."""
    R=R.copy();more=[m.copy() for m in more];E=np.concatenate([E,E[:,::-1]]);n=len(q);d=np.linalg.norm(q[E[:,0]]-q[E[:,1]],axis=1)+1e-6;nb=[[] for _ in range(n)]
    for (a,b),l in zip(E,d):nb[a].append((b,l))
    for _ in range(4):
        gap=np.linalg.norm(R[E[:,0]]-R[E[:,1]],axis=1);odd=(gap>2.2*d)&(gap-d>.015);share=np.bincount(E[:,0],odd,n)/np.maximum(1,np.bincount(E[:,0],minlength=n));bad=share>.6
        if not bad.any():break
        for i in np.nonzero(bad)[0]:
            g=[(b,1/l) for b,l in nb[i] if not bad[b]]
            if not g:continue
            j=[b for b,_ in g];w=np.array([k for _,k in g]);w/=w.sum()
            for A in(R,*more):A[i]=w@A[j]
    return (R,*more) if more else R
def edges(ob):
    e=np.zeros(len(ob.data.edges)*2,'i');ob.data.edges.foreach_get('vertices',e);return e.reshape(-1,2)
def resting(ob,o,R=None):
    """Rest position (or any R per vertex) of the vertices of `o`, a lighter copy of `ob`.

    Read inside the nearest face that looks the same way, since a fold has another layer
    right behind it; and hems read from hems."""
    from mathutils.bvhtree import BVHTree
    from scipy.spatial import cKDTree
    S=co(ob);R=attr(ob,'rest').astype(float) if R is None else R;T=np.array([(f.vertices[0],f.vertices[a],f.vertices[a+1]) for f in ob.data.polygons for a in range(1,len(f.vertices)-1)]);t=BVHTree.FromPolygons(S.tolist(),T.tolist());q=co(o);N=normals(o);out=np.zeros_like(q)
    for i,x in enumerate(q):
        near=t.find_nearest_range(Vector(x),.010) or [t.find_nearest(Vector(x))];c,_,k,_=min(near,key=lambda h:h[3]+.004*(1-float(np.array(h[1])@N[i])));a,b,e=S[T[k]];u=np.linalg.lstsq(np.stack([b-a,e-a],1),np.array(c)-a,rcond=None)[0];L=np.clip([1-u.sum(),*u],0,1);out[i]=L/L.sum()@R[T[k]]
    h,l=np.nonzero(boundary(ob))[0],np.nonzero(boundary(o))[0]
    if len(h) and len(l):d,j=cKDTree(S[h]).query(q[l]);k=d<.02;out[l[k]]=R[h[j[k]]]
    return mend(q,out,edges(o)) if out.shape[1]==3 else out
