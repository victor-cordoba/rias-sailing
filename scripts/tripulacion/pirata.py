"""Wardrobe of Pirata Fracasado: our own design in the spirit of a film pirate."""
from dress import *
# Share of metal of each part; it travels in the alpha of the vertex colours.
METAL={'lens':1.,'emblem':.9,'gilt':.9,'bead':.0,'frame':.0}
HEAD=('hat','scarf','knot','frame','lens','lock','bead','emblem')
BRIM=tilt(23,7,-8)
def merge(name,obs):
    active(obs[0])
    for o in obs:o.select_set(True)
    if len(obs)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;o.name=name;return o
def tube(name,P,r,n=8):
    """Round cord through P (m,3) with radius r (m,)."""
    P=np.asarray(P,float);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);u=np.cross(T[0],[.3,.2,.93]);R=[]
    for i in range(len(P)):
        u=u-T[i]*(u@T[i]);u/=np.linalg.norm(u);w=np.cross(T[i],u)
        R.append([P[i]+r[i]*(math.cos(a)*u+math.sin(a)*w) for a in np.arange(n)*2*math.pi/n])
    return grid(name,np.array(R))
def ball(name,c,r,sq=(1,1,1),n=10):
    t=np.linspace(-1.5,1.5,7);return grid(name,np.array([[c+r*np.array([math.cos(e)*math.cos(a)*sq[0],math.cos(e)*math.sin(a)*sq[1],math.sin(e)*sq[2]]) for a in np.arange(n)*2*math.pi/n] for e in t]))
