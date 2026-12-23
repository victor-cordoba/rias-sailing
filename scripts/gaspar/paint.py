"""Colour, relief and roughness per texel, and the packed mesh."""
import json,os,pickle,struct
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
from kit import *
hexa=lambda h:np.array([h>>16&255,h>>8&255,h&255])/255.
mix=lambda a,b,t:a+(b-a)*np.asarray(t)[...,None]
rng=np.random.default_rng(11)
def grain(n,s=0):return np.random.default_rng(s).random(n)-.5
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FACE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/fonts/BarlowCondensed-ExtraBold.ttf')
def letters(text,w,h,x,y,font=FACE,wide=1.,gap=0):
    """Coverage of a word centred in a box of w x h metres, soft at the rim."""
    k=6000;f=ImageFont.truetype(font,int(h*k*1.42));L=[f.getbbox(c) for c in text];W=sum(b[2]-b[0] for b in L)+int(gap*k)*(len(text)-1);top=min(b[1] for b in L);H=max(b[3] for b in L)-top
    im=Image.new('L',(W,H));d=ImageDraw.Draw(im);q=0
    for c,b in zip(text,L):d.text((q-b[0],-top),c,font=f,fill=255);q+=b[2]-b[0]+int(gap*k)
    a=np.array(im.resize((int(w*k),int(h*k)),Image.LANCZOS))/255.;a=np.pad(nd.gaussian_filter(np.pad(a,20),2.2),4)
    return nd.map_coordinates(a,[(-y+h/2)*k+24,(x+w/2)*k+24],order=1,cval=0)
def star(x,y,r):
    """Signed distance to a five-pointed star, point up."""
    a=np.arctan2(x,y);s=2*np.pi/5;a=np.abs((a+s/2)%s-s/2);q=np.hypot(x,y);px,py=q*np.sin(a),q*np.cos(a);i=.40*r
    A=np.array([0,r]);B=np.array([i*np.sin(s/2),i*np.cos(s/2)]);e=B-A;n=np.array([-e[1],e[0]])/np.hypot(*e);n=n*np.sign(n[1]);return (px-A[0])*n[0]+(py-A[1])*n[1]
