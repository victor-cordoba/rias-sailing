"""Cleans a generated head and fits it to the rigged body.

python cabeza.py <id> <model.glb> <landmarks.npy> [triangles]

The model and the photographs behind it stay outside the repository. The
landmarks are the 468 points of a face seen from the front in the picture
that `python cabeza.py --frente <model.glb> <picture.png> [x|z]` renders; the
last word says which way the model looks in its file."""
import sys,time;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from rig import *
import bmesh
from scipy.spatial import cKDTree
from mathutils.bvhtree import BVHTree
from cuello import slant,visor,layers,sheet,fill
SPAN=1.05;SIZE=2048;FACE,HAIR=1.6,1.;t0=time.time()
def log(*a):print(*a,round(time.time()-t0,1),flush=True)
def load(path,mira='x'):
    reset();bpy.ops.import_scene.gltf(filepath=path);o=[o for o in bpy.data.objects if o.type=='MESH'][0]
    # one generator looks towards +x and another towards +z of its file, which
    # is -y here; the crew is built looking towards -y, a metre or so across
    M=(Matrix.Rotation(-math.pi/2,4,'Z') if mira=='x' else Matrix.Identity(4))@o.matrix_world;o.parent=None;o.data.transform(M);o.matrix_world=Matrix.Identity(4);o.name='alta'
    q=points(o);o.data.transform(Matrix.Scale(1/np.ptp(q,0).max(),4)@Matrix.Translation((-(q.max(0)+q.min(0))/2).tolist())) if mira!='x' else None
    # the file splits the surface at every seam of the texture: weld it
    b=bmesh.new();b.from_mesh(o.data);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5);b.to_mesh(o.data);b.free();return o
def points(o):
    a=np.zeros(len(o.data.vertices)*3,'f');o.data.vertices.foreach_get('co',a);return a.reshape(-1,3).astype(float)
def front(o,path,n=1000):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=8;s.render.resolution_x=s.render.resolution_y=n;s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1)
    c=bpy.data.objects.new('c',bpy.data.cameras.new('c'));c.data.type='ORTHO';c.data.ortho_scale=SPAN;c.location=(0,-3,0);c.rotation_euler=(math.pi/2,0,0);s.collection.objects.link(c);s.camera=c;s.render.filepath=path;bpy.ops.render.render(write_still=True)
if sys.argv[1]=='--frente':front(load(sys.argv[2],*sys.argv[4:5]),sys.argv[3]);sys.exit()
id=sys.argv[1];marks=np.load(sys.argv[3])[:468];tris=int(sys.argv[4]) if len(sys.argv)>4 else 32000
p=Person(id);o=load(sys.argv[2],p.P['cabeza'].get('mira','x'));P=points(o);me=o.data;log('cargada',len(P))
# colour of every vertex
feeds=lambda k:next(n.image for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and any(x.to_socket.name==k or x.to_node.type=='SEPARATE_COLOR' and k=='Roughness' for s_ in n.outputs for x in s_.links));im=feeds('Base Color');orm=feeds('Roughness');W,H=im.size;px=np.zeros(W*H*4,'f');im.pixels.foreach_get(px);px=px.reshape(H,W,4)
uv=np.zeros(len(me.loops)*2,'f');me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);li=np.zeros(len(me.loops),'i');me.loops.foreach_get('vertex_index',li);u=np.zeros((len(P),2));u[li]=uv
C=px[np.clip((u[:,1]*H).astype(int),0,H-1),np.clip((u[:,0]*W).astype(int),0,W-1),:3]
# landmarks on the surface
tree=BVHTree.FromPolygons(P.tolist(),li.reshape(-1,3).tolist());n=float(sys.argv[5]) if len(sys.argv)>5 else 1000
X=(marks[:,0]/n-.5)*SPAN;Z=(.5-marks[:,1]/n)*SPAN;hit=[tree.ray_cast(Vector((x,-2,z)),Vector((0,1,0)))[0] for x,z in zip(X,Z)]
ok=np.array([h is not None for h in hit]);A=np.array([h if h is not None else (0,0,0) for h in hit]);B=p.mark(np.arange(468));low=Z<Z[10]-.10;ok&=low
def fit_(A,B):
    a,b=A.mean(0),B.mean(0);U,S_,V=np.linalg.svd((B-b).T@(A-a));D=np.diag([1,1,np.sign(np.linalg.det(U@V))]);R=U@D@V;s=(S_*np.diag(D)).sum()/((A-a)**2).sum();return s,R,b-s*R@a
