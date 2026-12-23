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
        P=s.P=people[id];s.id=id;s.raw=v=mh.body(P['mix']);s.m,a=mh.pack('base.pack');s.a=a
        s.g=v[:13380,1].min();s.rest=s.conv(v)
        s.joint={k:s.rest[i].mean(0) for k,i in s.m['joints'].items()}
        s.names=[b['name'] for b in s.m['bones']];n=len(v)
        s.W=np.zeros((n,len(s.names)))
        o=a['wOff'].astype(int);row=np.repeat(np.arange(n),np.diff(o));np.add.at(s.W,(row,a['wBone'].astype(int)),a['wVal']);s.W/=np.maximum(1e-9,s.W.sum(1,keepdims=True))
        s.G=np.zeros((n,len(BONES)))
        for i,b in enumerate(s.names):s.G[:,BONES.index(group(b))]+=s.W[:,i]
        s.pose()
    def conv(s,p):return np.stack([p[:,0]*S,-p[:,2]*S,(p[:,1]-s.g)*S],1)
    def h(s,b):return s.joint[b+'____head'] if b+'____head' in s.joint else s.rest[s.m['joints'][s.bone(b)['head']]].mean(0)
    def t(s,b):return s.rest[s.m['joints'][s.bone(b)['tail']]].mean(0)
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
    def apply(s,p,RB,TB):return np.einsum('vij,vj->vi',RB,p)+TB
    def proxy(s,name):
        p,a=fit(name,s.raw);r=a['refs'].reshape(-1,3).astype(int);w=np.clip(a['weights'].reshape(-1,3),0,None);w/=w.sum(1,keepdims=True)
        RB=(s.RB[r]*w[...,None,None]).sum(1);TB=(s.TB[r]*w[...,None]).sum(1);G=(s.G[r]*w[...,None]).sum(1)
        return s.apply(s.conv(p),RB,TB),a,G
    def skin(s,keep=None):
        k=np.zeros(len(s.raw),bool);k[:13380]=1
        if keep is not None:k&=keep
        return mesh('skin',s.body,np.full(13378,4),s.a['faceVerts'],s.a['faceUVs'],s.a['uvs'].reshape(-1,2),k)