def tricorn(H):
    n=96;az=np.arange(n)*2*np.pi/n;band=H.shell('t',rows_between(BRIM,[(0,.010),(0.02,.010)]),n=n,smooth=6);b=co(band).reshape(2,n,3)[0];bpy.data.objects.remove(band)
    out=np.stack([np.sin(az),-np.cos(az),0*az],1);u=(1-np.cos(3*az))/2 # 0 at the three points
    side=u**.8;w=.084+.028*(1-u)**2-.010*np.exp(-(az-np.pi)**2/.5);k=11
    def brim(lift):
        rows=[]
        for i in range(k):
            t=i/(k-1);ang=np.radians(-6+26*(1-side)*t+side*(18+84*min(1,t*1.9)));rows.append((ang,t))
        q=b.copy();R=[q+np.array([0,0,lift])]
        for i in range(1,k):
            a=(rows[i][0]+rows[i-1][0])/2;s=w/(k-1);q=q+(out*np.cos(a)[:,None]+np.array([0,0,1.])*np.sin(a)[:,None])*s[:,None]
            nrm=-out*np.sin(a)[:,None]+np.array([0,0,1.])*np.cos(a)[:,None];R.append(q+nrm*lift)
        return R
    low,high=brim(0),brim(.0042)
    wav=lambda R,g:[r+np.array([0,0,1.])*(g*(i/(k-1))**2*(.0035*np.sin(az*7+1)+.0028*np.sin(az*11+.4)))[:,None] for i,r in enumerate(R)]
    low,high=wav(low,1),wav(high,1);edge=[(low[-1]+high[-1])/2+out*.0016+np.array([0,0,.001])]
    base=[np.r_[b][...]*1.0-out*.006]
    # crown: a soft dome that leans back
    ctr=b.mean(0);C=[]
    for t in np.linspace(.06,1,14):
        e=t*np.pi/2;rad=(b-ctr)*(max(.004,math.cos(e)**.55))[...,None] if False else (b-ctr)*max(.0004,math.cos(e)**.55)
        q=ctr+rad-out*.002*min(1,math.cos(e)**.55/.2)+np.array([0,.016*t,0])+np.array([0,0,1])*(.100*math.sin(e)-.008*math.exp(-((t-.8)/.12)**2))
        q[:,2]+=.003*np.sin(az*2+.7)*t*(1-t)*4;C.append(q)
    return grid('hat',np.roll(np.array(base+low+edge+high[::-1]+C),n//2,1)) # the seam of the felt, at the back
def bandana(H):
    e=BRIM;low=lambda a:e(a)-math.radians(13+3*max(0,math.cos(a)))
    P=[(-.0,.0004),(.0,.0030),(.10,.0050),(.30,.0060),(.50,.0052),(.75,.0062),(1.0,.0060),(1.25,.0060)]
    rows=[((lambda a,t=t:lerp(low(a),e(a),t)),(lambda a,o=o,t=t:o+.0012*math.sin(a*9+t*5)*min(1,t*4))) for t,o in P]
    s=H.shell('scarf',rows,n=84);o=[]
    a0=2.62;E=e(a0)-.10;d=np.array([math.sin(a0)*math.cos(E),-math.cos(a0)*math.cos(E),math.sin(E)]);k=H.c+d*(H.surf(a0,E)+.013)
    o.append(ball('knot',k,.013,(1.15,1,.85),12))
    for j,(dx,L) in enumerate(((.012,.135),(-.016,.110))): # two loose ends
        m=11;V=np.zeros((m,5,3))
        for i in range(m):
            t=i/(m-1);c=k+np.array([dx*(1+1.4*t),.012+.030*math.sin(t*2.4),-L*t]);w=.004+.017*t**.7*(1-.55*max(0,t-.8)/.2)
            for q in range(5):
                x=q/2-2/2;V[i,q]=c+np.array([w*x*.93,w*x*.30+.004*math.sin(3*x+5*t+j),-.006*x*t*(1 if j else -1)])
        o.append(grid('knot',V,closed=False))
    return s,merge('knot',o)
def shades(p,H):
    """Glacier glasses: large round mirrored lenses in a thick glossy frame,
    closed in the middle by a plate from brow to nose, with side shields. They
    sit on the generated face: its own eyes, brow, cheeks and nose."""
    K=np.load(__import__('mh').TMP+'/cabeza-pirata.npz');M=K['marks'];b=BVHTree.FromPolygons(K['q'].tolist(),K['T'].tolist());e=[(M[i]+M[j])/2 for i,j in((33,133),(263,362))]
    wa,wb,pw=.0262,.0240,2.35;rim=.0042;r=wa;F=[];L=[];cx=float(np.clip(abs(e[1][0]-e[0][0])/2+.002,.0345,.0375));cz=(e[0][2]+e[1][2])/2-.003
    oval=lambda a:(abs(math.cos(a)/wa)**pw+abs(math.sin(a)/wb)**pw)**(-1/pw) # a little wider than tall, flatter than a circle
    wrap=math.radians(9);y=9
    for s in(1,-1):
        for a in np.arange(24)*math.pi/12: # touch the brow, the cheek or the nose, whichever is further out
            h=b.ray_cast(Vector((s*(cx+math.cos(a)*oval(a)*.98),-.6,cz+math.sin(a)*oval(a)*.98)),Vector((0,1,0)),1)
            if h[0]:y=min(y,h[0][1])
    y-=.0015
    # The plate that closes the middle: straight along the brow from the top of
    # one lens to the top of the other, down to an arch over the nose.
    top=cz+wb+rim-.0006;gap=cx-wa-rim
    def under(u):
        d=(cx-abs(u))/(wa+rim);arc=(wb+rim)*(1-min(1,abs(d))**pw)**(1/pw)-.0022 if abs(d)<1 else -1
        return cz+max(arc,.0030+.0085*math.sqrt(max(0,1-(u/(gap+.0035))**2)))
    us=np.linspace(-cx*.86,cx*.86,41);lean=lambda u:math.tan(wrap)*(math.sqrt(u*u+.006**2)-cx)
    for u in us: # nothing of the brow may come through it
        for z in(under(u)+.002,top-.002):
            h=b.ray_cast(Vector((u,-.6,z)),Vector((0,1,0)),1)
            if h[0]:y=min(y,h[0][1]-.0036-lean(u))
    fy=lambda u:y+lean(u)
    for s in(1,-1):
        yaw=s*wrap;X=np.array([math.cos(yaw),math.sin(yaw)*1,0])*1.;Y=np.array([math.sin(yaw),-math.cos(yaw),0]);Z=np.array([0,-.06,1.]);Z/=np.linalg.norm(Z);C=np.array([s*cx,y,cz])
        A=np.arange(48)*2*math.pi/48
        at=lambda k,d,dep:np.array([C+X*math.cos(a)*(oval(a)*k+d)+Z*math.sin(a)*(oval(a)*k+d)+Y*dep for a in A])
        ring=[(-.0008,-.001),(-.0008,.0036),(.0008,.0054),(rim-.0012,.0056),(rim,.0036),(rim,-.0024),(rim-.0012,-.0040),(-.0008,-.001)]
        F.append(grid('frame',np.array([at(1,*k) for k in ring])))
        L.append(grid('lens',np.array([at(k,0,.0024+.0034*(1-k*k)) for k in(1.0,.86,.7,.52,.34,.17,.01)][::-1])))
        # temple to the ear, broad at the hinge
        side=C+X*s*(wa+.002)+np.array([0,.002,.007]);pts=[side,side+np.array([s*.004,.014,.001])]
        for x in(1.12,1.32,1.52,1.72):
            el=(cz+.004-H.c[2])/.085;R=H.surf(s*x,el)+.0035;pts.append(H.c+np.array([math.sin(s*x)*math.cos(el),-math.cos(s*x)*math.cos(el),math.sin(el)])*R)
        F.append(tube('frame',np.array(pts),np.r_[.0052,.0044,.0032,.0024,.0020,.0018],8))
        sh=[] # side shield, back from the outer half of the rim
        for t in np.linspace(0,1,5):
            sh.append([C+X*s*math.cos(a)*(oval(a)+rim-.0008)+Z*math.sin(a)*(oval(a)+rim-.0008)*(1-.35*t)+np.array([s*.004*t,.017*t,0]) for a in np.linspace(-1.05,1.05,11)])
        F.append(grid('frame',np.array(sh),closed=False))
    R=[]
    for u in us:
        z0,z1=under(u),top;f=fy(u)-.0052-.0012*(1-(u/us[-1])**2);k=fy(u)+.0026;c=.0016
        R.append([(u,k,z0+c),(u,k-c,z0),(u,f+c,z0),(u,f,z0+c),(u,f,z1-c),(u,f+c,z1),(u,k-c,z1),(u,k,z1-c)])
    F.append(grid('frame',np.array(R)))
    # a thin raised lip along its upper edge, as on the real pair
    F.append(tube('frame',np.array([(u,fy(u)-.0060,top-.0034) for u in us[6:-6]]),np.full(len(us)-12,.0011),6))
    return merge('frame',F),merge('lens',L),(cx,cz,r)
def braids(p,H):
    """Thin twisted locks with beads, in front of the ears and behind."""
    L=[];B=[]
    for a,le,sw in((1.30,.150,.006),(-1.22,.175,-.004),(1.95,.165,.010),(-2.05,.150,-.010),(-1.62,.125,-.012)):
        e=BRIM(a)-.16;d=np.array([math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)]);q=H.c+d*(H.surf(a,e)+.007);P=[q.copy()];m=22;v=d*.35+np.array([0,0,-1.]);v/=np.linalg.norm(v)
        for i in range(m-1):
            v=v+np.array([0,0,-.30]);v/=np.linalg.norm(v);q=q+v*le/m
            h=H.b.find_nearest(Vector(q));g=(q-np.array(h[0]))@np.array(h[1])
            if g<.010:q=np.array(h[0])+np.array(h[1])*.010
            P.append(q+np.array([math.sin(i*.45+a)*.0016,math.cos(i*.45)*.0016,0]))
        P=np.array(P);r=.0030*(1+.16*np.cos(np.arange(m)*2.1))*np.linspace(1.1,.75,m);L.append(tube('lock',P,r,7))
        for j,t in enumerate((-2,-4,-9) if le>.16 else (-2,-5)):B.append(ball('bead',P[t],.0056-.0006*j,(1,1,.85+.3*(j%2))))
    return merge('lock',L),merge('bead',B)
def shape(p):
    sh,el,wr=p.h('upperarm01.L'),p.h('lowerarm01.L'),p.h('wrist.L');Lu=np.linalg.norm(el-sh)
    def f(v):
        q=np.array([abs(v[0]),v[1],v[2]]);t1=(q-sh)@((el-sh)/Lu);t2=(q-el)@((wr-el)/np.linalg.norm(wr-el));return Lu+t2 if t2>0 else t1
    return f,Lu,sh
def panel(base,name,ok,puff,rim=.012,hem=.004,smooth=22):
    """Another layer grown over a simulated garment, with a rolled edge."""
    b=bmesh.new();b.from_mesh(base.data);L=b.verts.layers.float_vector['rest']
    bmesh.ops.delete(b,geom=[f for f in b.faces if not all(ok(v[L]) for v in f.verts)],context='FACES');bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS')
    b.verts.index_update();me=bpy.data.meshes.new(name);b.to_mesh(me);E=np.array([[v.index for v in e.verts] for e in b.edges if e.is_boundary]);b.free();ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob)
    q=co(ob);bd=boundary(ob);R=attr(ob,'rest').astype(float)
    for A in(q,R):
        for _ in range(smooth):
            t=np.zeros_like(A);k=np.zeros(len(A));np.add.at(t,E[:,0],A[E[:,1]]);np.add.at(t,E[:,1],A[E[:,0]]);np.add.at(k,E.ravel(),1);m=k>0;A[m]=.5*A[m]+.5*t[m]/k[m,None]
    q=relax(ob,q,8,bd,.5);R=relax(ob,R,4,bd,.5);ob.data.attributes['rest'].data.foreach_set('vector',R.astype('f').ravel());setco(ob,q)
    e=np.zeros(len(me.edges)*2,'i');me.edges.foreach_get('vertices',e);e=e.reshape(-1,2);l=np.linalg.norm(q[e[:,0]]-q[e[:,1]],axis=1);D=np.where(bd,0.,9)
    for _ in range(30):np.minimum.at(D,e[:,0],D[e[:,1]]+l);np.minimum.at(D,e[:,1],D[e[:,0]]+l)
    N=relax(ob,normals(ob),10);N/=np.linalg.norm(N,axis=1,keepdims=True);t=np.clip(D/rim,0,1);o=np.array([puff(x) for x in R]) if callable(puff) else np.full(len(q),puff)
    want=o*(hem/np.maximum(o,1e-6)+(1-hem/np.maximum(o,1e-6))*np.sqrt(1-(1-t)**2));tree=bvh(base);q=q+N*want[:,None]
    for _ in range(3):
        for i in range(len(q)):
            h=tree.find_nearest(Vector(q[i]));a,n=np.array(h[0]),np.array(h[1]);g=(q[i]-a)@n
            if g<want[i]*.9:q[i]=q[i]+n*(want[i]*.9-g)
        q=relax(ob,q,1,None,.4)
    for _ in range(10): # the push outwards leaves the hem saw-toothed
        t=np.zeros_like(q);k=np.zeros(len(q));np.add.at(t,E[:,0],q[E[:,1]]);np.add.at(t,E[:,1],q[E[:,0]]);np.add.at(k,E.ravel(),1);m=k>0;q[m]=.5*q[m]+.5*t[m]/k[m,None]
    q=relax(ob,q,3,bd,.5);setco(ob,q);return ob
