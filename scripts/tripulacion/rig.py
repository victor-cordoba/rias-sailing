from common import *
from people import people
S=.1
BONES=['pelvis','spine','chest','neck','head']+[b+s for s in ('.L','.R') for b in ('clav','ua1','ua2','fa1','fa2','hand','th1','th2','shin','foot')]
HANDISH=('wrist','metacarpal','finger')
def group(n):
    b,_,s=n.partition('.');s='.'+s if s else ''
    if b.startswith(HANDISH):return 'hand'+s
    if b.startswith(('foot','toe')):return 'foot'+s
    t={'root':'pelvis','spine05':'pelvis','pelvis':'pelvis','spine04':'spine','spine03':'spine','spine02':'chest','spine01':'chest','breast':'chest',
       'neck01':'neck','neck02':'neck','neck03':'neck'}
    if b in t:return t[b]
    t={'clavicle':'clav','shoulder01':'clav','upperarm01':'ua1','upperarm02':'ua2','lowerarm01':'fa1','lowerarm02':'fa2','upperleg01':'th1','upperleg02':'th2','lowerleg01':'shin','lowerleg02':'shin'}
    if b in t:return t[b]+s
    return 'head'
def aim(a,b):
    a=a/np.linalg.norm(a);b=np.array(b,float);b/=np.linalg.norm(b);c=np.cross(a,b);d=a@b
    K=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);return np.eye(3)+K+K@K/(1+d)
def rot(ax,deg):
    return np.array(Matrix.Rotation(math.radians(deg),3,Vector(ax)))
