import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from cloth import *
from mathutils.bvhtree import BVHTree
rng=np.random.default_rng(7)
HAIR={'capitan':((.72,.70,.66),.12),'nemo':((.16,.10,.065),.0),'gabi':((.040,.024,.017),.0),'patoso':((.055,.032,.021),.0),'infiesta':((.078,.043,.024),.0)}
def grid(name,P,closed=True,uvbox=None,cap=False):
    """rows x cols of points -> mesh with its own cylindrical UV (metres)."""
    m,n=P.shape[:2];f=[];uv=[]
    lens=np.linalg.norm(np.diff(np.concatenate([P,P[:,:1]],1) if closed else P,axis=1),axis=2).sum(1).max()
    v=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=2).mean(1))]
    for i in range(m-1):
        for j in range(n if closed else n-1):
            k=(j+1)%n;f.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j));a,b=j/n*lens,(j+1)/n*lens
            uv+=[(a,v[i]),(b,v[i]),(b,v[i+1]),(a,v[i+1])]
    me=bpy.data.meshes.new(name);me.from_pydata(P.reshape(-1,3).tolist(),[],f);me.uv_layers.new(name='mh').data.foreach_set('uv',np.array(uv,'f').ravel())
    r=me.attributes.new('rest','FLOAT_VECTOR','POINT');r.data.foreach_set('vector',P.astype('f').ravel())
    me.polygons.foreach_set('use_smooth',[True]*len(f));ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob);return ob
class Head:
    def __init__(s,p,skin):
        s.p=p;s.b=BVHTree.FromObject(skin,bpy.context.evaluated_depsgraph_get())
        r=p.body[:13380];top=r[:,2].max();s.brow=p.h('eye.L')[2]+.028;s.c=np.array([0,p.h('head')[1]-.012,top-.092]);s.top=top
        s.az=None
    def surf(s,az,el):
        d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
        # outermost hit, seen from outside
        o=Vector(s.c)+d*.4;h=s.b.ray_cast(o,-d,.4)
        return (h[0]-Vector(s.c)).length if h[0] else .1
    def shell(s,name,rows,n=64,smooth=3):
        """rows: (elevation fn(az), offset fn(az)); az 0 = forehead."""
        az=np.arange(n)*2*np.pi/n;P=np.zeros((len(rows),n,3))
        for i,(e,o) in enumerate(rows):
            E=np.array([e(a) for a in az]);R=np.array([s.surf(a,x) for a,x in zip(az,E)])
            for _ in range(smooth):R=np.maximum(R,(np.roll(R,1)+np.roll(R,-1))/2)*.5+.5*(np.roll(R,1)+np.roll(R,-1)+2*R)/4
            R=R+np.array([o(a) for a in az])
            P[i]=s.c+np.stack([np.sin(az)*np.cos(E),-np.cos(az)*np.cos(E),np.sin(E)],1)*R[:,None]
        return grid(name,P)
def lerp(a,b,t):return a+(b-a)*t
def tilt(front,side,back):
    # elevation of the brim: forehead, above the ears, nape
    def f(a):
        c=math.cos(a);return math.radians(side+(front-side)*max(0,c)**1.6+(back-side)*max(0,-c)**1.4)
    return f
HEADBAND=tilt(27,9,-4)
def rows_between(e0,pts):
    return [((lambda a,t=t:lerp(e0(a),math.pi/2,t)),(o if callable(o) else (lambda a,o=o:o))) for t,o in pts]