def hide(P,N):
    X=np.abs(P[:,0]);x,y,z=P.T;S=np.stack([X,y,z],1);up=N[:,1];c=np.clip((y-.0)/.29,-1,1);J=unjaw(S);n=len(P)
    big=fbm(P,3.2,3,2);mid=fbm(P,11,3,5);fine=fbm(P,48,3,8);long=fbm(P*[1,1,.22],30,3,31)
    back,flank,belly=hexa(0x424143),hexa(0x716a65),hexa(0xa09388)
    k=c+.16*big+.09*mid;C=mix(np.broadcast_to(flank,(n,3)),back,smooth(k,.12,.88));C=mix(C,belly,(1-smooth(k,-.85,-.18))*(1-.35*smooth(z,.1,.8)))
    # Pale blaze from the eye to the flipper and a dark patch round the eye.
    C=mix(C,belly,.35*np.exp(-((y+.08-.35*(z+.7))/.05)**2)*smooth(z,-.86,-.74)*(1-smooth(z,-.42,-.3)));e=S-EYE;E=np.linalg.norm(e*[.4,1.2,.75],axis=1);C=mix(C,hexa(0x3c3836),.75*(1-smooth(E+.01*mid,.018,.052)))
    fins_=smooth(X,.255,.31)*smooth(-y,.09,.15);C=mix(C,back*.93,np.maximum(.8*fins_,.75*smooth(z,.95,1.2)));C=mix(C,back*.9,.8*smooth(y,.33,.42))
    # Worn, warm skin on both tips and lips.
    tip=np.maximum(smooth(-z,1.255,1.345)*(y>-.10),smooth(-J[:,2],1.27,1.36)*(J[:,1]<-.05));C=mix(C,hexa(0xb48a76),np.clip(tip*(.72+.5*mid),0,.85))
    C=C*(1+.17*mid+.10*fine+.12*long+.05*grain(n,1))[:,None];C=mix(C,hexa(0x9a7d6c),np.clip(.5*fbm(P,7,3,61)-.03,0,.3)*(1-smooth(c,.2,.8)))
    fold=folds(S);C=C*(1-np.clip(-fold/.011,0,1)*.42)[:,None]
    H=.00045*fine+.0011*mid+.00010*grain(n,3)+.0006*long;R=.36+.10*mid+.07*fine
    # Fine creases: rings under the throat, crow's feet, and folds across the gape.
    throat=(1-smooth(y,-.12,.02))*smooth(z,-1.12,-.98)*(1-smooth(z,-.52,-.36));w=z+.018*noise(P,9,4)+.006*noise(P,30,6);r=np.abs(np.sin(w*150))**7;H-=.0010*throat*r*(.5+.5*noise(P,8,12));C*=(1-.10*throat*r)[:,None]
    a=np.arctan2(e[:,1],e[:,2]);d=np.hypot((e[:,1]-.10*np.abs(e[:,2]))*1.3,e[:,2]*np.where(e[:,2]>0,.62,.74))+.006*noise(P,26,41);lid=(.35+.65*smooth(np.abs(np.sin(a*.5+.9)+.5*noise(P,20,44)),.15,.6))*np.exp(-((d-.030-.003*mid)/.0028)**2)+.6*np.exp(-((d-.043-.004*mid)/.003)**2)+.3*np.exp(-((d-.060-.006*mid)/.0035)**2)
    lid*=smooth(X,.12,.16);H-=.0016*lid;C*=(1-.30*lid)[:,None]
    m=np.hypot(z+.9,(y+.05)*.85)+.008*mid;ck=np.abs(np.sin(m*130))**6*smooth(z,-.92,-.86)*(1-smooth(m,.10,.19))*smooth(X,.1,.16);H-=.0012*ck;C*=(1-.16*ck)[:,None]
    # Rake marks and nicks.
    g=np.random.default_rng(5)
    for i in range(46):
        o=np.array([g.uniform(-.25,.25),g.uniform(-.2,.3),g.uniform(-1.1,1.0)]);t=np.array([0,g.uniform(-.7,.7),g.uniform(-1,1)]);t/=np.linalg.norm(t);l=g.uniform(.03,.13);v=np.array([0,-t[2],t[1]]);q=P-o;near=(np.abs(q@t)<l)&(q[:,0]*np.sign(o[0])>-.1)&(np.sign(x)==np.sign(o[0]))
        if not near.any():continue
        q=q[near];u=q@v+.12*(q@t)**2/l
        for j in range(int(g.integers(1,5))):
            s=np.exp(-((u-j*.010)/.0013)**2)*np.sqrt(np.clip(1-(q@t/l)**2,0,1));H[near]-=.0005*s;C[near]=mix(C[near],hexa(0xb9b2ab),.42*s*g.uniform(.4,1))
    # Mouth: gums, palate and tongue.
    lip=lipline(X,z);il=lipline(X,J[:,2]);inside=(z<-.88)&(y<lip+.03)&(J[:,1]>il-.036)
    wall=beak.f(np.clip(z,-1.354,-.98))[:,2];wj=chin.f(np.clip(J[:,2],-1.372,-.88))[:,2];rel=np.where(J[:,1]>il+.02,X/np.maximum(wall,.02),X/np.maximum(wj,.02));facing=np.where(J[:,1]>il+.02,-N[:,1],N[:,1]*np.cos(GAPE)-N[:,2]*np.sin(GAPE)*-1)
    fl=inside*smooth(facing,.05,.45)*(1-smooth(rel+.05*mid,.80,.93));deep=inside*smooth(z,-1.12,-.96)*(1-smooth(X,.14,.18));fl=np.maximum(fl,deep*smooth(facing,-.6,.2))
    C=mix(C,hexa(0xc98b84)*(1+.12*mid+.08*fine)[:,None],fl);C*=(1-.55*fl*smooth(z,-1.08,-.93))[:,None]
    tg=(np.abs(ellipsoid(J,(0,-.1,-1.1),(.06,.026,.18)))<.008)*fl*smooth(J[:,1],-.105,-.09);C=mix(C,hexa(0xd99a96)*(1+.10*fine)[:,None],.85*tg);H+=tg*(.0006*fine-.0015*np.exp(-(X/.004)**2));R=R*(1-fl)+(.46+.08*mid)*fl
    # Eyeball.
    eb=smooth(-(np.linalg.norm(e-[.004,0,0],axis=1)-.0225),-.0014,-.0002);C=mix(C,hexa(0x140d0a),eb);ir=np.hypot(e[:,1],e[:,2]);C=mix(C,hexa(0x4a2e1c),eb*np.exp(-((ir-.0085)/.003)**2)*.8);R=R*(1-eb)+.05*eb;H=H*(1-eb)
    # Water: beads that sit on the skin and run-off that leaves it glossier.
    run=smooth(fbm(P*[1,1,.12],22,3,71),.12,.42);R-=.15*run;C*=(1-.09*run)[:,None]
    cell=.017;q=P/cell;i0=np.floor(q);bead=np.zeros(n)
    for dx in(-1,0,1):
        for dy in(-1,0,1):
            for dz in(-1,0,1):
                i=i0+[dx,dy,dz];h=np.abs(np.sin(i@np.array([12.9898,78.233,37.719]))*43758.5453)%1;h2=(h*917.3)%1;h3=(h*331.7)%1;ok=h<.30;ctr=(i+np.stack([h2,h3,(h*77.7)%1],1))*cell;ra=.0016+.0030*h2**2;d=np.linalg.norm(P-ctr,axis=1);bead=np.maximum(bead,ok*np.sqrt(np.clip(1-(d/ra)**2,0,1))*ra)
    bead*=(1-fl)*(1-eb);H+=.62*bead;b=smooth(bead,.0002,.0009);R=R*(1-b)+.07*b;C*=(1-.10*b)[:,None]
    return C,H,np.clip(R,.05,.75)
