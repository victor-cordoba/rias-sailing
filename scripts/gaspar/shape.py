"""Gaspar as signed distances. Metres, x to his left, y up, -z to the beak."""
import numpy as np
from scipy.interpolate import PchipInterpolator as Pchip
smooth=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
smax=lambda a,b,k:-smin(-a,-b,k)
GAPE=.40;HINGE=np.array([-.062,-.905])
# Cheap value noise, enough for flesh and cloth.
_g=np.random.default_rng(7).random((64,64,64)).astype('f4')
def noise(P,f,s=0):
    q=np.asarray(P)*f+s;i=np.floor(q).astype(int);t=q-i;t=t*t*(3-2*t);r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):
                w=(t[...,0] if a else 1-t[...,0])*(t[...,1] if b else 1-t[...,1])*(t[...,2] if c else 1-t[...,2])
                r=r+w*_g[(i[...,0]+a)&63,(i[...,1]+b)&63,(i[...,2]+c)&63]
    return r*2-1
def fbm(P,f,n=4,s=0):return sum(noise(P,f*2**i,s+17.3*i)*.5**i for i in range(n))/1.6
class Tube:
    """Elliptic sections [station, centre across, centre up, half breadth, half depth]."""
    def __init__(self,rows,axes=(2,0,1)):
        r=np.array(rows,float);o=np.argsort(r[:,0]);r=r[o];self.r=r;self.ax=axes;self.f=Pchip(r[:,0],r[:,1:])
    def __call__(self,P):
        s,u,v=(P[...,i] for i in self.ax);c=np.clip(s,self.r[0,0],self.r[-1,0]);cu,cv,w,d=np.moveaxis(self.f(c),-1,0)
        w=np.maximum(w,.002);d=np.maximum(d,.002);a=(u-cu)/w;b=(v-cv)/d;r=np.sqrt(a*a+b*b)+1e-9
        g=np.sqrt((a/w)**2+(b/d)**2)/r;e=(r-1)/np.maximum(g,1e-6);e=np.where(r<.05,-np.minimum(w,d),e)
        return np.hypot(np.maximum(e,0),s-c)+np.minimum(e,0)
def ellipsoid(P,c,r):
    q=(P-np.array(c))/np.array(r);k=np.linalg.norm(q,axis=-1);g=np.linalg.norm(q/np.array(r),axis=-1);return k*(k-1)/np.maximum(g,1e-6)
trunk=Tube([(-1.02,0,-.05,.13,.15),(-.95,0,-.035,.182,.206),(-.87,0,-.012,.217,.25),(-.75,0,.004,.241,.276),(-.54,0,.012,.261,.3),(-.305,0,.014,.268,.315),
  (-.078,0,.016,.264,.314),(.116,0,.017,.25,.302),(.32,0,.021,.219,.269),(.54,0,.018,.168,.215),(.715,0,.006,.118,.158),(.885,0,-.017,.079,.111),
  (1.05,0,-.035,.054,.093),(1.207,0,-.061,.046,.063),(1.29,0,-.068,.036,.036),(1.33,0,-.069,.012,.012)])
beak=Tube([(-.98,0,-.028,.15,.095),(-1.08,0,-.026,.128,.076),(-1.15,0,-.031,.106,.06),(-1.22,0,-.037,.09,.049),(-1.28,0,-.036,.081,.046),(-1.32,0,-.033,.069,.041),(-1.345,0,-.032,.044,.027),(-1.354,0,-.032,.004,.003)])
chin=Tube([(-.88,0,-.14,.155,.1),(-1.0,0,-.135,.14,.083),(-1.1,0,-.122,.12,.065),(-1.2,0,-.11,.099,.052),(-1.28,0,-.104,.086,.049),(-1.335,0,-.1,.069,.043),(-1.362,0,-.098,.041,.027),(-1.372,0,-.098,.004,.003)])
def wing(rows,sign):return Tube([(sign*x,y,(a+b)/2,w,(b-a)/2) for x,a,b,w,y in rows],(0,1,2))
flukes=[(0,1.18,1.352,.03,-.069),(.046,1.18,1.41,.028,-.071),(.129,1.2,1.441,.021,-.067),(.213,1.244,1.445,.015,-.061),(.307,1.316,1.457,.01,-.067),(.36,1.392,1.466,.006,-.084),(.395,1.455,1.476,.0035,-.091)]
flipper=[(x,a+.13,b+.12,w,y) for x,a,b,w,y in [(.10,-.80,-.40,.05,-.12),(.20,-.79,-.45,.045,-.145),(.302,-.71,-.475,.032,-.185),(.376,-.625,-.43,.023,-.232),(.444,-.52,-.385,.015,-.28),(.485,-.43,-.355,.008,-.31),(.5,-.385,-.352,.004,-.317)]]
dorsal=Tube([(.2,0,.1,.06,.33),(.31,0,.115,.036,.225),(.356,0,.107,.026,.154),(.42,0,.114,.02,.111),(.465,0,.128,.016,.084),(.51,0,.155,.012,.065),(.555,0,.196,.008,.048),(.595,0,.248,.005,.028),(.612,0,.279,.003,.012)],(1,0,2))
fins=[wing(flukes,k) for k in(-1,1)]+[wing(flipper,k) for k in(-1,1)]
def unjaw(P,a=GAPE):
    """Into the frame of the closed lower jaw."""
    y,z=P[...,1]-HINGE[0],P[...,2]-HINGE[1];c,s=np.cos(a),np.sin(a)
    return np.stack([P[...,0],HINGE[0]+y*c-z*s*1,HINGE[1]+y*s*1+z*c],-1)