COWBOY=tilt(21,8,-9)
BUCKET=tilt(25,8,-12) # worn back on the head: the brow shows under the brim
def cowboy(H):
    """Felt hat: creased crown, wide brim curled at the sides."""
    n=112;az=np.arange(n)*2*np.pi/n;t0=H.shell('t',rows_between(COWBOY,[(0,.0075),(.02,.0075)]),n=n,smooth=6);b=co(t0).reshape(2,n,3)[0];bpy.data.objects.remove(t0)
    out=np.stack([np.sin(az),-np.cos(az),0*az],1);up=np.array([0,0,1.]);side=np.sin(az)**2;k=15;W=.098+.010*side+.006*np.cos(az)**2
    def brim(lift):
        q=b.copy();R=[q+up*lift]
        for i in range(1,k):
            t=(i-.5)/(k-1);g=np.radians(-9*(1-side)-6*(1-side)*t+side**1.25*(6+74*t**1.35));q=q+(out*np.cos(g)[:,None]+up*np.sin(g)[:,None])*(W/(k-1))[:,None]
            R.append(q+(up*np.cos(g)[:,None]-out*np.sin(g)[:,None])*lift)
        return R
    lo,hi=brim(0),brim(.0032);edge=[(lo[-1]+hi[-1])/2+(hi[-1]-hi[-2])*.25]
    c0=b.mean(0);C=[];tall=.118
    for t in np.r_[np.linspace(.03,.86,13),np.linspace(.90,.995,9)]:
        e=t*np.pi/2;s=max(.012,(1-t**5.5))**.5*(1-.17*min(1,t/.86)) # walls lean in, the rim of the top is round
        q=c0+(b-c0)*np.array([s*(1-.24*smooth01(.12,.95,t)),s*(1-.04*t),0])+up*(tall*np.sin(min(1,t*1.12)*np.pi/2)**.92)
        q[:,2]+=(b[:,2]-c0[2])*(1-min(1,t/.7))
        x,y=q[:,0]-c0[0],q[:,1]-c0[1];h=max(0,(t-.45)/.55)
        q[:,2]-=.034*np.exp(-(x/.018)**2)*smooth01(.80,.97,t)*(1-.35*smooth01(.0,.09,y)) # crease along the top
        q[:,2]+=.007*np.clip(-y/.09,-1,1)*h
        pin=.024*np.exp(-((np.abs(x)-.046)/.026)**2)*np.exp(-((y+.060)/.034)**2)*math.sin(np.pi*min(1,max(0,(t-.30)/.70)))**.8 # finger dents
        r=np.hypot(x,y)+1e-6;q[:,0]-=x/r*pin;q[:,1]-=y/r*pin*.8;C.append(q)
    base=[b-out*.006]
    return grid('hat',np.array(base+lo+edge+hi[::-1]+C))
