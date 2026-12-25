"""Hair, beard, brows and lashes as narrow cards with painted strands."""
from dress import *
rng=np.random.default_rng(11)
STRIP=.036 # share of the atlas height kept for the strands
UP_R,LO_R=[107,66,105,63,70],[55,65,52,53,46]
UP_L,LO_L=[336,296,334,293,300],[285,295,282,283,276]
LID_R=[133,173,157,158,159,160,161,246,33];LID_L=[362,398,384,385,386,387,388,466,263]
LOW_R=[133,155,154,153,145,144,163,7,33];LOW_L=[362,382,381,380,374,373,390,249,263]
VARIANTS=8
def strip(w=2048,h=256):
    """Eight locks for the head and eight tufts for beard and brows, shared by
    the whole crew. Roots on the left; the last rows are solid."""
    g=np.random.default_rng(4);v=np.full((h,w),.5,'f4');a=np.zeros((h,w),'f4');half=int(h*.92/2);yy=np.arange(h)[:,None].astype('f4');W=w//VARIANTS;u=(np.arange(W)+.5)/W
    for q in range(VARIANTS):
        X=slice(q*W,(q+1)*W);vv,aa=v[:,X],a[:,X]
        for b,(n,first) in enumerate(((44,.50),(17,.62))):
            y0,y1=b*half+5.,(b+1)*half-5.;mid=(y0+y1)/2;tone=g.uniform(.72,1.12,5)
            for k in g.permutation(n):
                f=(k+.5+g.normal(0,.5))/n;c=y0+np.clip(f,.02,.98)*(y1-y0);edge=abs(f-.5)*2;pull=g.uniform(.1,.62) if b==0 else g.uniform(-.1,.2)
                wa=c+(mid-c)*u**1.4*pull+g.uniform(.6,4.2)*np.sin(u*g.uniform(1.5,5)+g.uniform(0,6.28))*np.minimum(1,u*2.5)
                if b==0 and g.random()<.16:wa=wa+g.normal(0,17)*u**2 # stray hair
                e=min(.985,g.uniform(first,1.05)-.18*edge*(b==0));r=(g.uniform(.75,1.55) if b==0 else g.uniform(1.6,2.5))*np.clip((e-u)/.45,0,1)**.55
                d=np.abs(yy-wa[None]);m=np.clip(r[None]-d+.5,0,1)*(r[None]>.05)*(u>.008)*((yy>=y0-3)&(yy<=y1+3));sh=g.uniform(.45,1.)*tone[int(f*4.99) if 0<=f<1 else 0]*(1.06-.38*np.clip(d/np.maximum(r[None],.3),0,1))
                vv[:]=vv*(1-m)+sh*m;aa[:]=np.maximum(aa,m)
    # the gaps take the tone of the nearest strand, for the smaller mip levels
    from scipy import ndimage as nd
    i=nd.distance_transform_edt(a<.5,return_distances=False,return_indices=True);v=np.where(a<.5,v[i[0],i[1]]*.8,v)
    k=int(h*.93);a[k:]=1;v[k:]=1;return np.clip(v,0,1),np.clip(a,0,1)