def bones(p):
    """Rigid move of every bone of the game from the resting body to the seated one."""
    G=p.G[:13380];a,c=p.rest[:13380],p.body[:13380];B=np.zeros((len(BONES),4,4))
    for j in range(len(BONES)):
        w=G[:,j]*(G[:,j]>.5*G[:,j].max());w=w/w.sum();ma,mc=w@a,w@c
        U,_,V=np.linalg.svd(((a-ma)*w[:,None]).T@(c-mc));R=V.T@np.diag([1,1,np.sign(np.linalg.det(V.T@U.T))])@U.T;B[j,:3,:3]=R;B[j,:3,3]=mc-R@ma;B[j,3,3]=1
    return B
def skirt_weights(p,R):
    """Bones of the skirts: at the waist they ride with the coat, below the hip
    each one hangs from its thigh. Never from the shin: the hem ends above the knee."""
    r=p.rest[:13380];G=p.G[:13380];hip=p.h('upperleg01.L')[2];d,i=__import__('scipy.spatial',fromlist=['x']).cKDTree(r).query(R,10);w=1/(d+.004)**2;w/=w.sum(1,keepdims=True)
    leg=(G[i]*w[...,None]).sum(1)
    for j,b in enumerate(BONES):
        if b.startswith(('shin','foot','hand','fa','ua','clav','head','neck')):leg[:,j]=0
    top=leg.copy()
    for j,b in enumerate(BONES):
        if b.startswith('th'):top[:,j]*=.35
    leg/=leg.sum(1,keepdims=True);top/=top.sum(1,keepdims=True);u=smooth01(hip+.11,hip-.04,R[:,2])[:,None];return top*(1-u)+leg*u