def hats(p,H):
    out=[]
    if p.id=='nemo':
        e=tilt(17,3,-13)
        # knitted beanie with a turned-up cuff and a slack crown
        pts=[(-.03,.001),(-.045,.007),(-.03,.0125),(.05,.0145),(.14,.0145),(.20,.0135),(.215,.009),(.21,.0065),(.27,.008),(.36,.0105),(.46,.013),(.56,.016),(.66,.019),(.76,.021),(.86,.022),(.94,.0225),(1,.0225)]
        o=H.shell('hat',rows_between(e,pts),n=72);out.append(o)
    elif p.id=='gabi':
        from hair import opening,CAP;e=CAP
        pts=[(-.02,.001),(-.02,.006),(.03,.0085),(.12,.0095),(.18,.0105),(.24,.011),(.31,.012),(.38,.013),(.45,.0138),(.52,.0140),(.59,.0140),(.66,.0136),(.8,.0112),(.9,.009),(1,.008)]
        o=H.shell('hat',rows_between(e,pts),n=120);out.append(o)
        V=np.zeros((7,25,3)) # brim over the nape
        for j in range(25):
            a=math.pi+(j/24-.5)*2.15;E=e(a)+.03;R=H.surf(a,E)+.006
            q=H.c+np.array([math.sin(a)*math.cos(E),-math.cos(a)*math.cos(E),math.sin(E)])*R;w=math.cos((j/24-.5)*math.pi)**.6 if 0<j<24 else 0
            for i in range(7):
                t=i/6;V[i,j]=q+np.array([math.sin(a)*.25*0,1,-.42-.25*t])*.066*w*t+np.array([0,0,-.010*(1-w)*t-.018*abs(j/12-1)**2*t])
        for nme,dz in (('brim',0),('brimlow',-.0035)):
            W=V.copy();W[...,2]+=dz;o=grid(nme,W if dz else W[::-1],closed=False);out.append(o)
        b=[];
        for i in range(10):
            t=i/9*math.pi/2;b.append([[math.cos(a)*.007*math.cos(t),math.sin(a)*.007*math.cos(t),.004*math.sin(t)] for a in np.arange(12)*math.pi/6])
        o=grid('button',np.array(b)+np.array([0,H.c[1]+.0,co(out[0])[:,2].max()-.0005]));out.append(o)
    elif p.id=='infiesta':
        out.append(cowboy(H))
    elif p.id=='bubba' and p.P['sombrero']:
        # Soft sun hat of woven paper: a round crown and a brim that slopes down all
        # the way round, lined in dark cloth. A piece of its own over the hair.
        e=BUCKET;n=72;az=np.arange(n)*2*np.pi/n
        pts=[(-.03,.0045),(.0,.0065),(.08,.0075),(.20,.0080),(.34,.0080),(.48,.0075),(.62,.0065),(.76,.0055),(.88,.0050),(1,.0050)]
        o=H.shell('hat',rows_between(e,pts),n=n);out.append(o)
        base=co(H.shell('tmp',rows_between(e,[(-.03,.0050)]),n=n));bpy.data.objects.remove(bpy.data.objects['tmp'])
        V=np.zeros((8,n,3));wave=.004*np.sin(3*az+.6)+.003*np.sin(5*az+2.1)
        for j,a_ in enumerate(az):
            u=np.array([math.sin(a_),-math.cos(a_),0]);w=.056+.005*math.cos(a_)**2;s=math.radians(46-20*max(0,math.cos(a_))) # flatter over the eyes
            for i in range(8):
                t=i/7;V[i,j]=base[j]+(u*math.cos(s)-np.array([0,0,math.sin(s)]))*w*t+np.array([0,0,wave[j]*t*t-.006*t*t])
        for nme,dz in (('brim',0),('brimlow',-.0032)):
            W=V.copy();W[...,2]+=dz;W[0]=V[0];out.append(grid(nme,W if dz else W[::-1]))
    elif p.id=='capitan': # a peaked cap
        e=tilt(14,7,0);n=72;az=np.arange(n)*2*np.pi/n
        base=co(H.shell('tmp',rows_between(e,[(0,.004)]),n=n));bpy.data.objects.remove(bpy.data.objects['tmp'])
        c=base.mean(0);d=base-c;up=np.array([0,-.10,1.]);up/=np.linalg.norm(up)
        def ring(h,add,lift=0,scale=1):
            u=d/np.linalg.norm(d,axis=1,keepdims=True);return c+d*scale+u*add+up*(h+lift*np.cos(az)[:,None])
        band=np.stack([ring(-.006,-.004),ring(-.006,.002),ring(.0,.003),ring(.018,.0035),ring(.034,.0035),ring(.036,.0015)])
        o=grid('band',band);out.append(o)
        k=(H.top+.013-(c[2]+.034))/.040 # clear the crown of the head
        cr=np.stack([ring(.033,.002),ring(.034+.004*k,.014,.002),ring(.034+.012*k,.029,.005),ring(.034+.019*k,.034,.008),ring(.034+.026*k,.032,.010),ring(.034+.032*k,.020,.011),ring(.034+.036*k,.0,.011,.94),ring(.034+.039*k,0,.008,.72),ring(.034+.040*k,0,.006,.45),ring(.034+.040*k,0,.003,.2),ring(.034+.040*k,0,0,.001)])
        fold=np.sin(9*az+1.3)*.6+np.sin(14*az)*.4
        for i,k in ((1,.4),(2,1),(3,1),(4,.8),(5,.5)):cr[i]+=(d/np.linalg.norm(d,axis=1,keepdims=True))*(fold*.0016*k)[:,None]
        o=grid('crown',cr);subdivide(o,1);out.append(o)
        V=np.zeros((7,33,3))
        for j in range(33):
            s=(j/32-.5)*2;a=s*1.12;k=a/(2*np.pi)*n;k0=int(math.floor(k));f=k-k0
            q=lerp(base[k0%n],base[(k0+1)%n],f)+np.array([0,0,.002]);w=max(0,1-abs(s)**2.6)
            for i in range(7):
                t=i/6;V[i,j]=q+np.array([math.sin(a)*.25,-1,-.62-.10*t])*.052*w*t+np.array([0,0,-.012*abs(s)**2*t])
        for nme,dz in (('visor',.0),('visorlow',-.003)):
            W=V.copy();W[...,2]+=dz;o=grid(nme,W[::-1] if not dz else W,closed=False);out.append(o)
        # braided cord and two brass buttons
        P=[]
        for j in range(41):
            s=(j/40-.5)*2;a=s*1.12;k=a/(2*np.pi)*n;k0=int(math.floor(k));f=k-k0
            u=d/np.linalg.norm(d,axis=1,keepdims=True);q=lerp(base[k0%n],base[(k0+1)%n],f)+lerp(u[k0%n],u[(k0+1)%n],f)*.0055+up*.006
            P.append([q+np.array([math.cos(b)*math.sin(a)*.003,-math.cos(b)*math.cos(a)*.003,math.sin(b)*.0035]) for b in np.arange(8)*math.pi/4])
        out.append(grid('cord',np.array(P)[::-1]))
    return out