def cloth(P,N,U,k,seam=True):
    n=len(P);mid=fbm(P,9,3,5);fine=fbm(P,60,3,8);C=np.broadcast_to(hexa(0x4d4c30),(n,3))*(1+.20*mid+.10*fine+.05*grain(n,4))[:,None]
    a,v=2*np.pi*U[:,0],U[:,1];weave=.5*np.sin((P[:,0]*.8+P[:,1])*2600)+.5*np.sin((P[:,2]-P[:,1]*.6)*2600)
    crease=fbm(P*[1,1.7,1],22,3,14);H=.00011*weave+.0011*np.abs(crease)**1.0*(1 if k=='crown' else .35)+.0002*fine;R=np.full(n,.93)-.05*mid
    worn=np.zeros(n)
    if k=='crown':
        arc=lambda c:(np.abs((a-c+np.pi)%(2*np.pi)-np.pi))*.2*np.cos(np.clip(v,0,.97)*np.pi/2)**.62
        for c in np.array([0,1,2,3,4,5])*np.pi/3+np.pi/6+np.pi/6*0:
            if abs(c-np.pi)<.1:continue
            d=arc(c);H+=.0016*np.exp(-(d/.0045)**2)-.0021*np.exp(-(d/.0011)**2);worn+=np.exp(-((d-.005)/.002)**2)
            for o in(.007,):st=np.exp(-((d-o)/.0009)**2)*(np.sin(P[:,1]*1500+P[:,2]*900)>-.2);H+=.0005*st;C=mix(C,hexa(0x6f6c4a),.55*st)
        band=v*.19;H-=.0020*np.exp(-((band-.026)/.0012)**2);worn+=.8*np.exp(-((band-.030)/.0025)**2)
        for o in(.021,.006):st=np.exp(-((band-o)/.0008)**2)*(np.sin(a*330)>-.2);H+=.0005*st;C=mix(C,hexa(0x6f6c4a),.5*st)
        for c in(np.pi/3*.98,np.pi/3*1.98,np.pi*4/3*1.0,np.pi*5/3*1.0):
            q=np.hypot(((a-c+np.pi/6*0+np.pi)%(2*np.pi)-np.pi)*.12,(v-.62)*.2);H+=.0011*np.exp(-((q-.0068)/.0018)**2);C=mix(C,hexa(0x14140d),1-smooth(q,.0028,.0042));C=mix(C,hexa(0x66633f),.5*np.exp(-((q-.0068)/.002)**2))
        # Front badge: red star over cream letters, satin stitch.
        sx=-(P[:,0]);front=smooth(-P[:,2]-.885,.05,.12);h0=np.interp(0,[0],[0]);y=P[:,1];sy=y-.312;X=sx
        disc=np.hypot(X,(sy+.012)*1.06);H-=.0007*np.exp(-((disc-.070)/.0022)**2)*front;worn+=.45*front*np.exp(-((disc-.072)/.003)**2)
        s=star(X,sy,.040);m=front*(1-smooth(s,-.0006,.0006));th=np.arctan2(X,sy);sector=np.abs(((th+np.pi/5)%(2*np.pi/5))-np.pi/5);fac=np.where(np.sin(th*2.5)>0,1,-1)
        C=mix(C,hexa(0xb5201d)*(1+.20*np.sin((X*np.cos(.6)+sy*np.sin(.6)*fac)*5200)+.10*fine)[:,None]*(1+.17*fac*np.cos(sector))[:,None],m);H+=m*(.0016*np.clip(-s/.004,0,1)+.0004*fac*0+.0002*np.sin((X+sy*fac)*5200))
        l=letters('KGB',.084,.027,X,sy+.060,FONT,gap=.0045)*front;m=smooth(l,.35,.6);C=mix(C,hexa(0xe5dcc3)*(1+.14*np.sin(sy*5600+X*900))[:,None],m);H+=m*(.0015+.0002*np.sin(sy*5600));R=np.where(m>.5,.7,R)
    if k in('brim','under'):
        e=1-v
        for i in range(1,6):q=np.exp(-((e*.125-.011*i)/.0009)**2)*smooth(v,.12,.2);H-=.0005*q;st=q*(np.sin(P[:,0]*1500)>-.1);C=mix(C,hexa(0x68653f),.4*st)
        worn+=np.exp(-(e*.125/.004)**2)
        if k=='under':C=C*.62
    if k=='edge':worn+=.8
    C=mix(C,hexa(0x89845c),np.clip(worn*(.42+.5*fine),0,.6));C=mix(C,hexa(0x2e2e1d),.35*smooth(fbm(P,5,3,77),.05,.5));return C,H,R