def fresh(ob):
    """Tree of a mesh as it is now: the one of `bvh` can lag behind `setco`."""
    return BVHTree.FromPolygons(co(ob).tolist(),[list(f.vertices) for f in ob.data.polygons])
def skirts(p,tr,coat):
    """Skirts of the coat: one flared piece a side, from the waist to above the
    knee. Each lies flush on the body of the coat at the waist, fans out in
    pleats behind the side seam and overlaps the other at the vent of the back.
    Returns the mesh and where its buttons go."""
    import pirata_telas as pt
    r=p.rest[:13380];hip=p.h('upperleg01.L')[2];out=[];spots=[]
    me=bpy.data.meshes.new('r');me.from_pydata(r.tolist(),[],p.a['faceVerts'].reshape(-1,4)[:13378].astype(int).tolist());ro=bpy.data.objects.new('r',me);bpy.context.scene.collection.objects.link(ro);bpy.context.view_layer.update();b=bvh(ro)
    m,n=18,60;B=bones(p);T=fresh(tr);C=fresh(coat)
    for s in(1,-1):
        P=np.zeros((m,n,3));A=np.zeros((m,n));U=np.zeros((m,n))
        for i in range(m):
            t=i/(m-1)
            for j in range(n):
                a=lerp(pt.fronts(t),math.pi+(.06 if s>0 else 0),j/(n-1));z=hip+lerp(pt.TOP,float(pt.hemline(a)),t);d=np.array([math.sin(a)*s,-math.cos(a),0])
                zz=max(z,hip-.05);h=b.ray_cast(Vector(d*.5+np.array([0,0,zz])),Vector(-d),.5);R=math.hypot(h[0][0],h[0][1]) if h[0] else .16
                P[i,j]=d*(R+float(pt.flare(a,t))+(.006*float(smooth01(math.pi-.14,math.pi,a)) if s>0 else 0))+np.array([0,0,z]);A[i,j]=a;U[i,j]=t
        for _ in range(3):P[1:-1]=.5*P[1:-1]+.25*(P[2:]+P[:-2]);P[:,1:-1]=.5*P[:,1:-1]+.25*(P[:,2:]+P[:,:-2])
        if s>0:P,A,U=P[:,::-1],A[:,::-1],U[:,::-1]
        o=grid('skirt',P,closed=False);R0=co(o);A,U=A.ravel(),U.ravel();bpy.context.view_layer.update()
        out_=np.sign((normals(o)[:,:2]*R0[:,:2]).sum());W=skirt_weights(p,R0);q=np.einsum('vb,bij,vj->vi',W,B[:,:3,:3],R0)+W@B[:,:3,3];e=boundary(o)
        def clear(tree,gap,where):
            for i in np.nonzero(where)[0]:
                h=tree.find_nearest(Vector(q[i]),.08)
                if h[0] is None:continue
                a_,n_=np.array(h[0]),np.array(h[1]);g=(q[i]-a_)@n_
                if g<gap:q[i]=q[i]+n_*(gap-g)
        k=smooth01(hip+.05,hip+.12,R0[:,2])
        for i in np.nonzero(k>0)[0]: # the waist seam: no step between coat and skirt
            h=C.find_nearest(Vector(q[i]),.08)
            if h[0] is not None:q[i]=lerp(q[i],np.array(h[0])+np.array(h[1])*(.0045+.010*(1-k[i])),k[i])
        g=q.reshape(m,n,3) # the seated coat is creased at the waist: the seam runs fair across the creases
        for _ in range(6):g[:4,1:-1]=.5*g[:4,1:-1]+.25*(g[:4,2:]+g[:4,:-2])
        q=g.reshape(-1,3);clear(C,.0045,R0[:,2]>hip+.095)
        for _ in range(6):
            q=relax(o,q,2,e,.4);clear(T,.010,k<1);clear(C,.0045,R0[:,2]>hip+.095)
        q=relax(o,q,1,e,.3);setco(o,q);N=relax(o,normals(o),4);N*=out_/np.linalg.norm(N,axis=1,keepdims=True)
        q=q+N*(.026*pt.pleat(A,U))[:,None];setco(o,q);clear(T,.006,k<1);setco(o,q);out.append(o)
        for a,t in [(float(pt.fronts(t))+.11,t) for t in(.34,.52,.70)]+[(pt.FAN-.40,.30)]:
            i=np.argmin((A-a)**2+(U-t)**2);spots.append((q[i],N[i]))
    bpy.data.objects.remove(ro);return merge('skirt',out),spots