for _ in range(6):
    s,R,t=fit_(A[ok],B[ok]);e=np.linalg.norm(A@R.T*s+t-B,axis=1);ok&=e<max(.006,2.2*np.median(e[ok]))
F=A[ok]@R.T*s+t;g=lambda i:np.polyfit(F[:,i],B[ok][:,i],1)[0];log('escala',s,'giro',np.degrees(np.arcsin(np.clip(R[2,1],-1,1))).round(1),'mm',1000*e[ok].mean(),ok.sum(),'ancho',g(0),'alto',g(2))
M=np.eye(4);M[:3,:3]=s*R;M[:3,3]=t;me.transform(Matrix(M.tolist()));Q=P@(s*R).T+t
# the single photograph came out a little narrow: give back part of the width
W_=np.array([1+.4*(g(0)-1),1,1+.4*(g(2)-1)]);c0=B[1]*[0,1,1];M=np.diag([*W_,1.]);M[:3,3]=c0-c0*W_;me.transform(Matrix(M.tolist()));Q=(Q-c0)*W_+c0;A=(A@(s*R).T+t-c0)*W_+c0
# what the crop left behind: collar, shirt and chain
chin=A[152];warm=C[:,0]-C[:,2];up=Q[:,2]-chin[2];lum=C.mean(1)
own=p.P['cabeza'];peak=visor(Q,C,p.body[:13380],A,own)
if 'tope' in own and not own.get('placas'):
    # the photograph guessed a thicker neck: under the hair it closes in on the body's own
    skin_=BVHTree.FromPolygons(p.body[:13380].tolist(),p.a['faceVerts'].reshape(-1,4)[:13378].astype(int).tolist());w_=np.clip((own['tope']+.040-up)/.036,0,1);w_=w_*w_*(3-2*w_)*np.clip((Q[:,1]-chin[1]-.075)/.04,0,1)*(up>-.03)*~peak
    for i in np.nonzero(w_>0)[0]:
        l_,n_,_,d_=skin_.find_nearest(Vector(Q[i]))
        if l_ is not None and d_<.05:Q[i]+=w_[i]*(np.array(l_)+.0012*np.array(n_)-Q[i])
    me.vertices.foreach_set('co',Q.astype('f').ravel());up=Q[:,2]-chin[2]
bad=(slant(Q,chin,own)<0)&~peak
if own.get('placas'):bad|=((up<.046)&(warm<.12))|((up<.088)&(C[:,2]>C[:,0]*.90)&(Q[:,1]>A[234][1]))|((up<.054)&(Q[:,1]>chin[1]+.095))
# nobody sees the inside of the hair: keep what shows from some direction
def seen_from(Q,n=90,cell=.0013,slack=.0018):
    k=np.arange(n)+.5;h=1-2*k/n;a=k*math.pi*(3-math.sqrt(5));r_=np.sqrt(1-h*h);D=np.stack([r_*np.cos(a),r_*np.sin(a),h],1);v=np.zeros(len(Q),bool)
    for d in D[h>-.75]:
        x=np.cross(d,[0,0,1.] if abs(d[2])<.9 else [1.,0,0]);x/=np.linalg.norm(x);y=np.cross(d,x);i=((Q@x)/cell).astype(int);j=((Q@y)/cell).astype(int);i-=i.min();j-=j.min();z=-(Q@d);K=i*(j.max()+1)+j
        m=np.full(K.max()+1,9.);np.minimum.at(m,K,z);v|=z<m[K]+slack
    return v