def gold(P,s=0):
    n=len(P);g=fbm(P,90,3,s);return mix(np.broadcast_to(hexa(0xc79a45),(n,3)),hexa(0x5a3d16),smooth(-g,.05,.55)*.7),.00012*fbm(P,160,2,3),.30+.14*g
def paint(TMP,OUT,SZ):
    os.makedirs(OUT,exist_ok=True);P,keys,dens=pickle.load(open(f'{TMP}/bake.pkl','rb'));Z=np.load(f'{TMP}/bake.npz');pid,pos,nor,par=[Z[k] for k in('pid','pos','nor','par')]
    ao=np.array(Image.fromarray((np.clip(Z['ao'],0,1)*255).astype('u1')).resize((SZ,SZ),Image.BICUBIC))/255.
    C=np.zeros((SZ,SZ,3));H=np.zeros((SZ,SZ));R=np.full((SZ,SZ),.5);D=np.ones((SZ,SZ))
    for j,k in enumerate(keys):
        m=pid==j;q,n,u=pos[m].astype(float),nor[m].astype(float),par[m].astype(float);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
        res=lambda f:-np.clip(f(q),-.006,.006)
        if k in('head','rear'):c,h,r=hide(q,n);h=h+res(dolphin)
        elif k in('crown','brim','under','edge','button'):c,h,r=cloth(q,n,u,k)
        elif k=='frames':c=np.broadcast_to(hexa(0x111112),q.shape)*1.;h=res(frames)+.00006*fbm(q,240,2);r=.42+.06*fbm(q,40,2)
        elif k[:4]=='lens':c=mix(np.broadcast_to(hexa(0x07080a),q.shape),hexa(0x15171b),smooth(-q[:,1],-.07,-.03));h=0*q[:,0];r=np.full(len(q),.045)
        elif k=='teeth':c=np.broadcast_to(hexa(0xe3d8c0),q.shape)*(1+.1*fbm(q,90,2))[:,None];h=0*q[:,0];r=np.full(len(q),.22)
        elif k=='tag':
            _,o,a,d,f=plate();x,y,z=(q-o)@a,-((q-o)@d),(q-o)@f;c,h,r=gold(q);h=h+res(tag);w=(np.abs(x)<PW-.0095)&(np.abs(y)<PH-.0095)&(n@f>.5);t=smooth(letters('GASPAR',.182,.054,x*np.sign(np.cross(-d,f)@a),y),.3,.65)*w
            e=w*(1-t);r=r+.12;c=mix(c,hexa(0x0d0a08),e*.96);c=np.where((t>.5)[:,None],c*1.12,c);h=h+.0016*t;r=np.where(e>.5,.38,r)
        elif k=='speaker':
            v=local(q);a,l=face(v);front=v[:,2]<-.12;c=np.broadcast_to(hexa(0x17181a),q.shape)*(1+.10*fbm(q,30,3))[:,None];h=res(speaker)+.00012*fbm(q,300,2);r=.62+.08*fbm(q,40,2)
            g=(rbox(np.stack([v[:,1]+.012,v[:,2]],1),(.078,.128),.04)<-.004)&(np.abs(v[:,0])>.07);px,py=v[:,2]/.0062,(v[:,1])/.0054;row=np.floor(py);px=px+.5*(row%2);hole=np.hypot(px-np.floor(px)-.5,py-row-.5);dot=g*(1-smooth(hole,.24,.40));c=mix(c,hexa(0x030304),dot*.95);h=h-.0009*dot;r=np.where(g,.72,r)
            pa=front&(a<-.003);r=np.where(pa,.20+.05*fbm(q,18,2),r);c=np.where(pa[:,None],hexa(0x0d0e10),c)
            t=smooth(letters('RÍAS',.088,.036,-v[:,0],v[:,1]-.034,FACE,gap=.004),.35,.6)*pa;c=mix(c,hexa(0xe4e6e8),t);h=h+.0006*t
            lo=front&(l<-.004);rr=np.hypot(v[:,0],v[:,1]+.070);c=np.where(lo[:,None],hexa(0x08090a),c);h=h+lo*.0010*np.sin(np.clip(rr,0,.03)*1000)*(rr<.031);r=np.where(lo,.5,r)
            cell=.02;s=smooth(fbm(q,55,2,90),.38,.48);h=h+.0010*s;r=r*(1-.8*s)
        # The mean of a part is irrelevant to its slopes: carry it past the borders.
        C[m]=c;H[m]=h;R[m]=r;D[m]=dens[k]
    ok=pid>=0;idx=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);H=H[tuple(idx)];D=D[tuple(idx)];C=C[tuple(idx)];R=R[tuple(idx)];own=pid[tuple(idx)]
    gu=(np.roll(H,-1,1)-np.roll(H,1,1))/2*D;gv=-(np.roll(H,-1,0)-np.roll(H,1,0))/2*D
    edge=(np.roll(own,-1,1)!=np.roll(own,1,1))|(np.roll(own,-1,0)!=np.roll(own,1,0))|~nd.binary_erosion(ok,iterations=1);gu[edge]=gv[edge]=0
    l=1/np.sqrt(1+gu*gu+gv*gv);nx,ny=-gu*l,-gv*l;C=C*(.22+.78*np.clip(ao[tuple(idx)],0,1)**.9)[...,None]
    # Free square for the plain gold of the chain.
    free=nd.distance_transform_edt(np.pad(~ok,1))[1:-1,1:-1];y0,x0=np.unravel_index(np.argmax(free),free.shape);w=int(min(free[y0,x0]*.6,24));yy,xx=np.mgrid[-w:w,-w:w];g,_,gr=gold(np.stack([xx,yy,0*xx],-1).reshape(-1,3)*.0006);C[y0-w:y0+w,x0-w:x0+w]=g.reshape(2*w,2*w,3);R[y0-w:y0+w,x0-w:x0+w]=gr.reshape(2*w,2*w);nx[y0-w:y0+w,x0-w:x0+w]=ny[y0-w:y0+w,x0-w:x0+w]=0
    b=lambda a:(np.clip(a,0,1)*255+.5).astype('u1');Image.fromarray(b(C)).save(f'{OUT}/gaspar-color.webp',quality=88,method=6);Image.fromarray(b(np.stack([nx*.5+.5,ny*.5+.5,R],-1))).save(f'{OUT}/gaspar-relief.webp',quality=90,method=6)
    # Vertices: one per corner of the atlas, merged where every attribute agrees.
    V=[];N=[];UV=[];Q=[];T=[];base=0
    neck=lambda z:1-smooth(z,-.78,-.26)
    for k,x in P.items():
        v,n,t=x['v'],x['n'],x['t']
        if 'uv' in x:uv=x['uv'].reshape(-1,2)
        else:
            s=v[t].reshape(-1,3);uv=np.stack([(x0+(np.sin(s[:,0]*37+s[:,2]*21))*w*.5+.5)/SZ,1-(y0+np.sin(s[:,1]*41)*w*.5+.5)/SZ],1)
        c=t.reshape(-1);key=np.concatenate([c[:,None],np.round(uv*65535)],1).astype('i8');_,i,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);p=v[c[i]];m=n[c[i]];q=np.zeros((len(i),4))
        X=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],1)
        if k in('head','rear'):
            limb=smooth(X[:,0]+.7*np.clip(-p[:,1]-.06,0,.1),.235,.33)*smooth(-p[:,1],.0,.13)*smooth(p[:,2],-.86,-.66);q[:,0]=neck(p[:,2])*(1-limb)+limb*.24
            ang=np.arctan2(-(p[:,1]-HINGE[0]),-(p[:,2]-HINGE[1]));q[:,1]=smooth(ang,.07,.30)*(1-smooth(ang,1.5,2.3))*smooth(np.hypot(p[:,1]-HINGE[0],p[:,2]-HINGE[1]),.0,.13)
        elif k=='teeth':q[:,0]=1;q[:,1]=1-x['up'][c[i]]
        elif 'pin' in x:q[:,0]=neck(x['pin'][c[i]][:,2]);q[:,2]=1
        elif k=='tag':q[:,0]=neck(plate()[1][2]);q[:,2]=.55
        elif k=='speaker':q[:,3]=1
        else:q[:,0]=1
        V.append(p);N.append(m);UV.append(uv[i]);Q.append(q);T.append(inv.reshape(-1,3)+base);base+=len(i)
    # The speaker is drawn apart, so its triangles go last.
    ks=list(P);o=[i for i,k in enumerate(ks) if k!='speaker']+[ks.index('speaker')];T=[T[i] for i in o];V,N,UV,Q=map(np.concatenate,(V,N,UV,Q));body=3*sum(map(len,T[:-1]));T=np.concatenate(T);assert len(V)<65536,len(V)
    lo,hi=V.min(0),V.max(0);chunks=dict(position=np.round((V-lo)/(hi-lo)*65535).astype('<u2'),normal=np.pad(np.round(N*127),((0,0),(0,1))).astype('i1'),uv=np.round(np.clip(UV,0,1)*65535).astype('<u2'),trait=np.round(np.clip(Q,0,1)*255).astype('u1'),index=T.astype('<u2'))
    A={};blob=b''
    for k,a in chunks.items():blob+=b'\0'*(-len(blob)%4);d=a.tobytes();A[k]=[len(blob),len(d)];blob+=d
    c,s=np.cos(GAPE),np.sin(GAPE);head=json.dumps(dict(vertices=len(V),indices=T.size,body=body,box=[lo.tolist(),hi.tolist()],gape=GAPE,hinge=HINGE.tolist(),arrays=A)).encode();head+=b' '*(-(8+len(head))%4);open(f'{OUT}/gaspar.bin','wb').write(b'DLF1'+struct.pack('<I',len(head))+head+blob)
    print(len(V),T.size//3,{f:os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)})
