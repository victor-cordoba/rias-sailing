"""What Gaspar wears. Every badge except the star and the letters of the photo is his own."""
import numpy as np
from shape import *
PI=np.pi
def skull(x,z,hi=.5,lo=-.05):
    x,z=np.broadcast_arrays(np.asarray(x,float),np.asarray(z,float));hi=np.full(x.shape,hi);lo=np.full(x.shape,lo)
    for _ in range(15):
        m=(hi+lo)/2;o=dolphin(np.stack([x,m,z],-1),False)>0;hi=np.where(o,m,hi);lo=np.where(o,lo,m)
    return hi
def sheet(f,nu,nv,wrap=False):
    """Grid over (u,v) in 0..1. Seams keep their own vertices for the pattern coordinates."""
    u,v=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij');p=f(u,v).reshape(-1,3);i=np.arange(nu*nv).reshape(nu,nv)
    a,b,c,d=(q.ravel() for q in(i[:-1,:-1],i[1:,:-1],i[:-1,1:],i[1:,1:]));t=np.concatenate([np.stack([a,b,c],1),np.stack([b,d,c],1)])
    e=1e-3;du=(f(u+e,v)-f(u-e,v)).reshape(-1,3);dv=(f(u,v+e)-f(u,v-e)).reshape(-1,3);n=np.cross(du,dv);bad=np.linalg.norm(n,axis=1)<1e-12;n[bad]=np.nan;n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
    m=np.nanmean(n,0) if bad.any() and bad.mean()<.3 else np.array([0,1.,0]);n[bad]=m/np.linalg.norm(m);return p,t,n,np.stack([u.ravel(),v.ravel()],1)
CZ,RX,RZ=-.885,.192,.212
def crown(u,v,out=0.):
    """u goes round from the back, v from the sweatband to the button."""
    a=2*PI*u;v=np.clip(v,0,1);s,c=np.sin(a),np.cos(a)
    x0,z0=RX*s,CZ+RZ*c;base=skull(x0,z0)-.012
    top=.388-.016*c;th=v*PI/2
    r=np.cos(th)**.62*(1+.055*np.sin(PI*np.clip(v*1.6,0,1)));h=np.sin(th)**.92
    q=np.stack([x0*r,base+(top-base)*h,CZ+RZ*c*r+.012*h],-1)
    # Washed cotton slumps between the seams, less over the stiff front.
    front=smooth(-c,.35,.9);w=np.sin(PI*v)**.7
    n=np.stack([s,.4*np.ones_like(s),c],-1);d=(.010*noise(q,9,5)+.006*noise(q*[1,2.2,1],17,8))*(1-.72*front)-.006*(1-front)*np.exp(-((v-.45-.08*np.sin(3*a))/.09)**2)
    return q+n*(d*w+out)[...,None]
def brim(u,v,lift=0.):
    a=PI+(u-.5)*PI*.98;s,c=np.sin(a),np.cos(a);reach=.128*np.clip(np.sin(PI*np.clip(u,0,1)),0,1)**.55
    x0,z0=RX*1.01*s,CZ+RZ*1.01*c;b=skull(RX*s,CZ+RZ*c)+.004;o=reach*np.clip(v,0,1)
    x=x0+s*o*.62;return np.stack([x,b+.012-.02*o-.62*(x/RX)**2*o+lift-.004*np.clip(v,0,1)**6,z0+c*o],-1)
def cap():
    A=sheet(crown,81,19);T=sheet(lambda u,v:brim(u,v),49,9);B=sheet(lambda u,v:brim(1-u,v,-.0055),49,7)
    lip=sheet(lambda u,v:brim(u,np.ones_like(v),-.0055*np.clip(v,0,1))+np.stack([0*u,0*u,-.002*np.sin(PI*np.clip(v,0,1))],-1),49,3)
    but=sheet(lambda u,v:np.stack([.012*np.cos(v*PI/2)*np.sin(2*PI*u),.387+.006*np.sin(v*PI/2),CZ+.012+.012*np.cos(v*PI/2)*np.cos(2*PI*u)],-1),13,4)
    up=lambda x,k:(x[0],x[1],x[2]*np.where(x[2][:,1:2]*k<0,-1,1),x[3])
    return dict(crown=A,brim=up(T,1),under=up(B,-1),edge=lip,button=up(but,1))