show=seen_from(Q);log('a la vista',show.mean());E_=np.zeros(len(me.edges)*2,'i');me.edges.foreach_get('vertices',E_);E_=E_.reshape(-1,2)
for _ in range(3):
    k=show[E_].any(1);show[E_[k].ravel()]=True
bad|=~(show|peak)
b=bmesh.new();b.from_mesh(me);b.verts.ensure_lookup_table();bmesh.ops.delete(b,geom=[b.verts[i] for i in np.nonzero(bad)[0]],context='VERTS')
# crumbs: keep pieces of some size
seen=set();drop=[]
for v in b.verts:
    if v in seen:continue
    q=[v];seen.add(v);k=0
    while k<len(q):
        for e in q[k].link_edges:
            w=e.other_vert(q[k])
            if w not in seen:seen.add(w);q.append(w)
        k+=1
    if len(q)<(4000 if own.get('placas') else 800):drop+=q
b.verts.index_update();drop_idx=[v.index for v in drop];bmesh.ops.delete(b,geom=drop,context='VERTS');b.to_mesh(me);b.free();log('limpia',len(me.vertices))
me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.materials.clear()
if 'bajo' in own:
    # Under the scarf and the hat the hair lies flat on the skull, and above the
    # edge of the scarf nobody sees it: it swells out again below.
    from dress import Head,tilt
    sk=p.skin();bpy.context.view_layer.update();H_=Head(p,sk);f_,s_,b_,dn,df=own['bajo'];e0=tilt(f_,s_,b_);q=points(o);d=q-H_.c;r_=np.linalg.norm(d,axis=1);az=np.arctan2(d[:,0],-d[:,1]);el=np.arcsin(d[:,2]/r_)
    edge=np.array([e0(a) for a in az])-np.radians(dn+df*np.maximum(0,np.cos(az)));t=np.clip((el-edge)/np.radians(12)+1,0,1);t=t*t*(3-2*t)
    for i in np.nonzero(t>0)[0]:q[i]-=d[i]/r_[i]*t[i]*max(0,r_[i]-H_.surf(az[i],el[i])+.0015)
    me.vertices.foreach_set('co',q.astype('f').ravel());bpy.data.objects.remove(sk)
    b=bmesh.new();b.from_mesh(me);b.verts.ensure_lookup_table();bmesh.ops.delete(b,geom=[b.verts[i] for i in np.nonzero(el>edge+np.radians(4))[0]],context='VERTS');b.to_mesh(me);b.free();gone=el>edge+np.radians(4);log('bajo el sombrero',int((t>0).sum()),'fuera',int(gone.sum()))
else:gone=np.zeros(len(me.vertices),bool)
low=o.copy();low.data=me.copy();low.name='cabeza';bpy.context.scene.collection.objects.link(low)
# hair and face are thinned apart, or the smooth face would lose everything
bpy.ops.object.select_all(action='DESELECT');low.select_set(True);bpy.context.view_layer.objects.active=low
def thin(target,mask):
    q=points(low);k=mask(q);vg=low.vertex_groups.new(name='z');vg.add(np.nonzero(k)[0].tolist(),1.,'REPLACE');T=np.zeros(len(low.data.loops),'i');low.data.loops.foreach_get('vertex_index',T);part_=k[T.reshape(-1,3)].all(1).sum();n=len(low.data.polygons)
    m=low.modifiers.new('d','DECIMATE');m.ratio=max(.001,(n-part_+target)/n);m.vertex_group='z';m.vertex_group_factor=1000.;m.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d');low.vertex_groups.clear()
    log('piezas',n,part_,'->',len(low.data.polygons))
