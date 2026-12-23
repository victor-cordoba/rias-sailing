"""Hair, beard, brows and lashes as narrow cards with painted strands."""
from dress import *
rng=np.random.default_rng(11)
STRIP=.036 # share of the atlas height kept for the strands
UP_R,LO_R=[107,66,105,63,70],[55,65,52,53,46]
UP_L,LO_L=[336,296,334,293,300],[285,295,282,283,276]
LID_R=[133,173,157,158,159,160,161,246,33];LID_L=[362,398,384,385,386,387,388,466,263]
LOW_R=[133,155,154,153,145,144,163,7,33];LOW_L=[362,382,381,380,374,373,390,249,263]
VARIANTS=12
def strip(w=2048,h=74):
    """Twelve pairs of short bundles side by side, so that a card is sampled
    at a similar density along and across. The last rows are solid."""
    g=np.random.default_rng(4);v=np.full((h,w),.5,'f4');a=np.zeros((h,w),'f4');half=(h-6)//2;yy=np.arange(h)[:,None];W=w//VARIANTS
    for q in range(VARIANTS):
        X=slice(q*W,(q+1)*W);u=(np.arange(W)+.5)/W;vv,aa=v[:,X],a[:,X]
        for b,(n,ends) in enumerate(((9,(.55,1.)),(5,(.45,1.)))):
            y0,y1=b*half+2.5,(b+1)*half-2.5
            for k in range(n):
                c=y0+(k+.5+g.normal(0,.22))/n*(y1-y0);wa=c+g.uniform(.3,1.8)*np.sin(u*g.uniform(2,6)+g.uniform(0,6))*np.minimum(1,u*3);wa=wa+((y0+y1)/2-wa)*u*g.uniform(.0,.35)
                e=g.uniform(*ends);r=g.uniform(1.0,1.6)*np.clip((e-u)/.4,0,1)**.6;d=np.abs(yy-wa[None]);m=np.clip(r[None]-d+.5,0,1)*(r[None]>.05)*(u<.965)*(u>.012);sh=g.uniform(.38,1.)*(1.05-.3*np.clip(d/np.maximum(r[None],.3),0,1))
                vv[:]=np.where(m>.45,sh,np.where(aa>.01,vv,sh*m+vv*(1-m)));aa[:]=np.maximum(aa,m)
    a[-6:]=1;v[-6:]=1;return np.clip(v,0,1),np.clip(a,0,1)
