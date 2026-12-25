"""Thin metal glasses, a piece apart from the head: leave `gafas` out of the
person in people.py and nothing else changes. Own design, no brand."""
from dress import *
def tube(path,r,n=6,closed=False):
    """Vertices and quads of a round wire along a path."""
    P=np.asarray(path,float);m=len(P);T=np.roll(P,-1,0)-np.roll(P,1,0) if closed else np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)
    # one frame carried along the path: a fixed "up" pinches the wire wherever the path runs vertical
    A=np.zeros_like(T);a0=np.cross(T[0],[0,0,1.]);a0=a0 if np.linalg.norm(a0)>1e-3 else np.cross(T[0],[1.,0,0]);A[0]=a0/np.linalg.norm(a0)
    for i in range(1,m):x=A[i-1]-T[i]*(A[i-1]@T[i]);A[i]=x/np.linalg.norm(x)
    B=np.cross(T,A)
    a=np.arange(n)*2*math.pi/n;V=(P[:,None]+r*(A[:,None]*np.cos(a)[None,:,None]+B[:,None]*np.sin(a)[None,:,None])).reshape(-1,3)
    F=[(i*n+j,i*n+(j+1)%n,((i+1)%m)*n+(j+1)%n,((i+1)%m)*n+j) for i in range(m if closed else m-1) for j in range(n)]
    if not closed:F+=[tuple(range(n))[::-1],tuple((m-1)*n+j for j in range(n))]
    return V,F
def glasses(p,H):
    """Round rims a little wider than tall, a bridge over the nose, pads and
    temples that run to the top of the ears. They rest on the measured face."""
    m=lambda i:p.mark(np.array(i));e=[(m(33)+m(133))/2,(m(263)+m(362))/2];e.sort(key=lambda q:q[0]);cx=float(np.clip((e[1][0]-e[0][0])/2,.029,.034));cz=float((e[0][2]+e[1][2])/2)-.0025
    wa,wb,pw=.0225,.0208,2.25;wire=.00085;oval=lambda a:(abs(math.cos(a)/wa)**pw+abs(math.sin(a)/wb)**pw)**(-1/pw)
    a=np.arange(48)*2*math.pi/48;R=np.array([oval(x) for x in a]);tilt_=math.radians(5) # the lower rim leans towards the cheek
    # as near as the brow, the lashes and the nose allow
    y=9
    for s in(-1,1):
        for x,r in zip(a,R):
            if math.sin(x)<.2 and s*math.cos(x)<.3:continue # brow and temple set the plane; cheek and nose only bend the rim
            h=H.b.ray_cast(Vector((s*cx+math.cos(x)*r,-.6,cz+math.sin(x)*r)),Vector((0,1,0)),1)
            if h[0]:y=min(y,h[0][1]+math.sin(x)*r*math.sin(tilt_))
    y=min(y-.0012,e[0][1]-.0115);V=[];F=[] # clear of the brow and of the lashes
    def add(v,f):
        o=len(V);V.extend(v.tolist());F.extend([tuple(i+o for i in q) for q in f])
    def ring(s):
        q=np.stack([s*cx+np.cos(a)*R,y-np.sin(a)*R*math.sin(tilt_),cz+np.sin(a)*R],1)
        for i in range(len(q)): # where the cheek or the nose is in the way, the wire passes just in front
            h=H.b.ray_cast(Vector((q[i,0],-.6,q[i,2])),Vector((0,1,0)),1)
            if h[0]:q[i,1]=min(q[i,1],h[0][1]-.0012)
        for _ in range(3):q[:,1]=np.minimum(q[:,1],(np.roll(q[:,1],1)+np.roll(q[:,1],-1)+2*q[:,1])/4+.0003)
        return q
    for s in(-1,1):add(*tube(ring(s),wire,6,True))
    # bridge: an arch between the upper inner quarters of the rims
    i0=int(np.argmin(abs(a-math.radians(38))));pL=ring(-1)[i0];pR=ring(1)[(24-i0)%48];t=np.linspace(0,1,13)[:,None];arch=pL*(1-t)+pR*t+np.array([0,-.0012,.0022])*np.sin(math.pi*t);add(*tube(arch,wire,6))
    ear=[];top=p.h('head')
    for s in(-1,1):
        rg=ring(s);hinge=rg[int(np.argmin(abs(a-(math.radians(18) if s>0 else math.radians(162)))))]+np.array([s*.0015,0,0])
        # pad on its little arm, against the side of the nose
        q=rg[int(np.argmin(abs(a-(math.radians(215) if s>0 else math.radians(325)))))];h=H.b.ray_cast(Vector(q+np.array([-s*.0035,-.004,.001])),Vector((0,1,0)),.03);pad=(np.array(h[0])-np.array([0,.0012,0])) if h[0] else q+np.array([-s*.0035,.006,.001]);add(*tube(np.array([q,(q+pad)/2+np.array([0,.002,0]),pad]),wire*.7,5));add(*tube(np.array([pad+[0,0,.0028],pad,pad-[0,0,.0028]]),.0016,6))
        # temple: straight back along the head, then down behind the ear
        E=np.array([s*.074,top[1]+.018,cz+.004]);h=H.b.find_nearest(Vector(E));E=np.array(h[0])+np.array(h[1])*.0025;t=np.linspace(0,1,12)[:,None];run=hinge*(1-t)+E*t
        for j in range(len(run)): # outside the temple of the head
            h=H.b.find_nearest(Vector(run[j]));d=(run[j]-np.array(h[0]))@np.array(h[1])
            if d<.0025:run[j]+=np.array(h[1])*(.0025-d)
        tip=np.array([E+np.array([0,.010,-.006]),E+np.array([0,.018,-.020])]);add(*tube(np.vstack([run,tip]),wire,6))
    me=bpy.data.meshes.new('frame');me.from_pydata(V,[],F);me.polygons.foreach_set('use_smooth',[True]*len(F));uv=me.uv_layers.new(name='mh');uv.data.foreach_set('uv',np.array([(V[l.vertex_index][0],V[l.vertex_index][2]) for l in me.loops],'f').ravel());o=bpy.data.objects.new('frame',me);bpy.context.scene.collection.objects.link(o);return o # a flat layout at true scale: the wire has one colour