def emblem(p,H,ob,z,size):
    q=co(ob);f=q[(abs(q[:,0])<.02)&(q[:,1]<H.c[1])];y=f[abs(f[:,2]-z)<.012][:,1].min()-.0012
    r=[[(math.cos(a)*size*k,y-.0012*(k<.8),z+math.sin(a)*size*k*.95) for a in np.arange(20)*math.pi/10] for k in (1,.9,.5,.01)]
    return grid('emblem',np.array(r))
def vest(p,jk):
    """Closed foam panels grown from the simulated shirt."""
    hip=p.h('upperleg01.L')[2];neck=p.h('neck01')[2];R=attr(jk,'rest')
    b=bmesh.new();b.from_mesh(jk.data);L=b.verts.layers.float_vector['rest'];sh=p.h('upperarm01.L')
    def ok(v):
        x,y,z=v[L];x=abs(x)
        if z<hip+.075 or x>sh[0]-.028-.03*max(0,(z-1.2)/.2)*0:return False
        if y<.0 and x<.042+.06*float(smooth01(neck-.13,neck-.02,z)):return y<0 and z<neck-.10 and x>.0045
        if y>=0 and z>neck-.03 and x<.06:return False
        side=smooth01(hip+.20,hip+.30,z) # arm holes
        return x<lerp(.2,sh[0]-.035,float(side))
    bad=[f for f in b.faces if not all(ok(v) for v in f.verts)];bmesh.ops.delete(b,geom=bad,context='FACES')
    bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS')
    me=bpy.data.meshes.new('vest');b.to_mesh(me);b.free();ob=bpy.data.objects.new('vest',me);bpy.context.scene.collection.objects.link(ob)
    bd=boundary(ob);q=co(ob);bb=bmesh.new();bb.from_mesh(me);E=np.array([[v.index for v in e.verts] for e in bb.edges if e.is_boundary]);bb.free()
    for _ in range(26):
        t=np.zeros_like(q);k=np.zeros(len(q));np.add.at(t,E[:,0],q[E[:,1]]);np.add.at(t,E[:,1],q[E[:,0]]);np.add.at(k,E.ravel(),1);m=k>0;q[m]=.5*q[m]+.5*t[m]/k[m,None]
    q=relax(ob,q,14,bd,.5);setco(ob,q)
    # distance from the hem in metres, by repeated relaxation
    e=np.zeros(len(me.edges)*2,'i');me.edges.foreach_get('vertices',e);e=e.reshape(-1,2);l=np.linalg.norm(q[e[:,0]]-q[e[:,1]],axis=1);D=np.where(bd,0.,9)
    for _ in range(40):
        np.minimum.at(D,e[:,0],D[e[:,1]]+l);np.minimum.at(D,e[:,1],D[e[:,0]]+l)
    R=attr(ob,'rest');N=normals(ob);N=relax(ob,N,20);N/=np.linalg.norm(N,axis=1,keepdims=True)
    t=np.clip(D/.028,0,1);puff=.007+.026*np.sqrt(1-(1-t)**2)
    for z in (hip+.17,hip+.29,hip+.40):puff-=.009*np.exp(-((R[:,2]-z)/.0075)**2)*(D>.012)
    puff*=1-.45*smooth01(neck-.10,neck-.03,R[:,2])
    q=q+N*puff[:,None];setco(ob,q);q=relax(ob,q,2,None,.4)
    # the smoothed rim must not sink into the shirt: that drew a saw edge
    tree=bvh(jk)
    for _ in range(3):
        for i in range(len(q)):
            h=tree.find_nearest(Vector(q[i]));a,n=np.array(h[0]),np.array(h[1]);g=(q[i]-a)@n
            if g<.010:q[i]=q[i]+n*(.010-g)
        q[bd]=relax(ob,q,1,None,.5)[bd]
    setco(ob,q);return ob
def bvh(ob):
    return BVHTree.FromObject(ob,bpy.context.evaluated_depsgraph_get())