def cards(Q,O,width,colour,kind=0,tip=.55,var=.16):
    """Q (m,seg+1,3) paths, O outward normals at the roots or along the path."""
    m,s=Q.shape[0],Q.shape[1]-1
    if O.ndim==2:O=np.repeat(O[:,None],s+1,1)
    T=np.gradient(Q,axis=1);T/=np.maximum(1e-9,np.linalg.norm(T,axis=2,keepdims=True));S=np.cross(O,T);S/=np.maximum(1e-9,np.linalg.norm(S,axis=2,keepdims=True));N=np.cross(T,S)
    N*=np.sign((N*O).sum(2,keepdims=True)+1e-9);t=np.linspace(0,1,s+1);w=np.reshape(width,(-1,1))*(1-(1-tip)*t**2)/2;C=np.broadcast_to(np.array(colour,float),(m,3))*(1+rng.normal(0,var,(m,1)));flip=rng.random(m)<.5
    V=np.stack([Q+S*w[...,None],Q-S*w[...,None]],2).reshape(-1,3);n=(N[:,:,None]+S[:,:,None]*np.array([.45,-.45])[None,None,:,None]);n/=np.linalg.norm(n,axis=3,keepdims=True)
    c=np.repeat(np.repeat(C[:,None],s+1,1)[:,:,None],2,2).reshape(-1,3)
    if kind<0:uv=np.full((m,s+1,2,2),-1.)
    else:
        lo,hi=.5*kind,.5*kind+.5;uv=np.zeros((m,s+1,2,2));uv[...,0]=((rng.integers(0,VARIANTS,m)[:,None]+.02+.95*t[None])*(2048//VARIANTS)/2048)[...,None];uv[:,:,0,1]=np.where(flip,lo,hi)[:,None];uv[:,:,1,1]=np.where(flip,hi,lo)[:,None]
    b=(np.arange(m)*(2*s+2))[:,None,None]+2*np.arange(s)[None,:,None];F=np.concatenate([b+np.array([0,1,3]),b+np.array([0,3,2])],1).reshape(-1,3)
    return dict(v=V,n=n.reshape(-1,3),c=np.clip(c,.003,1),uv=uv.reshape(-1,2),f=F,r=np.repeat(np.arange(m),2*s+2))
def ears(p):
    """Distance outside the ear, seen from the side: an ellipse around it."""
    T,t=mh.targets();o=[]
    for k in('l','r'):
        s,c,sc=T[f'ears/{k}-ear-wing-incr'];q=slice(s,s+c);idx=np.cumsum(t['idx'][q].astype(int));e=np.stack([(t[x+'lo'][q].astype(np.uint16)|(t[x+'hi'][q].astype(np.uint16)<<8)).cumsum(dtype=np.uint16).astype(np.int16) for x in 'xyz'],1)*sc;L=np.linalg.norm(e,axis=1);v=idx[(L>.30*L.max())&(idx<13380)];o.append(p.body[v])
    class Ear:
        def query(s,x):
            E=o[0] if x[0]*o[0][:,0].mean()>0 else o[1];lo,hi=E.min(0),E.max(0);c=(lo+hi)/2;r=(hi-lo)/2
            if abs(x[0])<abs(c[0])-r[0]-.004:return(1.,)
            return((math.hypot((x[1]-c[1])/r[1],(x[2]-c[2])/r[2])-1.12)*r[1],)
    return Ear()
def curve(p,ids,n=60):
    P=p.mark(np.array(ids));s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];t=np.linspace(0,s[-1],n);from_=__import__('scipy.interpolate',fromlist=['x']).CubicSpline(s,P);return from_(t)
CAP=tilt(19,6,-9)
STYLE={
 # hairline: height over the upper forehead landmark at several bearings
 'patoso':dict(col=(.092,.054,.036),az=(0,.30,.55,.78,.98,1.10),z=(.012,.017,.022,.002,-.034,-.066),count=3300,width=.0060),
 'infiesta':dict(col=(.205,.106,.052),az=(0,.30,.60,.85,1.05,1.18),z=(.026,.026,.022,.006,-.022,-.040),count=2700,width=.0085),
 'pirata':dict(col=(.082,.049,.033),az=(0,.30,.60,.85,1.05,1.18),z=(.02,.02,.016,.0,-.026,-.05),count=2500,width=.0062),
 'gabi':dict(col=(.050,.031,.023),az=(0,.30,.60,.85,1.02,1.14),z=(.02,.02,.012,-.002,-.020,-.046),count=1700,width=.0055)}
def opening(x,H,g=0):
    """Half-moon over the strap of a cap worn backwards."""
    d=np.asarray(x)-H.c;a=math.atan2(d[0],-d[1]);e=math.atan2(d[2],math.hypot(d[0],d[1]))-CAP(a);return e>.115-g and (a/(.62+g))**2+((e-.115)/(.40+g))**2<1
def groom(p,skin,H,brim):
    id=p.id;st=STYLE[id];col=np.array(st['col']);ear=ears(p);top=p.mark(10)[2];m=lambda i:p.mark(i);mouth=(m(13)+m(14))/2;chin=m(152);cornerL=m(291);nose=m(2);eye=(m(33)+m(133))/2;earj=p.h('head');out=[];tree=H.b
    def bearing(x):d=x-H.c;return abs(math.atan2(d[0],-d[1]))
    def scalp(x,n):
        a=bearing(x)
        if a<st['az'][-1]:
            line=top+np.interp(a,st['az'],st['z']);k=float(smooth01(line-.004,line+.007,x[2]))
        else:
            t=np.clip((a-1.16)/1.2,0,1);low=lerp(eye[2]-.022,mouth[2]-.004,t);k=float(smooth01(low-.004,low+.008,x[2]))
        if id=='infiesta' and k>0 and a<1.05:k*=float(smooth01(.24,.33,math.atan2(x[2]-H.c[2],math.hypot(x[0]-H.c[0],x[1]-H.c[1]))-HEADBAND(a)))
        if id=='patoso' and k>0 and a<1.1:k*=1+.8*math.exp(-((x[2]-line-.008)/.010)**2)
        if k>0 and x[2]<eye[2]+.040 and ear.query(x)[0]<.0005:return 0
        return k
    # brows between the two measured edges
    E=[(curve(p,u),curve(p,l)) for u,l in((UP_R,LO_R),(UP_L,LO_L))]
    def brow(x,n):
        if x[1]>eye[1]+.03:return 0
        U,L=E[0] if x[0]*E[0][0][0,0]>0 else E[1];ax=abs(x[0]);u,l=np.abs(U[:,0]),np.abs(L[:,0]);i0,i1=min(u[0],l[0])-.001,u[-1]+.002
        if not i0<ax<i1:return 0
        t=(ax-i0)/(i1-i0);hi=np.interp(ax,u,U[:,2]);lo=np.interp(ax,l,L[:,2]);c,h=(hi+lo)/2,(hi-lo)/2*(1.05-.35*t)+.0006
        return float(np.clip(1.35-abs(x[2]-c)/h,0,1)*np.clip(t/.10,.35,1)*np.clip((1-t)/.12,0,1))
    lips=[(p.mark(np.array([61,40,37,0,267,270,291]))),(p.mark(np.array([61,91,84,17,314,321,291])))]
    def lip(x,g=.0008):
        o=np.argsort(lips[0][:,0]);hi=np.interp(x[0],lips[0][o,0],lips[0][o,2],left=-9,right=-9);o=np.argsort(lips[1][:,0]);lo=np.interp(x[0],lips[1][o,0],lips[1][o,2],left=9,right=9);return lo-g<x[2]<hi+g and x[1]<cornerL[1]+.012
    cx=abs(cornerL[0])
    def moustache(x,n):
        ax=abs(x[0]);low=np.interp(ax,[0,cx,cx+.010],[mouth[2]+.004,cornerL[2]-.001,cornerL[2]-.010]);hi=nose[2]-.0015-.30*max(0,ax-.004)
        return 0 if x[1]>cornerL[1]+.014 or lip(x) or not low-.002<x[2]<hi or ax>cx+.010 else float(np.clip((hi-x[2])/.004,0,1))*(1 if ax>.003 else .55)
    def beard(x,n):
        ax=abs(x[0])
        if x[1]>earj[1]+.004 or n[2]>.75 or lip(x) or ear.query(x)[0]<.0:return 0
        t=np.clip((x[1]-cornerL[1])/(earj[1]-.012-cornerL[1]),0,1);line=lerp(cornerL[2]+.004,eye[2]-.012,t**1.25);low=lerp(chin[2]-.010,chin[2]+.016,t)
        if not low<x[2]<line:return 0
        s=min(1,(line-x[2])/.014)*min(1,(x[2]-low)/.012)
        if ax<cx-.004 and mouth[2]-.016<x[2]<mouth[2] and ax>.007:s*=.45
        if id=='patoso':s*=1. if ax<.030 and x[2]<mouth[2]+.002 else .42
        return s
    look=dict(brow=brow,beard=None if id=='infiesta' else beard,moustache=(lambda x,n:0) if id=='infiesta' else moustache,scalp=scalp)
    side=lambda P:np.sign(P[:,:1]+1e-9)
    def lay(P,N,F,L,seg,lift,curl=0,rise=-.0004):
        F=F-N*(F*N).sum(1,keepdims=True)+N*lift;F/=np.linalg.norm(F,axis=1,keepdims=True);S=np.cross(N,F);t=np.linspace(0,1,seg+1);b=rng.normal(0,curl,len(P))
        return np.stack([P+N*rise+np.reshape(L,(-1,1))*(F*x-N*(lift*.55*x*x)+S*(b*x*x)[:,None]) for x in t],1)
    # scalp hair: a direction field combed per person, then gravity and curl
    keep=(lambda x,n:scalp(x,n)*(0 if not opening(x,H,.03) and math.atan2(x[2]-H.c[2],math.hypot(x[0]-H.c[0],x[1]-H.c[1]))>brim(math.atan2(x[0],-(x[1]-H.c[1])))+.04 else 1)) if id=='gabi' else (lambda x,n:scalp(x,n)*(math.atan2(x[2]-H.c[2],math.hypot(x[0]-H.c[0],x[1]-H.c[1]))<brim(math.atan2(x[0],-(x[1]-H.c[1])))-math.radians(9))) if id=='pirata' else scalp
    P,N=scatter(p,skin,keep,st['count']);n=len(P);d=P-H.c;az=np.arctan2(d[:,0],-d[:,1]);el=np.arctan2(d[:,2],np.hypot(d[:,0],d[:,1]));up=smooth01(.25,.95,el);front=np.clip(np.cos(az),0,1);radial=np.stack([np.sin(az),-np.cos(az),0*az],1)
    K=150;ctr=P[rng.choice(n,K,replace=False)];k=((P[:,None]-ctr[None])**2).sum(2).argmin(1);tw=rng.normal(0,1,(K,3));tone=rng.normal(0,.16,K);ph=rng.uniform(0,6.28,K)
    down=np.array([0,0,-1.]);back=np.array([0,1.,0]);J=lambda s:rng.normal(0,s,(n,3))
    if id=='gabi':
        F=down*(1-up)[:,None]+back*(.55+.6*up)[:,None]+np.array([.5,0,0])*up[:,None];Q=lay(P,N,F+J(.12),.014+.006*rng.uniform(0,1,n)+.012*up,3,.16,.12)
    else:
        if id=='patoso': # short, brushed up and back with a slight side sweep
            seg=4;L=(.015+.030*up+.010*up*front)*rng.uniform(.8,1.15,n);v=back*(.75*up+.45*(1-up))[:,None]+down*(1-up)[:,None]*1.05+np.array([.40,0,.0])*up[:,None]+N*(.16+.40*up*front+.08*up)[:,None]+tw[k]*.13+J(.06);fall=.16;amp,wl=.0012,.05;gap=.0034;hug=.22
        elif id=='pirata': # tight curls that swell out below the bandana
            seg=8;L=(.050+.018*rng.uniform(0,1,n))*rng.uniform(.75,1.15,n);v=N*.85+radial*.35+down*.55+back*.25+tw[k]*.42+J(.06);fall=.34;amp,wl=.0066,.030;gap=.0045;hug=.0
        else: # loose waves that tumble over the band
            seg=7;L=(.054+.044*up)*rng.uniform(.72,1.15,n);v=N*(.40+.34*up)[:,None]+radial*(.55*up)[:,None]+back*(.40*up)[:,None]+down*(1-up)[:,None]*.9+tw[k]*(.18+.62*up)[:,None]+J(.05);fall=.80;amp,wl=.0072,.060;gap=.0062;hug=.0
        ff=(front*up)[:,None] if id=='infiesta' else 0*up[:,None];v=v+ff*(back*.55+np.array([0,0,.12])+np.array([.25,0,0]));v/=np.linalg.norm(v,axis=1,keepdims=True);q=P-N*.0008;path=[q.copy()];step=(L/seg)[:,None]
        a1=np.cross(v,radial+1e-3);a1/=np.linalg.norm(a1,axis=1,keepdims=True)
        for i in range(seg):
            t=(i+1)/seg;v=v+down*fall*(.4+t)*(1-.45*ff);
            near=[tree.find_nearest(Vector(x)) for x in q];b=np.array([h[0] for h in near]);nn=np.array([h[1] for h in near]);v=v-nn*(np.maximum(0,(v*nn).sum(1,keepdims=True))*hug);v/=np.linalg.norm(v,axis=1,keepdims=True);q=q+v*step
            c=np.zeros((K,3));w=np.zeros(K);np.add.at(c,k,q);np.add.at(w,k,1);c/=np.maximum(1,w)[:,None];q=q+(c[k]-q)*(.09 if id=='patoso' else .15)*t
            near=[tree.find_nearest(Vector(x)) for x in q];b=np.array([h[0] for h in near]);nn=np.array([h[1] for h in near]);g=((q-b)*nn).sum(1);need=gap*(.5+.8*t)*(1+.9*((np.arange(n)%5)/5));q=q+nn*np.maximum(0,need-g)[:,None]
            if id=='infiesta':q=q-nn*(np.maximum(0,g-.030)*.65)[:,None]
            a=ph[k]+(i+1)*(L/seg)/wl*6.28;a2=np.cross(v,a1);path.append(q+(a1*np.sin(a)[:,None]+a2*np.cos(a)[:,None])*amp*min(1,1.6*t))
        Q=np.stack(path,1)
    O=Q-(H.c+np.array([0,0,-.01]));O/=np.linalg.norm(O,axis=2,keepdims=True);O=O*.7+N[:,None]*.5;c=col*(1+tone[k])[:,None]
    if id=='pirata':g=np.clip((rng.random(K)<.16)[k]*rng.uniform(.3,.8,n)+(rng.random(n)<.05)*.7,0,1)[:,None];c=c*(1-g)+np.array([.30,.27,.24])*g
    h=cards(Q,O,st['width']*rng.uniform(.75,1.2,n),c,(rng.random(1)<0)*1,tip=.5)
    s1=Q.shape[1];deep=np.linalg.norm(Q-P[:,None],axis=2)/(np.maximum(1e-4,np.linalg.norm(Q[:,-1]-P,axis=1))[:,None]);shade=np.repeat((.62+.62*np.clip(deep,0,1)).reshape(-1),2);h['c']=np.clip(h['c']*shade[:,None],.003,1);out.append(('scalp',h,1))
    if look['beard']:
        P,N=scatter(p,skin,beard,{'gabi':3000,'patoso':2600,'pirata':4600}[id]);lowf=smooth01(.01,-.03,P[:,2]-mouth[2]);F=np.concatenate([side(P)*.12*(1-lowf[:,None]),-.30+0*P[:,:1],-1+0*P[:,:1]],1)+rng.normal(0,.22,(len(P),3))
        L=({'gabi':.0075,'patoso':.0042,'pirata':.0030}[id]+{'gabi':.0060,'patoso':.0028,'pirata':.0012}[id]*lowf)*rng.uniform(.7,1.2,len(P));out.append(('beard',cards(lay(P,N,F,L,2 if id=='gabi' else 1,.42,.25),N,{'gabi':.0034,'patoso':.0026,'pirata':.0020}[id],col*{'gabi':1.15,'patoso':1.2,'pirata':1.1}[id],1,tip=.7),1))
        P,N=scatter(p,skin,moustache,{'gabi':520,'patoso':620,'pirata':2300}[id]);kx=np.clip(abs(P[:,:1])/cx,0,1);F=np.concatenate([side(P)*(.25+.75*kx),0*kx,-1.0+.15*kx],1)+rng.normal(0,.10,(len(P),3));out.append(('beard',cards(lay(P,N,F,({'pirata':.0118}.get(id,.0072))*rng.uniform(.7,1.15,len(P)),2 if id=='pirata' else 1,.34,.15),N,.0026,col*(.75 if id=='pirata' else 1.1),1,tip=.6),1))
    P,N=scatter(p,skin,brow,1500 if id=='pirata' else 1000);t=np.clip((abs(P[:,:1])-abs(E[0][0][0,0]))/.040,0,1);F=np.concatenate([side(P)*(.55+.6*t),0*t,.75-1.25*t],1)+rng.normal(0,.10,(len(P),3));out.append(('brow',cards(lay(P,N,F,.0078*rng.uniform(.7,1.15,len(P)),1,.20,.08,.0009),N,.0016,col*.8,1,tip=.5),1))
    for ids,up_ in((LID_R,1),(LID_L,1),(LOW_R,0),(LOW_L,0)):
        C=curve(p,ids,64 if up_ else 34);n=len(C);cen=C.mean(0);t=np.linspace(0,1,n);sg=np.sign(cen[0]);O=np.tile(np.array([0,-1.,0]),(n,1));L=(.0082 if up_ else .0045)*(.55+.45*np.sin(np.pi*np.clip(t*.85+.12,0,1)))*rng.uniform(.8,1.12,n)
        F=np.stack([sg*(-.35+1.05*t),-1+0*t,(.02 if up_ else -.45)+0*t],1)+rng.normal(0,.07,(n,3));F/=np.linalg.norm(F,axis=1,keepdims=True);C=C+np.array([0,-.0006,0]);s=np.linspace(0,1,4)
        Q=np.stack([C+L[:,None]*(F*x+np.array([0,0,(.55 if up_ else -.10)])*x*x) for x in s],1);out.append(('lash',cards(Q,np.tile(np.array([0,-.3,1.]),(n,1)),.00040 if up_ else .00026,(.010,.007,.006),-1,tip=.15,var=0),1))
    look['edges']=E;look['lids']=[curve(p,i,80) for i in(LID_R,LID_L,LOW_R,LOW_L)];return out,look