if peak.any():
    q=points(low);k=layers(q,peak[cKDTree(Q).query(q)[1]],chin)|(slant(q,chin,own)<0);b=bmesh.new();b.from_mesh(low.data);b.verts.ensure_lookup_table();bmesh.ops.delete(b,geom=[b.verts[i] for i in np.nonzero(k)[0]],context='VERTS');b.to_mesh(low.data);b.free();log('hojas de visera fuera',k.sum())
face_=lambda q:(np.linalg.norm((q-(A[1]+[0,.050,.012]))/[.080,.078,.082],axis=1)<1)&(q[:,2]<A[10][2]-.004)
thin(int(tris*.66),lambda q:~face_(q));thin(int(tris*.34),face_)
if peak.any(): # sewn on after thinning, so that its edge stays whole
    T=np.zeros(len(me.loops),'i');me.loops.foreach_get('vertex_index',T);vs,fs,plain=sheet(BVHTree.FromPolygons(points(o).tolist(),T.reshape(-1,3).tolist()),chin);n0=len(low.data.vertices);b=bmesh.new();w=[b.verts.new(x) for x in vs];[b.faces.new([w[i] for i in f]) for f in fs];bmesh.ops.triangulate(b,faces=b.faces[:]);bmesh.ops.recalc_face_normals(b,faces=b.faces[:])
    if sum(f.normal.dot(f.calc_center_median()-Vector(chin+[0,.105,.08]))*f.calc_area() for f in b.faces if all(v.index<45*13 for v in f.verts))<0:bmesh.ops.reverse_faces(b,faces=b.faces[:])
    x=bpy.data.meshes.new('visera');b.to_mesh(x);b.free();x.polygons.foreach_set('use_smooth',[True]*len(x.polygons));x=bpy.data.objects.new('visera',x);bpy.context.scene.collection.objects.link(x);bpy.ops.object.select_all(action='DESELECT');x.select_set(True);low.select_set(True);bpy.context.view_layer.objects.active=low;bpy.ops.object.join();log('visera',len(vs))