class Person:
    def __init__(s,id):
        P=s.P=people[id];s.id=id;v=mh.body(P['mix'])
        if 'cara' in P:v=s.warp(v,P['cara'])
        s.m,a=mh.pack('base.pack')
        if 'cuerpo' in P: # flesh and bone from the collar down; the head and its measured face stay as they are
            o=a['wOff'].astype(int);up=[i for i,b in enumerate(s.m['bones']) if group(b['name']) in('head','neck')];row=np.repeat(np.arange(len(v)),np.diff(o));w=np.bincount(row,a['wVal'],len(v));u=np.bincount(row,a['wVal']*np.isin(a['wBone'],up),len(v))/np.maximum(1e-9,w)
            v=v+(mh.body({**P['mix'],**{k:P['mix'].get(k,0)+x for k,x in P['cuerpo'].items()}})-mh.body(P['mix']))*((1-u)**2)[:,None]
        if 'talla' in P: # a stature and the head that goes with it, set on the raw mesh so that eyes and shoes follow
            o=a['wOff'].astype(int);hd=[i for i,b in enumerate(s.m['bones']) if group(b['name'])=='head'];row=np.repeat(np.arange(len(v)),np.diff(o));G=np.bincount(row,a['wVal']*np.isin(a['wBone'],hd),len(v))/np.maximum(1e-9,np.bincount(row,a['wVal'],len(v)))
            c=v[s.m['joints'][next(q for q in s.m['bones'] if q['name']=='head')['head']]].mean(0);v=v+(v-c)*(G*(P['talla'].get('escala',1)-1))[:,None]
            g=v[:13380,1].min();v=v.copy();v[:,1]-=g;v*=P['talla']['alto']/(v[:13380,1].max()*S)
        s.raw=v;s.a=a
        s.g=v[:13380,1].min();s.rest=s.conv(v)
        s.names=[b['name'] for b in s.m['bones']];n=len(v)
        s.W=np.zeros((n,len(s.names)))
        o=a['wOff'].astype(int);row=np.repeat(np.arange(n),np.diff(o));np.add.at(s.W,(row,a['wBone'].astype(int)),a['wVal']);s.W/=np.maximum(1e-9,s.W.sum(1,keepdims=True))
        if 'cabeza' in P: # a sailor's back, not a mannequin's: less seat and less hollow above it
            x,y,z=s.rest.T;hz=s.rest[s.m['joints'][s.bone_('upperleg01.L')['head']]].mean(0)[2];back=np.clip(y/.05,0,1)*(abs(x)<.26)*(np.arange(len(x))<13380)
            y+=back*(.012*np.exp(-((z-hz-.155)/.060)**2)-.009*np.exp(-((z-hz-.01)/.075)**2));side=np.clip((abs(x)-.06)/.06,0,1)*(abs(x)<.2);x+=np.sign(x)*side*.012*np.exp(-((z-hz-.17)/.075)**2)
            # seven heads and a half from chin to crown, and shoulders to match: the average mesh has eight
            sh=np.clip((abs(x)-.07)/.10,0,1);sh=sh*sh*(3-2*sh)*np.clip((z-hz-.18)/.12,0,1);x-=np.sign(x)*(.026 if 'cuerpo' in P else .016)*sh
            G=np.zeros(len(v))
            for i,b in enumerate(s.names):
                if group(b)=='head':G+=s.W[:,i]
            c=s.rest[s.m['joints'][s.bone_('head')['head']]].mean(0);s.rest+=(s.rest-c)*(G*(P['cabeza'].get('escala',1.08)-1))[:,None]
            s.rest*=P['cabeza']['alto']/s.rest[:13380,2].max() # barefoot height, in metres
        elif 'alto' in P:s.k=P['alto']/s.rest[:13380,2].max();s.rest*=s.k # eyes and shoes follow in proxy()
        s.joint={k:s.rest[i].mean(0) for k,i in s.m['joints'].items()}
        s.G=np.zeros((n,len(BONES)))
        for i,b in enumerate(s.names):s.G[:,BONES.index(group(b))]+=s.W[:,i]
        s.pose()
    def warp(s,v,c):
        # finish the fitted face: each landmark drags its surroundings
        V=np.array(c['marcas']);W=np.array(c['pesos'])[...,None];m=(v[V]*W).sum(1);d=np.array(c['resto'])*.01;d=np.stack([d[:,0],d[:,2],-d[:,1]],1)
        out=v.copy()
        for i in range(0,len(v),2000):
            D=((v[i:i+2000,None]-m[None])**2).sum(2);k=np.exp(-D/(2*.085**2));out[i:i+2000]+=.85*(k@d)/(k.sum(1,keepdims=True)+.6)
        return out
    def mark(s,i,posed=True):
        c=s.P['cara'];return ((s.body if posed else s.rest)[np.array(c['marcas'])[i]]*np.array(c['pesos'])[i][...,None]).sum(-2)
    def conv(s,p):return np.stack([p[:,0]*S,-p[:,2]*S,(p[:,1]-s.g)*S],1)
    def h(s,b):return s.joint[b+'____head'] if b+'____head' in s.joint else s.rest[s.m['joints'][s.bone(b)['head']]].mean(0)
    def t(s,b):return s.rest[s.m['joints'][s.bone(b)['tail']]].mean(0)
    def bone_(s,b):return next(q for q in s.m['bones'] if q['name']==b)
    def bone(s,b):return s.m['bones'][s.names.index(b)]
    def pose(s):
        want={};curl={}
        for k,sd in ((1,'.L'),(-1,'.R')):
            want['upperarm01'+sd]=('upperarm01'+sd,'lowerarm01'+sd,(.36*k,-.42,-.83))
            want['lowerarm01'+sd]=('lowerarm01'+sd,'wrist'+sd,(-.12*k,-.96,.06))
            want['upperleg01'+sd]=('upperleg01'+sd,'lowerleg01'+sd,(.27*k,-.86,-.36))
            want['lowerleg01'+sd]=('lowerleg01'+sd,'foot'+sd,(.02*k,.10,-1))
            i,p,m=(s.h(f'finger{q}-1{sd}') for q in (2,5,3));w=s.h('wrist'+sd)
            lat=i-p;lat/=np.linalg.norm(lat);f=m-w;f/=np.linalg.norm(f);n=np.cross(f,lat)
            th=s.h('finger1-3'+sd)-w
            if th@n<0:n=-n   # palm side
            if 'cara' in s.P:
                # the closed hand wraps a real cylinder: palm, fingers and thumb
                from scipy.optimize import minimize
                rad=.0145;lat=lat-f*(lat@f);lat/=np.linalg.norm(lat);n=np.cross(f,lat);n*=np.sign(th@n)
                M=[s.h(f'finger{q}-1{sd}') for q in range(2,6)];c=np.mean(M,axis=0)+n*(rad+.0115)+f*.006;s.axis=getattr(s,'axis',{});s.axis[sd]=(c,lat)
                for q,m0 in zip(range(2,6),M):
                    J=[s.h(f'finger{q}-{j}{sd}') for j in (1,2,3)]+[s.t(f'finger{q}-3{sd}')];Ls=[np.linalg.norm(b-a) for a,b in zip(J,J[1:])];o=np.array([(m0-c)@f,(m0-c)@n]);thick=(.0100,.0085,.0075) if q<5 else (.0088,.0074,.0066)
                    t0=np.array([.85,1.25,.75] if q<5 else [.05,1.35,1.0])
                    def cost(t):
                        x=o.copy();e=0
                        for a,l,k in zip(np.cumsum(t),Ls,thick):
                            d=np.array([math.cos(a),math.sin(a)]);
                            for u in(.3,.6,.95):e+=(np.linalg.norm(x+d*l*u)-rad-k)**2*1e4*(4 if np.linalg.norm(x+d*l*u)<rad+k else 1)
                            x=x+d*l
                        return e+.10*((t-t0)**2).sum()
                    t=minimize(cost,t0,method='Nelder-Mead',options=dict(maxiter=600)).x;t=np.clip(t,-.25,[1.55,1.85,1.3])
                    for j,a in zip((1,2,3),np.cumsum(t)):want[f'finger{q}-{j}{sd}']=(f'finger{q}-{j}{sd}',f'finger{q}-{j+1}{sd}' if j<3 else None,('hand',math.cos(a)*f+math.sin(a)*n))
                k0=s.h('finger1-1'+sd);P1=c+lat*.040+n*(rad+.006)*.75-f*(rad+.012)*.9;P2=c+lat*.046+n*(rad+.0105)-f*.004;P3=c+lat*.036+n*(rad+.008)*.75+f*(rad+.012)
                want['finger1-1'+sd]=('finger1-1'+sd,'finger1-2'+sd,('hand',P1-k0));want['finger1-2'+sd]=('finger1-2'+sd,'finger1-3'+sd,('hand',P2-P1));want['finger1-3'+sd]=('finger1-3'+sd,None,('hand',P3-P2))
                continue
            ax=np.cross(f,n) # rotates fingers towards the palm
            for q in range(2,6):
                for j,d in ((1,62),(2,82),(3,48)):curl[f'finger{q}-{j}{sd}']=rot(ax,d-(q==5)*4+(5-q)*-1.5)
            want['finger1-1'+sd]=('finger1-1'+sd,'finger1-2'+sd,('hand',.78*f+.48*n+.38*lat))
            want['finger1-2'+sd]=('finger1-2'+sd,'finger1-3'+sd,('hand',.74*f+.58*n-.30*lat))
            want['finger1-3'+sd]=('finger1-3'+sd,None,('hand',.34*f+.22*n-.90*lat))
        R={};T={};s.R=R
        def world(b):
            if b in R:return
            B=s.bone(b);p=B['parent'];h=s.h(b)
            if p:world(p);Rp,Tp=R[p],T[p]
            else:Rp,Tp=np.eye(3),np.zeros(3)
            if b in want:
                x,y,d=want[b];end=s.h(y) if y else s.t(x);cur=Rp@(end-s.h(x))
                if d[0]=='hand':world('wrist'+b[-2:]);d=R['wrist'+b[-2:]]@d[1]
                Rb=aim(cur,d)@Rp
            elif b in curl:Rb=Rp@curl[b]
            elif b.startswith('foot'):Rb=rot((0,0,1),(1 if b.endswith('L') else -1)*8)
            else:Rb=Rp
            R[b]=Rb;T[b]=Rp@h+Tp-Rb@h
        for b in s.names:world(b)
        s.T=T
        A=np.stack([R[b] for b in s.names]);B=np.stack([T[b] for b in s.names])
        s.RB=np.einsum('vb,bij->vij',s.W,A);s.TB=s.W@B
        s.body=s.apply(s.rest,s.RB,s.TB)
        s.J={}
        def J(n,b,end=False):s.J[n]=R[b]@(s.t(b) if end else s.h(b))+T[b]
        J('neck','neck01');J('head','head');J('spine','spine04');J('chest','spine02')
        s.J['pelvis']=(R['upperleg01.L']@s.h('upperleg01.L')+T['upperleg01.L']+R['upperleg01.R']@s.h('upperleg01.R')+T['upperleg01.R'])/2
        for sd in ('.L','.R'):
            for n,b in (('clav','clavicle'),('ua1','upperarm01'),('ua2','upperarm02'),('fa1','lowerarm01'),('fa2','lowerarm02'),('hand','wrist'),('th1','upperleg01'),('th2','upperleg02'),('shin','lowerleg01'),('foot','foot')):J(n+sd,b+sd)
            i,p,m,w=(R[b]@s.h(b)+T[b] for b in (f'finger2-1{sd}',f'finger5-1{sd}',f'finger3-1{sd}','wrist'+sd))
            tip=R[f'finger3-2{sd}']@s.h(f'finger3-3{sd}')+T[f'finger3-2{sd}']
            s.J['grip'+sd]=(m+tip+(R[f'finger3-1{sd}']@s.h(f'finger3-2{sd}')+T[f'finger3-1{sd}']))/3
            s.J['thumb'+sd]=(i-p)/np.linalg.norm(i-p)
            if 'cara' in s.P:c,a=s.axis[sd];W='wrist'+sd;s.J['grip'+sd]=R[W]@c+T[W];s.J['thumb'+sd]=R[W]@a
    def apply(s,p,RB,TB):return np.einsum('vij,vj->vi',RB,p)+TB
    def proxy(s,name):
        p,a=fit(name,s.raw);r=a['refs'].reshape(-1,3).astype(int);w=np.clip(a['weights'].reshape(-1,3),0,None);w/=w.sum(1,keepdims=True)
        RB=(s.RB[r]*w[...,None,None]).sum(1);TB=(s.TB[r]*w[...,None]).sum(1);G=(s.G[r]*w[...,None]).sum(1)
        return s.apply(s.conv(p)*getattr(s,'k',1),RB,TB),a,G
    def skin(s,keep=None):
        k=np.zeros(len(s.raw),bool);k[:13380]=1
        if keep is not None:k&=keep
        return mesh('skin',s.body,np.full(13378,4),s.a['faceVerts'],s.a['faceUVs'],s.a['uvs'].reshape(-1,2),k)