# Glasses follow a curve in plan that clears the melon.
wrap=lambda x:-1.192+3.1*x*x
def frames(P):
    x,y=np.abs(P[...,0]),P[...,1]-.066;w=P[...,2]-wrap(P[...,0])-.30*y;d=lens2(x,y)
    rim=np.hypot(np.maximum(np.abs(d-.004)-.0030-.0025*smooth(y,.0,.04),0),np.maximum(np.abs(w)-.0045,0))-.0022
    br=np.hypot(np.maximum(np.hypot(np.maximum(np.abs(x)-.02,0),y-.021+3*x*x)-.0055,0),np.maximum(np.abs(w)-.004,0))-.002
    # Arms sweep back flat against the head and end before the eye.
    z0,z1=-1.095,-.80;q=np.clip((P[...,2]-z0)/(z1-z0),0,1);ax=np.interp(q,ARM[0],ARM[1])+.010;ay=.098-.040*q**1.5
    e=np.stack([np.maximum(np.abs(x-ax)-.0028,0),np.maximum(np.abs(P[...,1]-ay)-(.0125-.005*q),0),P[...,2]-(z0+q*(z1-z0))],-1);arm=np.linalg.norm(e,axis=-1)-.0028
    lug=np.linalg.norm((np.stack([x,P[...,1],P[...,2]],-1)-[.160,.098,-1.103])/[1.1,.8,1.5],axis=-1)-.013
    return smin(smin(rim,br,.006),smin(arm,lug,.012),.008)
def lens2(x,y):
    """Outline of one lens: broad above, drawn in below towards the bridge."""
    u,v=x-.0895,y;k=1+.9*np.clip(-v,-.05,.05)*np.where(u<0,2.6,1.0)
    a=np.abs(u*k)/.063;b=np.abs(v-.05*u)/.0405;return ((a**3.1+b**3.1)**(1/3.1)-1)*.045
def side(z,y=.08):
    lo=np.zeros_like(z);hi=np.full_like(z,.4)
    for _ in range(16):
        m=(lo+hi)/2;o=dolphin(np.stack([m,np.full_like(z,y),z],-1),False)>0;hi=np.where(o,m,hi);lo=np.where(o,lo,m)
    return hi
_q=np.linspace(0,1,24);ARM=(_q,np.maximum.accumulate(np.maximum(side(-1.095+_q*.295),.150)))
def lenses():
    out=[]
    for k in(-1,1):
        def f(u,v):
            a=2*PI*u*-k;r=np.clip(v,0,1)[...,None]*0+np.clip(v,0,1)[...,None];c,s=np.cos(a),np.sin(a)
            R=np.full(a.shape,.03)
            for _ in range(12):R=R-(lens2(.0895+R*c,R*s)-.003)*.9
            x=.0895+(1-v)*R*c;y=(1-v)*R*s;return np.stack([k*x,y+.066,wrap(x)+.30*y-.0045*(1-(1-v)**2)],-1)
        out.append(sheet(f,41,7))
    return out
# Chain: cable links along a loop that rests on the skin.
def loop():
    a=np.linspace(0,2*PI,721);C=np.array([0,-.01]);zz=lambda a:-.52-.085*np.cos(a)+.075*np.maximum(0,-np.cos(a))**3
    lo=np.zeros_like(a);hi=np.full_like(a,.7);z=zz(a);P=lambda r:np.stack([C[0]+r*np.sin(a),C[1]+r*np.cos(a),z],-1)
    # Ignore the flippers: the chain passes in front of them.
    g=lambda p:smin(trunk(p),ellipsoid(p,(0,.045,-.965),(.181,.203,.21)),.07)-folds(np.concatenate([np.abs(p[...,:1]),p[...,1:]],-1))
    for _ in range(18):
        m=(lo+hi)/2;o=g(P(m))>0;hi=np.where(o,m,hi);lo=np.where(o,lo,m)
    from scipy.ndimage import grey_closing,gaussian_filter1d as gf
    r=gf(np.maximum(hi,grey_closing(hi,61,mode='wrap')),7,mode='wrap')+.0085;return P(r)