def strands(name,roots,nrm,flow,length,width,colour,seg=3,curl=.25,lift=.35,jitter=.25):
    """Tapered ribbons lying along the flow; returns vertices, faces, normals, colours, root index."""
    m=len(roots);ts=np.linspace(0,1,seg+1);V=[];F=[];Nn=[];C=[];Ri=[]
    fl=flow+rng.normal(0,jitter,(m,3));fl-=nrm*(fl*nrm).sum(1,keepdims=True);fl/=np.linalg.norm(fl,axis=1,keepdims=True)
    sd=np.cross(nrm,fl);L=length*rng.uniform(.65,1.2,m);bend=rng.normal(0,curl,m);o=0
    lf=lift*rng.uniform(.5,1.5,m)
    base=np.array(colour);tone=rng.normal(0,.22,(m,1));C0=np.clip(base*(1+tone)+rng.normal(0,.006,(m,3)),.004,1)
    P=[]
    for t in ts:
        P.append(roots-nrm*.0008+L[:,None]*(fl*t+nrm*(lf[:,None]*t*(1-.62*t))+sd*(bend[:,None]*t*t)))
    P=np.stack(P,1)
    w=width*np.array([.8,1.,.75,.0]) if seg==3 else width*np.array([.9,.8,0])
    for i in range(m):
        for k in range(seg):
            V+=[P[i,k]-sd[i]*w[k],P[i,k]+sd[i]*w[k]];s=.62+.38*ts[k]
            for z in (-1,1):
                q=nrm[i]*.85+sd[i]*z*.45+fl[i]*.12;Nn.append(q/np.linalg.norm(q));C.append(C0[i]*s);Ri.append(i)
        V.append(P[i,seg]);Nn.append(nrm[i]);C.append(C0[i]*1.05);Ri.append(i)
        for k in range(seg-1):a=o+2*k;F+=[(a,a+1,a+3),(a,a+3,a+2)]
        F.append((o+2*seg-2,o+2*seg-1,o+2*seg));o+=2*seg+1
    return dict(v=np.array(V),f=np.array(F),n=np.array(Nn),c=np.array(C),r=np.array(Ri))
def scatter(p,skin,dens,n):
    """Random points on the skin following dens(rest point, normal)."""
    me=skin.data;me.calc_loop_triangles();q=co(skin);T=np.array([t.vertices[:] for t in me.loop_triangles]);a,b,c=q[T[:,0]],q[T[:,1]],q[T[:,2]]
    cr=np.cross(b-a,c-a);ar=np.linalg.norm(cr,axis=1)/2;m=(a+b+c)/3;w=ar*np.array([dens(x,k) for x,k in zip(m,cr/np.maximum(1e-12,2*ar[:,None]))])
    keep=w>0;T=T[keep];cum=np.cumsum(w[keep]);N=normals(skin)
    i=np.searchsorted(cum,rng.uniform(0,cum[-1],n*2));u,v=rng.uniform(0,1,(2,n*2));f=u+v>1;u[f],v[f]=1-u[f],1-v[f];W=np.stack([1-u-v,u,v],1)
    P=(q[T[i]]*W[...,None]).sum(1);M=(N[T[i]]*W[...,None]).sum(1);M/=np.linalg.norm(M,axis=1,keepdims=True)
    ok=np.array([dens(x,k) for x,k in zip(P,M)]);ok=rng.uniform(0,max(1e-6,ok.max()),n*2)<ok
    return P[ok][:n],M[ok][:n]