log('ligera',len(low.data.vertices),len(low.data.polygons))
# a layout of its own: the face in one piece and larger than the hair
l=low.data;q=points(low);T=np.zeros(len(l.loops),'i');l.loops.foreach_get('vertex_index',T);T=T.reshape(-1,3);n_=np.cross(q[T[:,1]]-q[T[:,0]],q[T[:,2]]-q[T[:,0]]);n_/=np.maximum(1e-12,np.linalg.norm(n_,axis=1,keepdims=True));fc=q[T].mean(1)
from scipy.spatial import cKDTree
tone=np.zeros(len(T));hq=points(o);keepC=C[~bad]
if len(drop_idx):keepC=np.delete(keepC,drop_idx,0)
keepC=keepC[~gone]
tone=keepC[cKDTree(hq).query(fc,8)[1]].mean(1);skin=(tone[:,0]-tone[:,2]>.13)&(fc[:,1]<A[234][1]+.03)&(fc[:,2]<A[10][2]+.03)|(np.linalg.norm((fc-A[168])/[.055,.05,.04],axis=1)<1)&(fc[:,2]<A[10][2])
while l.uv_layers:l.uv_layers.remove(l.uv_layers[0])
l.uv_layers.new(name='atlas');bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_mode(type='FACE');bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT')
l.polygons.foreach_set('select',~skin);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.uv.smart_project(angle_limit=math.radians(72),island_margin=0,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
uv=np.zeros(len(l.loops)*2,'f');l.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,3,2);area=lambda t:abs((t[:,1,0]-t[:,0,0])*(t[:,2,1]-t[:,0,1])-(t[:,1,1]-t[:,0,1])*(t[:,2,0]-t[:,0,0]))/2;A3=np.linalg.norm(np.cross(q[T[:,1]]-q[T[:,0]],q[T[:,2]]-q[T[:,0]]),axis=1)/2
uv[~skin]*=math.sqrt(A3[~skin].sum()/area(uv[~skin]).sum())*HAIR
# the face unrolls about a vertical axis
ax_=A[1]+[0,.085,0];a_=np.arctan2(q[:,0]-ax_[0],-(q[:,1]-ax_[1]));f_=np.stack([a_*.085,q[:,2]],1)[T];uv[skin]=f_[skin]*FACE+[3,0]
l.uv_layers[0].data.foreach_set('uv',uv.astype('f').ravel());bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True,rotate_method='CARDINAL',scale=True,margin_method='FRACTION',margin=.002,shape_method='CONCAVE');bpy.ops.object.mode_set(mode='OBJECT');l.uv_layers[0].data.foreach_get('uv',uv_:=np.zeros(len(l.loops)*2,'f'));log('piel',skin.mean(),'texeles/m',SIZE*math.sqrt(area(uv_.reshape(-1,3,2)[skin]).sum()/A3[skin].sum()),SIZE*math.sqrt(area(uv_.reshape(-1,3,2)[~skin]).sum()/A3[~skin].sum()))
# relief of the dense model over the light one
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=1
high=bpy.data.materials.new('x');high.use_nodes=True;nt=high.node_tree;tx=nt.nodes.new('ShaderNodeTexImage');em=nt.nodes.new('ShaderNodeEmission');nt.links.new(tx.outputs[0],em.inputs[0]);nt.links.new(em.outputs[0],nt.nodes['Material Output'].inputs[0]);me.materials.append(high)
mt=bpy.data.materials.new('b');mt.use_nodes=True;x=mt.node_tree.nodes.new('ShaderNodeTexImage');mt.node_tree.nodes.active=x;l.materials.append(mt)
o.select_set(True);low.select_set(True);bpy.context.view_layer.objects.active=low;out={}
for name,kind,src in(('relief','NORMAL',im),('colour','EMIT',im),('rough','EMIT',orm)):
    i=bpy.data.images.new(name,SIZE,SIZE,float_buffer=True);i.colorspace_settings.name='Non-Color';x.image=i;tx.image=src;src.colorspace_settings.name='Non-Color'
    s.cycles.samples=1 if name=='relief' else 4
    bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=.003,max_ray_distance=.008,use_clear=True,margin=8,normal_space='TANGENT');out[name]=i;log(name)
def pix(i):
    a=np.zeros(i.size[0]*i.size[1]*4,'f');i.pixels.foreach_get(a);return a.reshape(i.size[1],i.size[0],4)[::-1,:,:3]
l=low.data;T=np.zeros(len(l.loops),'i');l.loops.foreach_get('vertex_index',T);uv=np.zeros(len(l.loops)*2,'f');l.uv_layers[0].data.foreach_get('uv',uv);N=np.zeros(len(l.vertices)*3,'f');l.vertices.foreach_get('normal',N)
if peak.any(): # the edge and the underside face torn sheets: plain cloth instead
    t=T.reshape(-1,3);mask=fill(uv.reshape(-1,3,2)[(t.min(1)>=n0)&plain[np.maximum(0,t-n0)].any(1)],SIZE)[::1]
else:mask=None
def patch(a,v):
    if mask is not None:a[mask]=v
    return a
np.savez(f'{TMP}/cabeza-{id}.npz',q=points(low),N=N.reshape(-1,3),T=T.reshape(-1,3),uv=uv.reshape(-1,3,2),colour=(patch(pix(out['colour']),[.36,.40,.42])*255).astype('u1'),rough=(patch(pix(out['rough']),.8)[...,1]*255).astype('u1'),relief=(patch(pix(out['relief']),[.5,.5,1.])*255).astype('u1'),marks=A,hq=points(o)[::6],**({'visera':n0} if peak.any() else {}))
bpy.data.objects.remove(o);bpy.ops.wm.save_as_mainfile(filepath=f'{TMP}/cabeza-{id}.blend');log('lista')