def ring(c,u,v,ru,rv,w,ns=14,nr=6):
    """Stadium of wire in the plane (u,v)."""
    a=np.linspace(0,2*PI,ns,endpoint=False);n=np.cross(u,v);ca,sa=np.cos(a),np.sin(a)
    m=c+np.outer(ca*rv+np.sign(np.round(ca,6))*(ru-rv),u)+np.outer(sa*rv,v);o=np.outer(ca,u)+np.outer(sa,v)
    b=np.linspace(0,2*PI,nr,endpoint=False);N=np.cos(b)[None,:,None]*o[:,None]+np.sin(b)[None,:,None]*n;V=m[:,None]+w*N
    i=np.arange(ns*nr).reshape(ns,nr);A,B,C,D=i,np.roll(i,-1,0),np.roll(i,-1,1),np.roll(np.roll(i,-1,0),-1,1)
    t=np.concatenate([np.stack([A.ravel(),B.ravel(),C.ravel()],1),np.stack([B.ravel(),D.ravel(),C.ravel()],1)]);return V.reshape(-1,3),t,N.reshape(-1,3)
def orient(v,t,n):
    f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);bad=(f*n[t].sum(1)).sum(1)<0;t=t.copy();t[bad]=t[bad][:,::-1];return t
def chain():
    L=loop();s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))];n=int(s[-1]/.0245)//2*2;V=[];Tt=[];N=[];k=0
    at=lambda q:np.stack([np.interp(q%s[-1],s,L[:,i]) for i in range(3)],-1);pin=[]
    for i in range(n):
        q=i*s[-1]/n;c=at(q);u=at(q+.012)-at(q-.012);u/=np.linalg.norm(u);o=c-np.array([0,-.01,c[2]]);o[2]=0;o/=np.linalg.norm(o);o=o-u*(o@u);o/=np.linalg.norm(o);w=np.cross(u,o)
        g=(.62 if i%2 else -.62);w=w*np.cos(g)+o*np.sin(g);v,t,m=ring(c,u,w,.0185,.0092,.0036);V.append(v);Tt.append(t+k);N.append(m);k+=len(v);pin+= [c]*len(v)
    v,t,m=map(np.concatenate,(V,Tt,N));return v,orient(v,t,m),m,np.array(pin)
def plate():
    """Centre, axes and size of the name plate, hung aft of the lowest link."""
    L=loop();c=L[np.argmin(np.abs(np.linspace(0,2*PI,721)-PI))];P=np.array([0,0,c[2]+.075]);y=-.9
    for _ in range(40):
        P[1]=y;d=float(trunk(P[None])[0]);y+=max(d-.012,0)
    slope=.02;u=np.array([1.,0,0]);down=np.array([0,-slope,1.]);down/=np.linalg.norm(down);return c,np.array([0,y-.004,c[2]+.075]),u,down,np.cross(u,down)
PW,PH,PD=.112,.045,.006
def tag(P):
    c,o,u,d,n=plate();q=P-o;x,y,z=q@u,q@d,q@n;r=np.stack([np.maximum(np.abs(x)-PW+.004,0),np.maximum(np.abs(y)-PH+.004,0),np.maximum(np.abs(z)-PD+.002,0)],-1)
    b=np.linalg.norm(r,axis=-1)-.004;well=np.maximum(np.maximum(np.abs(x)-PW+.010,np.abs(y)-PH+.010),-(np.abs(z)-PD+.0015));return smax(b,-well,.0015)