def lipline(x,z):
    # The smile: nearly level along the beak, up again at the cheek.
    return -.071-.012*smooth(z,-1.31,-1.1)+.036*smooth(z,-1.06,-.90)
def folds(P):
    """Soft rolls under the jaw that the raised head presses together."""
    x,y,z=P[...,0],P[...,1],P[...,2];phi=np.arctan2(np.abs(x),-(y-.01));side=np.sin(np.clip(phi,0,np.pi/2))**2
    warp=.021*noise(P,4.5,3)+.007*noise(P,13,9);r=0
    for i,(z0,d,w) in enumerate([(-.925,.010,.012),(-.868,.013,.013),(-.812,.0125,.013),(-.752,.0105,.013),(-.69,.008,.013),(-.625,.0045,.012)]):
        zi=-.80+(z0+.80)*(1-.62*side)+.05*side;u=z+warp-zi;reach=(1-smooth(phi,.95+.13*(i%2),1.75-.08*i))
        r=r+reach*d*(.72+.5*noise(P,7,40+i))*(-np.exp(-(u/w)**2)+.42*np.exp(-((u-2.1*w)/(1.5*w))**2)+.3*np.exp(-((u+2.1*w)/(1.6*w))**2))
    # Crease from the corner of the mouth down the cheek.
    for z0,y0,rad,d in[(-.905,-.045,.055,.006),(-.905,-.05,.085,.0045),(-.905,-.055,.118,.003)]:
        q=np.hypot(z-z0,(y-y0)*.8)-rad;back=smooth(z,z0-.01,z0+.05)*smooth(np.abs(x),.1,.15)*(1-smooth(y,.0,.06))
        r=r-d*back*np.exp(-(q/.008)**2)
    return r
EYE=np.array([.2165,.012,-.79])
def dolphin(P,fold=True):
    X=P.copy();X[...,0]=np.abs(X[...,0]);x,y,z=X[...,0],X[...,1],X[...,2]
    d=trunk(X);d=smin(d,ellipsoid(X,(0,.045,-.965),(.181,.203,.21)),.07)
    lip=lipline(x,z);mouth=x<.4
    up=smax(beak(X),-(y-lip)-.0,.014);J=unjaw(X);low=smax(chin(J),J[...,1]-lipline(x,J[...,2]),.014)
    # Soft crease between melon and beak.
    d=smin(d,up,.05)
    d=smin(d,low,.075)
    # Everything between both lips is air, up to the corner of the mouth.
    roof=y-lip-.022*np.clip(1-(x/.085)**2,0,1)*smooth(z,-1.33,-1.27);floor=-(J[...,1]-lipline(x,J[...,2]))-.024*np.clip(1-(x/.082)**2,0,1)*smooth(J[...,2],-1.34,-1.29)
    air=smax(smax(roof,floor,.008),z-(-.925+.10*x),.02);d=smax(d,-air,.013)
    tongue=ellipsoid(J,(0,-.1,-1.1),(.06,.026,.18))+.004*np.exp(-(x/.007)**2);d=np.where(z<-.9,smin(d,tongue,.007),d)
    for k,f in enumerate(fins):
        if k in(1,3):d=smin(d,f(X),.02 if k==1 else .05)
    d=smin(d,dorsal(X),.05)
    # Heavy lids around a small wet eye.
    e=X-EYE;ball=np.linalg.norm(e,axis=-1);d=smin(d,np.sqrt((e[...,0]/1)**2+(e[...,1]/1.05)**2+(e[...,2]/1.35)**2)*1.0-.026,.03)
    slit=np.sqrt((e[...,2]/1.5)**2+(e[...,1])**2)-.0155;d=smax(d,-np.maximum(slit,np.abs(e[...,0]-.02)-.03),.007);d=np.minimum(d,np.linalg.norm(e-[.004,0,0],axis=-1)-.0225)
    d=smax(d,-(np.sqrt((x/1.5)**2+((z+.60)/1)**2+((y-.318)/1)**2)-.017),.012)
    if fold:d=d-folds(X)-.0022*fbm(P,9,2)*smooth(-z,-.2,.3)
    return d
def grad(f,P,e=.0015):
    g=np.stack([f(P+np.eye(3)[i]*e)-f(P-np.eye(3)[i]*e) for i in range(3)],-1);return g/np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-9)
def march(f,lo,hi,h,mirror=False):
    from skimage.measure import marching_cubes
    ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)];out=np.empty([len(a) for a in ax],'f4')
    from concurrent.futures import ThreadPoolExecutor
    Y,Z=np.meshgrid(ax[1],ax[2],indexing='ij')
    def one(i):out[i]=f(np.stack([np.full(Y.shape,ax[0][i]),Y,Z],-1))
    with ThreadPoolExecutor(4) as p:list(p.map(one,range(len(ax[0]))))
    v,t,_,_=marching_cubes(out,0,spacing=(h,)*3);return v+np.array(lo),t[:,::-1]