def hairs(p,skin,H,brim):
    r=p.body;J=p.h;lip=J('oris05');mouth=.5*(J('oris01')+J('oris05'));nose=J('levator06.L');chin=p.t('jaw');ear=J('head');eye=J('eye.L')
    cx=abs(p.t('oris07.L')[0])*1.25+.006;base=J('levator06.L')[2]
    corner=np.array([cx,p.t('oris07.L')[1],p.t('oris07.L')[2]]);id=p.id;col=HAIR[id][0];out=[]
    def moustache(x,n):
        ax=abs(x[0]);top=base-.006-.35*ax;low=lip[2]+.0015-.28*max(0,ax-.012)
        return 1. if x[1]<corner[1]+.012 and low<x[2]<top and ax<cx+.009 and n[1]<-.1 else 0
    def lips(x):return ((x[0])/(cx+.001))**2+((x[2]-mouth[2]+.001)/.0115)**2<1
    def beard(x,n):
        ax=abs(x[0])
        if x[1]>ear[1]+.004+0*ax or n[2]>.75:return 0
        if ax<.055 and lips(x):return 0
        # cheek line from the sideburn to the moustache
        t=np.clip((x[1]-corner[1])/(ear[1]-corner[1]),0,1);line=lerp(corner[2]+.006,eye[2]-.004,t**1.35)
        if x[2]>line:return 0
        neck=lerp(chin[2]-.016,chin[2]+.012,t)
        if x[2]<neck:return 0
        soft=min(1,(line-x[2])/.012)*min(1,(x[2]-neck)/.010)
        if ax<.012 and x[2]>mouth[2]-.022 and x[2]<mouth[2]:soft*=.5
        if id=='patoso': # moustache and goatee; only stubble on the cheeks
            return soft*(1. if ax<.024 and x[2]<mouth[2]+.004 else .22)
        return .12+.88*soft
    zb=lambda x:brim(math.atan2(x[0],-(x[1]-H.c[1])))
    def scalp(x,n):
        d=x-H.c;az=math.atan2(d[0],-d[1]);el=math.atan2(d[2],math.hypot(d[0],d[1]));b=brim(az)
        if el>b+.16 or abs(az)<1.18:return 0
        # leave ears clear, taper to the neck line
        e=J('head');
        if abs(x[0])>.066 and x[1]<ear[1]+.020 and x[2]<eye[2]+.020:
            return 1. if x[1]<ear[1]-.020 and x[2]>eye[2]-.026 else 0
        low=lerp(eye[2]-.028,chin[2]+.040,np.clip((x[1]-ear[1])/.075,0,1))
        return 0 if x[2]<low else min(1,(x[2]-low)/.012)
    def brow(x,n):
        ax=abs(x[0]);t=(ax-.010)/.040
        if not 0<t<1 or x[1]>eye[1]+.02:return 0
        z=eye[2]+.0165+.0065*math.sin(min(1,t*1.25)*math.pi*.62)-.0035*t;h=.0062*(1-.58*t)
        return max(0,1-abs(x[2]-z)/h)
    V=lambda *a:np.array(a,float)
    s=lambda P:np.sign(P[:,:1]+1e-9)
    look=dict(beard=None,moustache=lambda x,n:0,scalp=lambda x,n:max(crop(p,H,x),0))
    if id=='infiesta':return mane(p,skin,H,col,scatter,brow,s,out),look
    if id=='patoso':mane(p,skin,H,col,scatter,brow,s,out)
    big=id=='nemo'
    P,N=scatter(p,skin,moustache,2300 if big else 1000)
    fl=np.concatenate([s(P)*(.95+0*P[:,:1]),0*P[:,:1],-.62-.0*P[:,:1]],1);k=np.clip(abs(P[:,:1])/cx,0,1);fl=fl*np.array([[1,0,1]])*(np.concatenate([.35+.62*k,k,1.25+.05*k],1) if big else np.concatenate([.12+.22*k,k,1.9+0*k],1))
    out.append(('face',strands('m',P,N,fl,(.016+.008*k[:,0]) if big else .0068,.0004,col,lift=.55 if big else .4,curl=.18,jitter=.16),1))
    if id!='nemo':
        P,N=scatter(p,skin,beard,{'gabi':5600,'capitan':3900}.get(id,3000))
        fl=np.concatenate([s(P)*.10,-.35+0*P[:,:1],-1+0*P[:,:1]],1)
        k=smooth01(.02,-.03,P[:,2]-mouth[2])
        out.append(('face',strands('b',P,N,fl,(.012+.013*k) if id=='capitan' else .0062+(.0065 if id=='gabi' else .004)*k,.00045 if id=='capitan' else .0004,col,seg=3 if id=='capitan' else 2,lift=.62,curl=.3,jitter=.3),1))
    if id=='patoso':return out,dict(look,beard=beard,moustache=moustache)
    P,N=scatter(p,skin,scalp,2000)
    fl=np.stack([0*P[:,0],.42+0*P[:,0],-1+0*P[:,0]],1)
    out.append(('scalp',strands('h',P,N,fl,.017,.0006,col,seg=2,lift=.2,curl=.12,jitter=.12),1))
    P,N=scatter(p,skin,brow,1300)
    fl=np.concatenate([s(P),.1+0*P[:,:1],.32-14*np.clip(abs(P[:,:1])-.022,0,1)],1)
    out.append(('brow',strands('e',P,N,fl,.0085,.00026,np.array(col)*.9,seg=2,lift=.22,curl=.1,jitter=.12),1))
    return out,dict(beard=beard if id!='nemo' else None,moustache=moustache,scalp=scalp)