def tailor(c,p,arm,wide):
    """Broadcloth, not linen: the creases of the shirt underneath are pressed
    out of the body of the coat, and the waist is taken in at the sides and the back."""
    hip=p.h('upperleg01.L')[2];R=attr(c,'rest').astype(float);q=co(c);body=np.array([not arm(v) for v in R]);e=boundary(c)
    k=(body*(.65+.35*smooth01(-.02,.03,R[:,1])))[:,None];q=q+(relax(c,q,24,e)-q)*k;setco(c,q)
    N=relax(c,normals(c),10);N/=np.linalg.norm(N,axis=1,keepdims=True);w=np.array([wide(z) for z in R[:,2]])
    s=.019*np.exp(-((R[:,2]-hip-.14)/.085)**2)*body*np.maximum(smooth01(w+.05,w+.10,abs(R[:,0])),R[:,1]>.01);q=q-N*s[:,None]
    setco(c,relax(c,q,2,e,.3))
def button(q,nn):
    M=aim(np.array([0,0,1.]),nn);return grid('gilt',np.array([[(math.cos(a)*.0085*k,math.sin(a)*.0085*k,d) for a in np.arange(12)*math.pi/6] for k,d in((1,-.001),(1,.0022),(.8,.0036),(.45,.0044),(.01,.0047))])@M.T+np.array(q))