def cards(Q,O,width,colour,kind=0,tip=.55,var=.08,ulen=.975):
    """Q (m,seg+1,3) paths, O outward normals at the roots or along the path."""
    m,s=Q.shape[0],Q.shape[1]-1
    if O.ndim==2:O=np.repeat(O[:,None],s+1,1)
    T=np.gradient(Q,axis=1);T/=np.maximum(1e-9,np.linalg.norm(T,axis=2,keepdims=True));S=np.cross(O,T);S/=np.maximum(1e-9,np.linalg.norm(S,axis=2,keepdims=True));N=np.cross(T,S)
    N*=np.sign((N*O).sum(2,keepdims=True)+1e-9);t=np.linspace(0,1,s+1);w=np.reshape(width,(-1,1))*(1-(1-tip)*t**2)/2;C=np.broadcast_to(np.array(colour,float),(m,3))*(1+rng.normal(0,var,(m,1)));flip=rng.random(m)<.5
    V=np.stack([Q+S*w[...,None],Q-S*w[...,None]],2).reshape(-1,3);n=(N[:,:,None]*.45+O[:,:,None]*.75+S[:,:,None]*np.array([.30,-.30])[None,None,:,None]);n/=np.linalg.norm(n,axis=3,keepdims=True)
    c=np.repeat(np.repeat(C[:,None],s+1,1)[:,:,None],2,2).reshape(-1,3)
    if kind<0:uv=np.full((m,s+1,2,2),-1.)
    else:
        lo,hi=.5*kind+.004,.5*kind+.496;uv=np.zeros((m,s+1,2,2));uv[...,0]=((rng.integers(0,VARIANTS,m)[:,None]+.01+(ulen*t if np.ndim(ulen)==0 else np.asarray(ulen))[None])/VARIANTS)[...,None];uv[:,:,0,1]=np.where(flip,lo,hi)[:,None];uv[:,:,1,1]=np.where(flip,hi,lo)[:,None]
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
 # combed back with volume, over the top of the ears and long on the nape
 'sito':dict(col=(.021,.0115,.0075),az=(0,.30,.55,.78,.98,1.10),z=(.000,.004,.010,.004,-.016,-.040),count=4200,width=.0078),
 # short and black, with a thick moustache
 'nico':dict(col=(.019,.0125,.010),az=(0,.30,.55,.78,.98,1.10),z=(.004,.006,.010,.000,-.030,-.062),count=4200,width=.0080),
 # tight curls, long on the nape
 'wilmer':dict(col=(.020,.0130,.0095),az=(0,.30,.55,.78,.98,1.10),z=(.004,.006,.010,.002,-.022,-.046),count=5200,width=.0060),
 # hairline: height over the upper forehead landmark at several bearings
 'patoso':dict(col=(.092,.054,.036),az=(0,.30,.55,.78,.98,1.10),z=(.012,.017,.022,.002,-.034,-.066),count=3300,width=.0085),
 'infiesta':dict(col=(.205,.106,.052),az=(0,.30,.60,.85,1.05,1.18),z=(.026,.026,.022,.006,-.022,-.040),count=2300,width=.0105),
 'pirata':dict(col=(.082,.049,.033),az=(0,.30,.60,.85,1.05,1.18),z=(.02,.02,.016,.0,-.026,-.05),count=2500,width=.0062),
 # chestnut, gathered at the nape, with curly locks that work loose
 'bubba':dict(col=(.150,.088,.052),az=(0,.30,.60,.85,1.02,1.14),z=(.018,.018,.014,-.002,-.026,-.050),count=1900,width=.0115),
 # long and light brown with fairer locks, parted in the middle
 'sobrina':dict(col=(.235,.142,.070),az=(0,.30,.60,.85,1.05,1.18),z=(.012,.012,.010,.000,-.024,-.042),count=1500,width=.0200,long=dict(tip=.17,wave=(.0060,.105),fall=.030,part=.030,sides=.068,front=.040,fair=(.50,.355,.185),share=.33,brow=(.105,.066,.042))),
 # long, dark chestnut with waves from the jaw down and ends bleached by the sun
 'ventas':dict(col=(.086,.052,.034),az=(0,.30,.60,.85,1.05,1.18),z=(.012,.012,.010,.000,-.024,-.042),count=820,width=.0300,long=dict(taper=.58,end=.99,spread=.034,backw=.095,tip=.225,wave=(.0050,.125),swell=(.011,.21),tips=True,fall=.040,part=.030,back=0,sides=.070,front=.040,fair=(.25,.155,.09),share=.45,brow=(.040,.025,.018))),
 'gabi':dict(col=(.050,.031,.023),az=(0,.30,.60,.85,1.02,1.14),z=(.006,.006,.004,-.006,-.020,-.046),count=1700,width=.0075)}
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
        if id=='bubba':return 0
        ax=abs(x[0]);low=np.interp(ax,[0,cx,cx+.010],[mouth[2]+.004,cornerL[2]-.001,cornerL[2]-.010]);hi=nose[2]-.0015-.30*max(0,ax-.004)
        return 0 if x[1]>cornerL[1]+.014 or lip(x) or not low-.002<x[2]<hi or ax>cx+(.007 if id in('sito','nico') else .010 if id!='patoso' else .003) else float(np.clip((hi-x[2])/.004,0,1))*(1 if ax>.003 else .85 if id in('sito','nico') else .55)
    def beard(x,n):
        if id=='bubba':return 0
        ax=abs(x[0])
        if x[1]>earj[1]+.004 or n[2]>.75 or lip(x) or ear.query(x)[0]<.0:return 0
        t=np.clip((x[1]-cornerL[1])/(earj[1]-.012-cornerL[1]),0,1);line=lerp(cornerL[2]+.004,eye[2]-.012,t**1.25);low=lerp(chin[2]-.010,chin[2]+.016,t)
        if not low<x[2]<line:return 0
        if id in('sito','nico','wilmer'):return .30*min(1,(line-x[2])/.020)*min(1,(x[2]-low)/.012) # a day without shaving
        if id=='infiesta':return .46*min(1,(line-x[2])/.020)*min(1,(x[2]-low)/.012)
        s=min(1,(line-x[2])/.014)*min(1,(x[2]-low)/.012)
        if ax<cx-.004 and mouth[2]-.016<x[2]<mouth[2] and ax>.007:s*=.45
        if id=='patoso':s*=1. if ax<.030 and x[2]<mouth[2]+.002 else .36
        return s
    look=dict(brow=brow,beard=beard,moustache=moustache,scalp=scalp);long='long' in st;lg=st.get('long',{}) # hair that reaches the chest, and how it is cut and combed
    if p.P.get('mujer'):look.update(beard=None,moustache=lambda x,n:0)
    side=lambda P:np.sign(P[:,:1]+1e-9)
    def lay(P,N,F,L,seg,lift,curl=0,rise=-.0004):
        F=F-N*(F*N).sum(1,keepdims=True)+N*lift;F/=np.linalg.norm(F,axis=1,keepdims=True);S=np.cross(N,F);t=np.linspace(0,1,seg+1);b=rng.normal(0,curl,len(P))
        return np.stack([P+N*rise+np.reshape(L,(-1,1))*(F*x-N*(lift*.55*x*x)+S*(b*x*x)[:,None]) for x in t],1)
    # scalp hair: a direction field combed per person, then gravity and curl
    keep=(lambda x,n:scalp(x,n)*(0 if not opening(x,H,.03) and math.atan2(x[2]-H.c[2],math.hypot(x[0]-H.c[0],x[1]-H.c[1]))>brim(math.atan2(x[0],-(x[1]-H.c[1])))+.04 else 1)) if id=='gabi' else (lambda x,n:scalp(x,n)*(math.atan2(x[2]-H.c[2],math.hypot(x[0]-H.c[0],x[1]-H.c[1]))<brim(math.atan2(x[0],-(x[1]-H.c[1])))-math.radians(9))) if id in('pirata','infiesta','bubba') else scalp
    P,N=scatter(p,skin,keep,st['count']);n=len(P);d=P-H.c;az=np.arctan2(d[:,0],-d[:,1]);el=np.arctan2(d[:,2],np.hypot(d[:,0],d[:,1]));up=smooth01(.25,.95,el);front=np.clip(np.cos(az),0,1);radial=np.stack([np.sin(az),-np.cos(az),0*az],1)
    K=150;ctr=P[rng.choice(n,K,replace=False)];k=((P[:,None]-ctr[None])**2).sum(2).argmin(1);tw=rng.normal(0,1,(K,3));tone=rng.normal(0,.10,K);ph=rng.uniform(0,6.28,K)
    down=np.array([0,0,-1.]);back=np.array([0,1.,0]);J=lambda s:rng.normal(0,s,(n,3))
    if id=='gabi':
        F=down*((1-up)*(1-front)**.5)[:,None]+back*(.55+.6*up+.8*front)[:,None]+np.array([0,0,.9])*(front*(1-up))[:,None]+np.array([.35,0,0])*up[:,None];Q=lay(P,N,F+J(.12),.014+.006*rng.uniform(0,1,n)+.012*up,3,.16,.12)
    else:
        if id in('patoso','nico'): # short, brushed up and back with a slight side sweep
            seg=4;L=(.027+.030*up+.008*up*front)*rng.uniform(.8,1.15,n);v=back*(.75*up+.45*(1-up)+.45*front)[:,None]+np.array([0,0,.75])*(front*(1-up))[:,None]+down*((1-up)*(1-front)**.6)[:,None]*1.05+np.array([.22,0,.0])*up[:,None]+N*(.14+.34*front+.06*up)[:,None]+tw[k]*.13+J(.06);fall=.20;amp,wl=.0022,.045;gap=.0040;hug=.30
        elif id=='sito': # a wave off the forehead that falls behind the ears
            seg=7;nape=np.clip(-np.cos(az),0,1);L=(.052+.040*up+.020*nape+.016*front*(1-up))*rng.uniform(.8,1.12,n);v=back*(.85*up+.55*(1-up)+.55*front)[:,None]+np.array([0,0,.95])*(front*(1-.55*up))[:,None]+down*((1-up)*(1-front)**.6)[:,None]*1.15+np.array([.26,0,0])*(up*front)[:,None]+N*(.18+1.05*front*(1-.5*up)+.16*up)[:,None]+tw[k]*.12+J(.05);fall=.30;amp,wl=.0030,.075;gap=.0062;hug=.05
        elif id=='pirata': # tight curls that swell out below the bandana
            seg=8;L=(.050+.018*rng.uniform(0,1,n))*rng.uniform(.75,1.15,n);v=N*.85+radial*.35+down*.55+back*.25+tw[k]*.42+J(.06);fall=.34;amp,wl=.0066,.030;gap=.0045;hug=.0
        elif id=='wilmer': # springy curls, higher on the crown
            seg=8;nape=np.clip(-np.cos(az),0,1);L=(.040+.016*up+.026*nape)*rng.uniform(.7,1.15,n);v=N*.95+radial*.25+back*.20+down*(.25+.55*nape)[:,None]+tw[k]*.40+J(.06);fall=.22;amp,wl=.0058,.026;gap=.0045;hug=.0
        elif id=='bubba': # combed back over the skull and gathered low on the nape; a few locks at the temples work loose in curls
            seg=10;knot=H.c+np.array([0,.088,-.070]);loose=((rng.random(K)<.30)[k])&(front>.15)&(up<.75)&(abs(az)>.5);reach=np.linalg.norm(knot-P,axis=1);L=np.where(loose,.115,reach*1.22+.035)*rng.uniform(.92,1.08,n)
            v=np.where(loose[:,None],down+radial*.35+N*.25+tw[k]*.45,(knot-P)/reach[:,None]+N*.35+tw[k]*.06)+J(.04);fall=np.where(loose,.40,.0)[:,None];amp,wl=np.where(loose,.0042,.0016)[:,None],np.where(loose,.048,.070);gap=.0062;hug=.85
        elif long: # parted in the middle, over the skull and down in locks to the chest
            seg=12;neckz=p.J['neck'][2];tipz=neckz-lg.get('tip',.17);L=np.maximum(.10,(P[:,2]-tipz)*1.02+.075*up+.015)*rng.uniform(.84,1.06,n);sgn=np.where(np.abs(P[:,:1])<.003,rng.choice([-1.,1.],(n,1)),side(P))
            sw='swell' in lg;P=P-np.concatenate([sgn,0*sgn,0*sgn],1)*lg.get('part',0)*((np.maximum(up,.6*front) if sw else up)*smooth01(.028 if sw else .022,.0,np.abs(P[:,0])))[:,None];WAVE=np.zeros((n,seg+1)) # the roots by the parting start across it, and cover the skin
            v=np.concatenate([sgn,0*sgn,0*sgn],1)*(1.1*up)[:,None]+back*(.18+.30*up*(1-front))[:,None]+down*(1-up)[:,None]+tw[k]*.07+J(.03);fall=.42;amp,wl=lg.get('wave',(.0060,.105));v=v+(np.concatenate([sgn,0*sgn,0*sgn],1)*.9+back*.55)*(sw*front*(1-up))[:,None];gap=.0055 if sw else .0075;hug=1.;fb=np.where(np.abs(az)<1.15,-1.,1.);k=((P[:,None]+sgn[:,None]*np.array([1.,0,0])-(ctr+np.sign(ctr[:,:1])*np.array([1.,0,0]))[None])**2).sum(2).argmin(1) # no lock gathers hair from both sides of the parting
        else: # loose waves that tumble over the band
            seg=7;nape=np.clip(-np.cos(az),0,1);L=(.052+.020*nape)*rng.uniform(.62,1.15,n);v=N*.30+back*(.50*(1-nape))[:,None]+down+tw[k]*.24+J(.05);fall=.55;amp,wl=.0058,.052;gap=.0055;hug=.0
        ff=0*up[:,None];v=v+ff*(back*.55+np.array([0,0,.12])+np.array([.25,0,0]));v/=np.linalg.norm(v,axis=1,keepdims=True);q=P-N*.0008;path=[q-v*(.007*~loose)[:,None] if id=='bubba' else q.copy()];step=(L/seg)[:,None] # her combed locks start a little before the hairline, so no skin shows at the parting
        a1=np.cross(v,radial+1e-3);a1/=np.linalg.norm(a1,axis=1,keepdims=True)
        for i in range(seg):
            t=(i+1)/seg;v=v+down*fall*(.4+t)*(1-.45*ff);
            if id=='bubba':to=knot-q;to/=np.maximum(1e-6,np.linalg.norm(to,axis=1,keepdims=True));v=np.where(loose[:,None],v,v*.5+to*.5) # every lock heads for the knot
            if long:v=v+back*(.5*smooth01(H.c[1]-.02,H.c[1]-.07,q[:,1])*smooth01(chin[2]-.02,chin[2]+.02,q[:,2]))[:,None] # off the face
            if long: # nor does it pile on the shoulders: the front locks go to the chest, the rest down the back
                lw=smooth01(chin[2]+.01,chin[2]-.05,q[:,2]);over=lw*smooth01(neckz-.10,neckz-.04,q[:,2]);v=v+np.c_[-np.sign(q[:,0])*.25*smooth01(.09,.13,abs(q[:,0])),fb*.55*smooth01(.045,.09,abs(q[:,0])),0*lw]*over[:,None]
                v=v+(down-v)*(.5*smooth01(neckz-.03,neckz-.09,q[:,2]))[:,None] # past the shoulders it only hangs
            near=[tree.find_nearest(Vector(x)) for x in q];b=np.array([h[0] for h in near]);nn=np.array([h[1] for h in near]);v=v-nn*(np.maximum(0,(v*nn).sum(1,keepdims=True))*(hug*smooth01(eye[2]-.015,eye[2]+.03,q[:,2])[:,None] if long else hug));v/=np.linalg.norm(v,axis=1,keepdims=True);q=q+v*step
            if long:q[:,0]+=sgn[:,0]*np.maximum(0,.042-abs(q[:,0]))*lw*(q[:,1]<H.c[1]+.01) # in front, the locks frame the neck and do not cross it
            c=np.zeros((K,3));w=np.zeros(K);np.add.at(c,k,q);np.add.at(w,k,1);c/=np.maximum(1,w)[:,None];q=q+(c[k]-q)*(.09 if id in('patoso','nico') else .15)*t
            near=[tree.find_nearest(Vector(x)) for x in q];b=np.array([h[0] for h in near]);nn=np.array([h[1] for h in near]);g=((q-b)*nn).sum(1);need=gap*(.5+.8*t)*(1+.9*((np.arange(n)%5)/5))+(.022*smooth01(neckz+.02,neckz-.04,q[:,2]) if long else 0);q=q+nn*np.maximum(0,need-g)[:,None]
            if id=='infiesta':q=q-nn*(np.maximum(0,g-.030)*.65)[:,None]
            a=ph[k]+(i+1)*(L/seg)/wl*6.28;a2=np.cross(v,a1);path.append(q+(a1*np.sin(a)[:,None]+a2*np.cos(a)[:,None])*amp*min(1,1.6*t))
        Q=np.stack(path,1)
        if long and 'fall' in lg:
            # Below the chin nothing is left to chance: each lock takes a lane, in front of
            # its shoulder or down the back, and hangs along the clothes to the level of its ends.
            S_=Q.shape[1];zc=chin[2]+.012;lane_=rng.uniform(0,1,n)**.8;lay_=(np.arange(n)%5)/5;endz=tipz+rng.normal(0,lg['fall'],K)[k]+rng.normal(0,.010,n);coat=bpy.data.objects.get('jacket');tj=bvh(coat) if coat else None
            def fy(x,z,d): # the outermost of skin and jacket, seen from the front (d 1) or from behind
                o=[h_[0][1]-d*g_ for t_,g_ in((tree,.016),(tj,.006)) if t_ for h_ in[t_.ray_cast(Vector((x,-d,z)),Vector((0,d,0)),1.)] if h_[0] is not None];return (min(o) if d>0 else max(o)) if o else None
            for i_ in range(n):
                b_=np.nonzero(Q[i_,:,2]<zc)[0]
                j=b_[0] if len(b_) else S_-1
                if j<1 or Q[i_,j,2]<=endz[i_]:
                    if sw and j>=1:Q[i_]=Q[i_,0] # a lock with no lane would stick out straight at the neck: it is left out
                    continue
                h_=4 if sw else S_-S_//2-1;u_=np.linspace(0,j,h_+1);Q[i_,:h_+1]=np.stack([np.interp(u_,np.arange(S_),Q[i_,:,a_]) for a_ in range(3)],1);j=h_ # half of the points for the head, half for the fall
                if sw: # beside the face on the way down, never across it
                    hd=Q[i_,:j+1];wv_=.074*smooth01(P[i_,2]-.012,eye[2]+.012,hd[:,2]);mk_=(hd[:,1]<H.c[1]+.03)&(np.abs(hd[:,0])<wv_);hd[:,0]=np.where(mk_,sgn[i_,0]*wv_,hd[:,0])
                    if P[i_,1]<H.c[1]+.025: # the front hair comes down before the ear, along the cheek, so it need not cross under the jaw to reach the chest
                        f_=smooth01(eye[2]+.01,chin[2]+.01,hd[:,2]);hd[:,1]=np.minimum(hd[:,1],hd[:,1]+(H.c[1]-.045-hd[:,1])*f_);hd[:,0]=np.where(f_>0,sgn[i_,0]*np.maximum(np.abs(hd[:,0]),.074+.005*f_),hd[:,0])
                p0=Q[i_,j].copy();m_=S_-j;t_=np.linspace(0,1,m_);z_=p0[2]+(endz[i_]-p0[2])*t_;fr=p0[1]<H.c[1]+lg.get('front',.015) and (not sw or P[i_,1]<H.c[1]+.025);s_=sgn[i_,0];d_=1 if fr else -1
                lane=s_*(lg['sides']+lg.get('spread',.062)*lane_[i_]) if fr else float(np.clip(p0[0]*1.2,-lg.get('backw',.125),lg.get('backw',.125)));x_=p0[0]+(lane-p0[0])*smooth01(0,.45,t_);y_=p0[1]
                if sw and fr and abs(p0[0])<abs(lane):x_=p0[0]+(lane-p0[0])*smooth01(0,.15,t_)
                a_=ph[k[i_]]+(p0[2]-z_)/wl*6.28;g_=smooth01(0,.3,t_);am_=amp
                if sw:am_,wl_=lg['swell'];a_=(1.3 if s_>0 else 4.1)*fr+.5*np.sin(ph[k[i_]])+lane*9+(p0[2]-z_)/wl_*6.28;g_=smooth01(0,.25,t_)*(.55+.45*t_);WAVE[i_,j:]=np.cos(a_)*g_
                for u_ in range(m_):
                    w_=fy(float(x_[u_]),float(z_[u_]),d_)
                    if w_ is not None:y_=y_+np.clip(w_-d_*.012*lay_[i_]-y_,-.030,.030)
                    Q[i_,j+u_]=(x_[u_]+am_*np.sin(a_[u_])*g_[u_],y_-d_*am_*.5*(1+np.cos(a_[u_]))*g_[u_],z_[u_])
                if sw and fr: # no kink where the hair of the head hands over to the fall
                    for _ in range(2):Q[i_,j-2:j+2,:2]=(Q[i_,j-3:j+1,:2]+2*Q[i_,j-2:j+2,:2]+Q[i_,j-1:j+3,:2])/4
    O=Q-(H.c+np.array([0,0,-.01]));O/=np.linalg.norm(O,axis=2,keepdims=True);O=O*.7+N[:,None]*.5;c=col*(1+tone[k])[:,None]
    if long: # below the head the locks face outwards from the neck; some are fairer
        R_=Q-np.array([0,H.c[1]+.01,0]);R_[...,2]=0;R_/=np.maximum(1e-9,np.linalg.norm(R_,axis=2,keepdims=True));w_=smooth01(H.c[2]-.02,H.c[2]-.10,Q[...,2])[...,None];O=O*(1-w_)+R_*w_
        g=((rng.random(K)<lg.get('share',.33))*rng.uniform(.45,1.,K))[k][:,None];g_long=g;c=c if 'tips' in lg else c*(1-g)+np.array(lg.get('fair',(.50,.355,.185)))*(1+tone[k])[:,None]*g
    if id=='pirata':g=np.clip((rng.random(K)<.16)[k]*rng.uniform(.3,.8,n)+(rng.random(n)<.05)*.7,0,1)[:,None];c=c*(1-g)+np.array([.30,.27,.24])*g
    if long: # no lock may end up across the throat
        ok=~((abs(Q[...,0])<.056)&(Q[...,1]<H.c[1]+.01)&(Q[...,2]<chin[2]+.005)&(Q[...,2]>neckz-.07)).any(1);Q,O,c,P,g_long,WAVE=Q[ok],O[ok],c[ok],P[ok],g_long[ok],WAVE[ok];n=len(Q)
    h=cards(Q,O,st['width']*rng.uniform(.75,1.2,n)*(np.where(loose,.55,1) if id=='bubba' else 1),c,1 if long or id=='bubba' else 0,tip=lg.get('taper',.85) if long else .85,**(dict(var=.03) if long and 'tips' in lg else {}),ulen=np.array([0,.2,.4,.6,.4,.2,.4,.6,.4,.2,.4,.6,lg.get('end',.8)]) if long else .60 if id=='bubba' else .975) # a painted lock is a hand long: long hair runs it back and forth, and ends before it thins out
    s1=Q.shape[1];deep=np.linalg.norm(Q-P[:,None],axis=2)/(np.maximum(1e-4,np.linalg.norm(Q[:,-1]-P,axis=1))[:,None]);shade=np.repeat(((.40+1.0*np.clip(deep,0,1)) if id=='sito' else (.62+.62*np.clip(deep,0,1))).reshape(-1),2);h['c']=np.clip(h['c']*shade[:,None],.003,1)
    if long:h['c']=h['c']*np.repeat(np.tile(.62+.50*smooth01(.0,.45,np.linspace(0,1,s1)),n),2)[:,None] # darker at the root, bleached along the length
    if long and 'tips' in lg:G_=np.repeat((g_long*smooth01(.35,.95,np.linspace(0,1,s1))[None]).reshape(-1),2)[:,None];h['c']=np.clip((h['c']*(1-G_)+np.array(lg.get('fair'))*G_)*(1+.22*np.repeat(WAVE.reshape(-1),2))[:,None],.003,1) # one colour, with the ends bleached and the waves catching the light
    if long and lg.get('back',1.7): # one lock in four is doubled underneath, whole and darker: the mass the painted strands lie on
        u_=np.arange(n)%4==0;On=O[u_]/np.maximum(1e-9,np.linalg.norm(O[u_],axis=2,keepdims=True));h0=s1//2-1;b_=cards((Q[u_]-On*.005)[:,h0:],O[u_][:,h0:],st['width']*lg.get('back',1.7),c[u_]*.60,-1,tip=.35);out.append(('scalp',b_,1)) # only where it hangs: on the skull the skin is painted
    out.append(('scalp',h,1))
    if id not in('infiesta','sito','nico','wilmer','sobrina','ventas','bubba'):
        hard=(lambda x,n:beard(x,n)*(beard(x,n)>.37)) if id=='patoso' else beard;P,N=scatter(p,skin,hard,{'gabi':3000,'patoso':1100,'pirata':4600}[id]);lowf=smooth01(.01,-.03,P[:,2]-mouth[2]);F=np.concatenate([side(P)*.12*(1-lowf[:,None]),-.30+0*P[:,:1],-1+0*P[:,:1]],1)+rng.normal(0,.22,(len(P),3))
        L=({'gabi':.0075,'patoso':.0042,'pirata':.0030}[id]+{'gabi':.0060,'patoso':.0028,'pirata':.0012}[id]*lowf)*rng.uniform(.7,1.2,len(P));out.append(('beard',cards(lay(P,N,F,L,2 if id=='gabi' else 1,.42,.25),N,{'gabi':.0034,'patoso':.0026,'pirata':.0020}[id],col*{'gabi':1.15,'patoso':1.2,'pirata':1.1}[id],1,tip=.7),1))
    if id not in('infiesta','sobrina','ventas','bubba'):
        P,N=scatter(p,skin,moustache,{'sito':2600,'nico':2900,'wilmer':420,'gabi':520,'patoso':620,'pirata':2300}[id]);kx=np.clip(abs(P[:,:1])/cx,0,1);F=np.concatenate([side(P)*(.25+.75*kx),0*kx,-1.0+.15*kx],1)+rng.normal(0,.10,(len(P),3));out.append(('beard',cards(lay(P,N,F,({'pirata':.0118,'sito':.0076}.get(id,.0072))*rng.uniform(.7,1.15,len(P)),2 if id in('pirata','sito','nico') else 1,.34,.15),N,.0017 if id in('sito','nico') else .0020 if id=='wilmer' else .0026,col*(.75 if id=='pirata' else 1.1),1,tip=.6),1))
    P,N=scatter(p,skin,brow,1500 if id in('pirata','sito','nico','wilmer') else 360 if long else 620);t=np.clip((abs(P[:,:1])-abs(E[0][0][0,0]))/.040,0,1);F=np.concatenate([side(P)*(.55+.6*t),0*t,.75-1.25*t],1)+rng.normal(0,.10,(len(P),3));out.append(('brow',cards(lay(P,N,F,.0078*rng.uniform(.7,1.15,len(P)),1,.20,.08,.0004),N,.0011,np.array(lg.get('brow',(.105,.066,.042))) if long else col*(1.25 if id!='infiesta' else .9),1,tip=.4),1))
    for ids,up_ in((LID_R,1),(LID_L,1),(LOW_R,0),(LOW_L,0)):
        C=curve(p,ids,64 if up_ else 34);n=len(C);cen=C.mean(0);t=np.linspace(0,1,n);sg=np.sign(cen[0]);O=np.tile(np.array([0,-1.,0]),(n,1));L=(.0082 if up_ else .0045)*(.55+.45*np.sin(np.pi*np.clip(t*.85+.12,0,1)))*rng.uniform(.8,1.12,n)
        F=np.stack([sg*(-.35+1.05*t),-1+0*t,(.02 if up_ else -.45)+0*t],1)+rng.normal(0,.07,(n,3));F/=np.linalg.norm(F,axis=1,keepdims=True);C=C+np.array([0,-.0006,0]);s=np.linspace(0,1,4)
        Q=np.stack([C+L[:,None]*(F*x+np.array([0,0,(.55 if up_ else -.10)])*x*x) for x in s],1);out.append(('lash',cards(Q,np.tile(np.array([0,-.3,1.]),(n,1)),.00040 if up_ else .00026,(.010,.007,.006),-1,tip=.15,var=0),1))
    look['edges']=E;look['lids']=[curve(p,i,80) for i in(LID_R,LID_L,LOW_R,LOW_L)];return out,look