def hoops():
    c,o,u,d,n=plate();out=[]
    for k in(-1,1):
        L=loop();p=L[np.argmin(np.abs(L[:,0]-k*.062)+9*(L[:,1]>0))];q=o+u*k*.062-d*(PH-.002);m=(p+q)/2;h=q-p;l=np.linalg.norm(h);out.append(ring(m,h/l,n,l/2+.007,.011,.0036,18,7))
    return out
# Speaker, in its own frame: long side Z, handle up Y.
SO=np.array([.505,-.085,-.420]);_f=np.array([.36,-.93,.0]);_f/=np.linalg.norm(_f);SU=np.array([.10,.10,-1.]);SU-=_f*(SU@_f);SU/=np.linalg.norm(SU)
SR=np.stack([np.cross(SU,-_f),SU,-_f]) # rows: X, Y, Z of the box; -Z is the face
local=lambda P:(P-SO)@SR.T
def rbox(q,h,r):
    e=np.abs(q)-np.array(h)+r;return np.linalg.norm(np.maximum(e,0),axis=-1)+np.minimum(e.max(-1),0)-r
def face(q):
    """Upper panel, lower panel (2D distances on the front)."""
    a=rbox(q[...,:2]-[0,.034],(.092,.058),.03);b=rbox(q[...,:2]-[0,-.070],(.088,.034),.022);return a,b
def speaker(P,own=False):
    q=P if own else local(P);k=1-.16*smooth(np.abs(q[...,2]),.10,.21);b=q.copy();b[...,0]/=k;b[...,1]/=k
    d=rbox(b,(.128,.125,.205),.058)*.86;a,l=face(q);front=q[...,2]<0
    d=np.where(front,smax(d,-smax(np.abs(a)-.0022,-(d+.004),.001),.002),d);d=np.where(front,smax(d,-smax(l,-(d+.008),.004),.004),d)
    g=rbox(np.stack([q[...,1]+.012,q[...,2]],-1),(.078,.128),.04);d=smax(d,-smax(g,-(d+.004),.003),.003)
    arch=np.hypot(np.abs(np.hypot(q[...,2]*.62,np.minimum(q[...,1]-.095,0)*0+np.maximum(q[...,1]-.095,0)*1.0)-.083)*1,0)
    h=np.maximum(np.abs(arch)-.009,np.abs(q[...,0])-.027);h=smax(h,-(q[...,1]-.075),.004)-.004
    return smin(d,h,.014)
def teeth():
    out=[]
    for up in(1,0):
        for k in(-1,1):
            for z in np.linspace(-1.315,-1.02,19):
                B=beak if up else chin;w=float(B.f(z)[2]);x=k*(w-.026);y=lipline(np.array(x),np.array(z));p=np.array([x,float(y)+(.010 if up else -.012),z]);a=np.array([k*.1,-1. if up else 1.,.12]);a/=np.linalg.norm(a)
                m=5;b=np.arange(m)*2*PI/m;u=np.cross(a,[0,0,1.]);u/=np.linalg.norm(u);v=np.cross(a,u);o=np.cos(b)[:,None]*u+np.sin(b)[:,None]*v
                V=np.concatenate([p+.0036*o,p+a*.0045+.0028*o,(p+a*.0085)[None]]);N=np.concatenate([o,o*.8+a*.6,a[None]]);N/=np.linalg.norm(N,axis=1,keepdims=True)
                t=[(i,(i+1)%m,m+i) for i in range(m)]+[((i+1)%m,m+(i+1)%m,m+i) for i in range(m)]+[(m+i,m+(i+1)%m,2*m) for i in range(m)];t=np.array(t)
                if not up:V=rejaw(V);c,s=np.cos(GAPE),np.sin(GAPE);N=np.stack([N[:,0],N[:,1]*c+N[:,2]*s,-N[:,1]*s+N[:,2]*c],1)
                out.append((V,orient(V,t,N),N,up))
    return out
def rejaw(P,a=GAPE):return unjaw(P,-a)