def scallop(H,hat):
    """Scallop shell of the Rias pinned to the raised brim."""
    a0=.62;d=np.array([math.sin(a0),-math.cos(a0),0]);b=bvh(hat);e=np.radians(33);h=b.ray_cast(Vector(H.c+d*.4+np.array([0,0,.100])),Vector(-d),.5);q=np.array(h[0]);nn=np.array(h[1]);nn=nn if nn@d>0 else -nn
    up=np.array([0,0,1.])-nn*nn[2];up/=np.linalg.norm(up);sd=np.cross(up,nn);R=[]
    for k in np.linspace(.02,1,9):
        row=[]
        for j in range(41):
            t=(j/40-.5)*2;a=t*1.12;rad=.0265*k*(1+.035*math.cos(t*9*math.pi));row.append(q+sd*math.sin(a)*rad+up*(math.cos(a)*rad-.011)+nn*(.002+.0065*math.sin(k*math.pi*.80)+.0013*k*math.cos(t*9*math.pi)))
        R.append(row)
    f=grid('emblem',np.array(R)[:,::-1],closed=False);w=grid('emblem',np.array([[q+sd*x*.0075+up*(z-.0125)+nn*.004 for x in(1,.4,-.4,-1)] for z in(0,.004)]),closed=False);return merge('emblem',[f,w])
def headgear(p,H):
    O={};O['hat']=tricorn(H);O['scarf'],O['knot']=bandana(H);O['frame'],O['lens'],_=shades(p,H);O['lock'],O['bead']=braids(p,H);O['emblem']=scallop(H,O['hat']);return O