def crop(p,H,x):
    """Hairline: high on the forehead, in front of the ears and down to the nape."""
    ear=p.h('head');eye=p.h('eye.L');chin=p.t('jaw');d=x-H.c;az=abs(math.atan2(d[0],-d[1]));el=math.degrees(math.atan2(d[2],math.hypot(d[0],d[1])))
    if p.id=='patoso' and az<.95: # brushed back, thinner at the temples
        return float(smooth01(31,36,el-6*math.exp(-((az-.62)/.22)**2)))
    if az<.95:return float(smooth01(39,43,el-3*math.cos(az*3)))
    if x[1]<ear[1]+.020:
        if abs(x[0])>.066 and x[2]<eye[2]+.018:return 1. if x[1]<ear[1]-.018 and x[2]>eye[2]-.018 else 0
        return float(smooth01(.93,1.12,az)) if el>4 else (1. if x[1]<ear[1]-.018 and x[2]>eye[2]-.018 else 0)
    low=lerp(eye[2]-.020,chin[2]+.022,np.clip((x[1]-ear[1])/.075,0,1));return float(smooth01(low,low+.012,x[2]))
def mane(p,skin,H,col,scatter,brow,s,out):
    """Loose waves: strands gathered into locks that lift, turn over and fall."""
    P,N=scatter(p,skin,lambda x,n:crop(p,H,x),3200 if p.id=='patoso' else 2900);m=len(P);L=150;short=p.id=='patoso';ctr=P[rng.choice(m,L,replace=False)]
    k=((P[:,None]-ctr[None])**2).sum(2).argmin(1);d=P-H.c;az=np.arctan2(d[:,0],-d[:,1]);el=np.arctan2(d[:,2],np.hypot(d[:,0],d[:,1]))
    out_=np.stack([np.sin(az),-np.cos(az),0*az],1);top=smooth01(.25,.95,el);front=np.clip(np.cos(az),0,1)
    ln=rng.uniform(.8,1.2,L);ph=rng.uniform(0,6.28,L);wl=rng.uniform(.075,.115,L);am=rng.uniform(.006,.011,L)*(.35 if short else 1);tw=rng.normal(0,.55,(L,3));tone=rng.normal(0,.26,L)
    length=((.036+.040*top) if short else (.060+.070*top))*ln[k]*rng.uniform(.82,1.1,m);seg=7;q=P-N*.001
    # start off the scalp, swept back from the forehead
    v=N*((.45 if not short else .75)+.25*top-.12*front*top)[:,None]+out_*(.12-.42*front*top)[:,None]+np.array([0,.95,0])*((front if not short else .45+.75*front)*top)[:,None]+np.array([0,0,-.55])*(1-top)[:,None]+tw[k]*(.25+.55*top)[:,None]*(.35 if short else 1)+rng.normal(0,.07,(m,3))
    v/=np.linalg.norm(v,axis=1,keepdims=True);path=[q.copy()];step=length/seg
    side=np.cross(v,out_+1e-4);side/=np.linalg.norm(side,axis=1,keepdims=True);binorm=np.cross(v,side)
    tree=H.b
    for i in range(seg):
        t=(i+1)/seg;fall=np.array([0,0,-1.])*(.30+.50*t)+out_*(.22-.20*t)[...,None] if np.ndim(t) else np.array([0,0,-1.])*(.30+.50*t)+out_*(.20-.18*t)
        v=v+fall;v/=np.linalg.norm(v,axis=1,keepdims=True);q=q+v*step[:,None]
        # locks close towards the tip
        c=np.zeros((L,3));n=np.zeros(L);np.add.at(c,k,q);np.add.at(n,k,1);c/=np.maximum(1,n)[:,None];q=q+(c[k]-q)*.30*t
        for j in range(m):
            h=tree.find_nearest(Vector(q[j]));u=np.array(q[j])-np.array(h[0]);g=u@np.array(h[1])
            if g<.0045+.004*t:q[j]=np.array(h[0])+np.array(h[1])*(.0045+.004*t)
        a=ph[k]+(i+1)*step/wl[k]*6.28;path.append(q+(side*np.sin(a)[:,None]+binorm*np.cos(a*1.0)[:,None]*.7)*(am[k]*min(1,t*1.8))[:,None])
    Q=np.stack(path,1);V=[];F=[];Nn=[];C=[];R=[];o=0;w=np.array([.9,1.2,1.3,1.25,1.1,.9,.55,0])*.0021
    T=np.gradient(Q,axis=1);T/=np.maximum(1e-9,np.linalg.norm(T,axis=2,keepdims=True));O=Q-H.c;O/=np.linalg.norm(O,axis=2,keepdims=True);S=np.cross(O,T);S/=np.maximum(1e-9,np.linalg.norm(S,axis=2,keepdims=True))
    deep=np.linalg.norm(Q-P[:,None],axis=2);C0=np.array(col)*(1+tone[k]+rng.normal(0,.13,m))[:,None]
    for i in range(m):
        for j in range(seg):
            V+=[Q[i,j]-S[i,j]*w[j],Q[i,j]+S[i,j]*w[j]];c=C0[i]*(.30+1.0*min(1,deep[i,j]/(.022 if short else .05)))*np.array([1+.25*j/seg,1+.12*j/seg,1])
            for z in(-1,1):
                r=O[i,j]*.8+S[i,j]*z*.5+T[i,j]*.1;Nn.append(r/np.linalg.norm(r));C.append(c);R.append(i)
        V.append(Q[i,seg]);Nn.append(O[i,seg]);C.append(C0[i]*1.35);R.append(i)
        for j in range(seg-1):a=o+2*j;F+=[(a,a+1,a+3),(a,a+3,a+2)]
        F.append((o+2*seg-2,o+2*seg-1,o+2*seg));o+=2*seg+1
    out.append(('mane',dict(v=np.array(V),f=np.array(F),n=np.array(Nn),c=np.clip(np.array(C),.004,1),r=np.array(R)),1))
    P,N=scatter(p,skin,brow,1300);fl=np.concatenate([s(P),.1+0*P[:,:1],.32-14*np.clip(abs(P[:,:1])-.022,0,1)],1)
    out.append(('brow',strands('e',P,N,fl,.0085,.00026,np.array(col)*.9,seg=2,lift=.22,curl=.1,jitter=.12),1));return out