def wardrobe(p,H,parts):
    jk,tr,skin=parts['jacket'],parts['trousers'],parts['skin'];hip=p.h('upperleg01.L')[2];neck=p.h('neck01')[2];al,Lu,sh=shape(p);knee=p.h('lowerleg01.L')[2]
    arm=lambda v:abs(v[0])>sh[0]+.012;wide=lambda z:.058+.034*float(smooth01(hip+.34,hip+.06,z))+.012*float(smooth01(neck-.12,neck-.02,z))
    O=headgear(p,H)
    vee=lambda z:.010+.075*float(smooth01(neck-.23,neck-.03,z))
    O['waistcoat']=panel(jk,'waistcoat',lambda v:hip+.075<v[2]<neck-.015 and v[1]<.035 and abs(v[0])<.150 and abs(v[0])>vee(v[2])*(v[1]<0),.0055,hem=.003)
    O['sash']=panel(jk,'sash',lambda v:hip+.050<v[2]<hip+.150 and not(arm(v) and al(v)>.05),.0095,hem=.004)
    O['coat']=panel(jk,'coat',lambda v:v[2]>hip+.085 and v[2]<neck+.040 and not(v[1]<0 and abs(v[0])<wide(v[2])) and not(arm(v) and al(v)>Lu+.120),lambda v:.0125+.003*float(smooth01(hip+.22,hip+.06,v[2])),hem=.009)
    c=O['coat'];tailor(c,p,arm,wide)
    O['lapel']=panel(c,'lapel',lambda v:v[2]>hip+.215 and v[1]<.03 and abs(v[0])<wide(v[2])+.050+.03*float(smooth01(neck-.10,neck-.02,v[2])) and not arm(v),.0045,rim=.006,hem=.003,smooth=14)
    O['cuff']=panel(c,'cuff',lambda v:arm(v) and Lu-.012<al(v),lambda v:.007+.012*float(smooth01(Lu+.11,Lu+.01,al(v))),rim=.006,hem=.005)
    O['skirt'],spots=skirts(p,tr,c)
    O['boots']=panel(tr,'boots',lambda v:v[2]<knee-.030,lambda v:.008+.010*float(smooth01(knee-.10,knee-.04,v[2])),rim=.006,hem=.005)
    # what another layer hides goes: it would only eat texture and poke through
    def drop(o,gone):
        b=bmesh.new();b.from_mesh(o.data);L=b.verts.layers.float_vector['rest']
        bmesh.ops.delete(b,geom=[f for f in b.faces if all(gone(v[L]) for v in f.verts)],context='FACES');bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS');b.to_mesh(o.data);b.free()
    sleeve=lambda v:arm(v) and al(v)>.05
    drop(jk,lambda v:(al(v)<Lu+.075) if sleeve(v) else (v[2]<hip+.080 or (v[2]<neck-.01 and (v[1]>0 or abs(v[0])>wide(v[2])+.030)) or (v[2]<hip+.17 and abs(v[0])>wide(v[2])+.012)))
    drop(O['waistcoat'],lambda v:v[1]>0 or abs(v[0])>wide(v[2])+.030)
    drop(O['sash'],lambda v:v[1]>0 or abs(v[0])>wide(v[2])+.038) # the rest is under the coat
    drop(tr,lambda v:v[2]<knee-.075)
    b=fresh(c);l=fresh(O['lapel']);G=[button(q,n) for q,n in spots]
    for s in(1,-1): # buttons down the front, on the lapel where there is one
        for z in np.linspace(hip+.165,hip+.285,4):
            o_,d_=Vector((s*(wide(z)+.018),-.6,z)),Vector((0,1,0));h=l.ray_cast(o_,d_,1)
            if not h[0]:h=b.ray_cast(o_,d_,1)
            if h[0] and h[0][1]<0:nn=np.array(h[1]);G.append(button(h[0],nn if nn[1]<0 else -nn)) # never through the opening, onto the back
    O['gilt']=merge('gilt',G)
    for o in O.values():parts[o.name if False else [k for k in O if O[k] is o][0]]=o