def neckerchief(p,jk,skin):
    """Knitted scarf wound twice about the neck."""
    N=p.h('neck01');b=bvh(skin);j=bvh(jk);n=96;P=[];c=np.array([0,N[1]+.004,0])
    rows=22
    for i in range(rows):
        t=i/(rows-1);a=t*2*math.pi-math.pi/2;row=[]
        for k in range(n):
            az=k/n*2*math.pi;d=Vector((math.sin(az),-math.cos(az),0));z=N[2]+.026-.030*math.cos(az)+.0;o=Vector((0,c[1],z))
            h=b.ray_cast(o+d*.3,-d,.3);r=(h[0]-o).length if h[0] else .07
            # two coils with creases running around them
            fold=.0032*math.sin(5*a+1.7*math.sin(az+.6)+2*az)+.0018*math.sin(11*a-3*az)
            rr=min(r,.098)+.013+.019*math.cos(a)*(1)+fold;zz=z+(.031+.004*math.sin(2*az))*math.sin(a)+fold*.5
            row.append((math.sin(az)*rr,c[1]-math.cos(az)*rr,zz))
        P.append(row)
    P=np.array(P)
    for _ in range(3):P=.5*P+.25*(np.roll(P,1,1)+np.roll(P,-1,1))
    a=grid('scarf',P)
    # short tail tucked down the chest
    T=[];
    for i in range(15):
        t=i/14;z=N[2]-.012-.15*t;x0=-.026-.022*t;row=[]
        for k in range(12):
            u=k/11-.5;x=x0+u*(.062+.016*t);h=j.ray_cast(Vector((x,-.6,z)),Vector((0,1,0)),1);y=(h[0].y if h[0] else -.12)-.006-.004*math.cos(u*3.1)-.0025*math.sin(u*17+t*3)-.012*(1-t)**2
            row.append((x,y,z+.004*math.sin(u*9)))
        T.append(row)
    T=np.array(T)
    for _ in range(4):T[1:-1]=.5*T[1:-1]+.25*(T[2:]+T[:-2])
    return [a,grid('tail',T[::-1],closed=False)]
def studs(p,jk,spots,r,name,depth=.5):
    b=bvh(jk);out=[]
    for i,(x,z) in enumerate(spots):
        h=b.ray_cast(Vector((x,-.6,z)),Vector((0,1,0)),1)
        if not h[0]:continue
        q=np.array(h[0]);nn=np.array(h[1]);R=aim(np.array([0,0,1.]),nn)
        rings=[[(math.cos(a)*r*k,math.sin(a)*r*k,dz) for a in np.arange(14)*math.pi/7] for k,dz in ((1,-.001),(1,.0022*depth*2),(.82,.0045*depth*2),(.5,.0055*depth*2),(.01,.006*depth*2))]
        out.append(grid(name+str(i),np.array(rings)@R.T+q))
    return out
