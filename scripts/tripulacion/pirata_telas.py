"""Cloth, leather and brass of Pirata Fracasado, painted in metres on the resting body."""
import numpy as np
# The skirts of the coat, shared by the tailor (pirata.py) and the painter.
# `a` is the angle round the hips from the front, `t` runs from waist to hem.
TOP,HEM,FAN=.140,.360,2.15 # metres above and below the hip joint; angle of the pleats
step=lambda a,b,x:(lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
def fronts(t):return .60+.25*t # the fronts fall away from each other
def hemline(a):return -HEM-.006*np.sin(3*a+1)
def flare(a,t):return .034+.038*t**1.5+.040*step(1.2,2.3,a)*t**1.5+.012*t*np.exp(-((a-np.pi)/.25)**2)
def pleat(a,t):return np.exp(-((a-FAN)/.30)**4)*np.cos((a-FAN)*2*np.pi/.26)*np.clip(t,0,1)**1.2
def cloth(k,x,y,z,q,uv,along,isarm,front,f,a2,a8,a40,a160,D,Lu,tex,hexl,ss,band):
    n=len(x);hip,neck,kz=D['hip'],D['neck'],D['knee'][2];wr=D['wr'];flat=lambda h:np.tile(hexl(h),(n,1));mix=lambda c,h,m:c*(1-m[:,None])+(hexl(h) if isinstance(h,int) else h)*m[:,None]
    g=lambda d,w:np.exp(-(d/w)**2);S=lambda t,p:np.sin(t*2*np.pi/p);ro=np.full(n,.9);h=np.zeros(n);ax=abs(x)
    # the same opening the coat was cut with, so braid and seams follow it
    wide=.058+.034*ss(hip+.34,hip+.06,z)*0+.034*(1-ss(hip+.06,hip+.34,z))+.012*ss(neck-.12,neck-.02,z)
    ang=np.arctan2(y-wr[1],z-wr[2]);worn=np.clip(.5+.35*a160+.25*a40,0,1)
    def wool(c):
        t=S(x+.35*z+.35*y,.0021)*S(z-.35*x,.0021);return c*(1+.10*t+.10*f+.06*a8)[:,None],.00006*t+.00008*a2+.00004*f
    def braid(c,h,d,w): # tarnished gold braid, two cords plaited
        m=band(d,-w,w,.0005);t=np.cos(d*np.pi/w)*S(x+y+z,.0055);return mix(c,hexl(0x9a7a3a)*(1+.45*t+.10*f)[:,None],m),h+m*(.0009+.0004*t),m
    if k in('coat','skirt','lapel','cuff'):
        c,h=wool(flat(0x35302f if k in('coat','skirt') else 0x4a3527));c=mix(c,0x5b5149,.20*worn);m=0*x
        if k=='coat':
            fr=front*~isarm;c,h,m=braid(c,h,np.where(fr,ax-wide-.011,9),.0042)
            # tailored seams: centre of the back, two side seams that curve from the
            # armhole to the top of the pleats, and the elbow of the sleeve
            back=(y>.0)*~isarm;sx=.098+.050*ss(hip+.30,neck-.10,z)+.040*(1-ss(hip+.10,hip+.27,z))
            s=g(ax-sx,.0011)*back+g(x,.0010)*back+g(along-.004,.0012)*isarm
            h-=.0011*s;c=c*(1-.38*np.clip(s,0,1))[:,None]
            # creases of the elbow
            e=band(along,Lu-.06,Lu+.055,.02)*isarm;cr=S(along+.014*np.sin(ang*2)+.004*a40,.026);h+=e*.0013*cr
            # salt on the shoulders
            c=mix(c,0x8d8580,.16*ss(neck-.09,neck+.01,z)*np.clip(.4+.5*a40,0,1))
        elif k=='skirt':
            az=np.arctan2(ax,-y);t=np.clip((hip+TOP-z)/(TOP+HEM),0,1);rad=np.hypot(x,y);edge=(az-fronts(t))*rad;low=z-(hip+hemline(az))
            # the cloth has faded on the ridges of the pleats and kept its dye in the valleys
            pl=pleat(az,t);c=c*(1+.10*pl+.05*t*a40)[:,None];h+=.0005*S(az*rad+.002*a40,.052)*t
            c=mix(c,0x8d8580,.40*ss(.075,.0,low)*np.clip(.6+.4*a40,0,1)) # salt and wear along the hem
            c,h,m=braid(c,h,low-.011,.0042);c,h,m2=braid(c,h,edge-.011,.0042);m=np.maximum(m,m2)
            # buttonholes worked in gold thread along both fronts
            bh=band(edge,.022,.052,.0012)*g(((z-hip+.02)%.045)-.0225,.0022)*(z<hip+TOP-.02)*(low>.05);c=mix(c,hexl(0x9a7a3a)*(1+.3*S(edge,.003))[:,None],.9*bh);h+=.0007*bh;m=np.maximum(m,bh)
            # pocket flap with three points, low on the hip, and its buttonholes
            u,v=(az-1.22)*rad/.062,(z-(hip-.070))/.030;sc=-1-.22*np.cos(u*np.pi*2);fl=band(u,-1,1,.02)*(v<1)*ss(sc-.04,sc+.04,v);rim=np.clip(band(u,-1,1,.02)*(v<1)*ss(sc-.04,sc+.04,v)-band(u,-.90,.90,.03)*(v<.88)*ss(sc+.10,sc+.18,v),0,1)
            h+=fl*.0013;c=c*(1-.28*rim)[:,None]
            ws=g(z-(hip+TOP-.006),.0012);h-=.0006*ws;c=c*(1-.28*ws)[:,None] # waist seam
            ve=ss(np.pi-.10,np.pi,az);c=c*(1-.18*ve)[:,None] # the vent keeps the shade
        elif k=='lapel':c,h,m=braid(c,h,np.where(~isarm,ax-wide-.007,9),.0032)
        else:c,h,m=braid(c,h,along-(Lu+.034),.0040);h2=g(along-(Lu+.052),.0007);h-=.0004*h2;c=c*(1-.25*h2)[:,None]
        ro=.93-.40*m
    elif k=='jacket': # coarse linen shirt, yellowed
        t=S(x+y,.0014)*S(z,.0014);c=flat(0xd8cdb4)*(1+.05*f+.05*t+.04*a8)[:,None];c=mix(c,0xb09a74,.18*worn);h=.00006*t+.00006*a2+.00004*f;ro[:]=.95
        pl=g(ax-.006,.0008)*front*~isarm*(z<neck-.02);h-=pl*.0005;c=c*(1-.18*pl)[:,None];hem=g(along-(Lu+np.linalg.norm(D['wr']-D['el'])-.030),.0009)*isarm;h-=.0005*hem;c=c*(1-.2*hem)[:,None]
        ga=band(along,Lu+np.linalg.norm(D['wr']-D['el'])-.030,9,.004)*isarm;h+=ga*.0006*np.cos(ang*34)
    elif k=='waistcoat': # faded brocade: a trellis with small shells
        X,Zz=x+y*.4,z;u=(X+Zz)/.026;v=(X-Zz)/.026;lat=np.maximum(g(abs(((u+.5)%1)-.5),.055),g(abs(((v+.5)%1)-.5),.055));du,dv=((u)%1)-.5,((v)%1)-.5;r=np.hypot(du,dv);a=np.arctan2(du+dv,-(dv-du));fan=(1-ss(.20,.25,r))*(.55+.45*np.cos(a*9))
        p=np.clip(.75*lat+fan,0,1);c=mix(flat(0x4c5648)*(1+.07*f+.06*a8)[:,None],0x8c8658,.62*p);c=mix(c,0x6b6a58,.25*worn);h=.00018*p+.00005*a2;ro=.80-.18*p
        e=g(ax-(.010+.075*ss(neck-.23,neck-.03,z))-.006,.0012);h-=.0004*e;c=c*(1-.2*e)[:,None]
    elif k=='sash': # madder red silk with narrow stripes, wound round
        w=z+.10*x+.006*np.sin(x*30);s=ss(.55,.75,np.cos(w*2*np.pi/.030));c=mix(flat(0x7e2a20)*(1+.08*f+.10*a8)[:,None],0xc9a777,.7*s);h=.0011*S(w+.002*a40,.017)+.0005*S(w,.0085)+.00005*f;c=c*(1+.16*S(w+.002*a40,.017))[:,None];ro=np.full(n,.72)
    elif k=='trousers': # dark ticking, thinned at the knees
        s=ss(.80,.95,np.cos(np.arctan2(x-np.sign(x)*D['knee'][0],-(y-D['knee'][1]))*13));t=S(x+z,.0017);c=flat(0x2c2a2b)*(1+.10*t+.10*f+.06*a8)[:,None];c=mix(c,0x5d5548,.55*s);kn=np.exp(-((z-kz-.01)/.05)**2)*front;c=mix(c,0x67605a,.35*kn*np.clip(.6+.4*a40,0,1));h=.00006*t+.00006*a2
        sm=g(ax-D['knee'][0]-.085-.05*ss(kz,hip,z),.0012);h-=.0006*sm;c=c*(1-.25*sm)[:,None]
    elif k in('boots','shoes'):
        shoe=k=='shoes'
        if shoe:t=tex('outfit_shoes01.jpg',uv);l=t.mean(1);l=l/np.median(l);sole=(l<.45)
        c=flat(0x40291b);sc=np.clip(.35+.4*a40+.35*a160,0,1)
        if shoe:c=c*np.clip(l,.25,1.5)[:,None]
        c=mix(c,0x8a6a4a,.30*sc*np.clip(.4+.6*a2*.4+.5*a8,0,1));h=.00010*a2+.00016*a8+.00006*f;ro=.52+.16*sc+.05*a8
        if not shoe:
            an=D['J']['foot.L'][2];low=an+.12;d_=ss(low+.10,low-.02,z);th=np.arctan2(y-D['knee'][1],ax-D['knee'][0]);wv=z+.012*np.sin(th*2+1)+.007*np.sin(th*3+z*40);cr=np.clip(S(wv,.041)*.6+S(wv*1.3+.01*np.sin(th),.029)*.5,-1,1)*np.clip(.6+.5*np.sin(z*37+th*1.5),.1,1);h+=.0026*cr*d_+.0007*cr*(1-d_);c=c*(1+.12*cr*d_)[:,None]
            top=kz-.052;st=g(z-top,.0008)+g(z-top-.004,.0008);h-=.0005*st;c=mix(c,0xb59a6c,.6*np.clip(st,0,1)*(np.sin((np.arctan2(y,ax-D['knee'][0]))*110)>-.2))
            bs=g(np.arctan2(ax-D['knee'][0],y-D['knee'][1]),.05)*(y>D['knee'][1]);h-=.0006*bs;c=c*(1-.3*bs)[:,None]
            bz=kz-.115+.02*x*0;b=band(z,bz-.011,bz+.011,.0008);h+=b*.0016;c=mix(c,0x2a1a11,.8*b);bk=b*band(ax-D['knee'][0],.022,.050,.0008)*front;inn=band(ax-D['knee'][0],.027,.045,.0008)*band(z,bz-.006,bz+.006,.0006)*front;m=np.clip(bk-inn,0,1);c=mix(c,0xa88742,m);h+=m*.0012;ro=ro*(1-m)+.35*m
        ro=np.clip(ro,.35,.9)
    elif k=='hat': # felted wool, bleached on the ridges by salt
        c=flat(0x2f241d)*(1+.16*f+.10*a8+.07*a40)[:,None];r=np.hypot(q[:,0],q[:,1]-D['Hc'][1]);e=ss(.150,.185,r);c=mix(c,0x6f6258,.38*e*np.clip(.6+.5*a40,0,1)+.12*worn);h=.00012*f+.00016*a2+.0004*a40;ro=np.full(n,.95)
    elif k in('scarf','knot'):
        A=np.arctan2(q[:,0],-(q[:,1]-D['Hc'][1]))*.095;Z_=q[:,2];gx=((A/.017+.5*(np.floor(Z_/.0147)%2))%1)-.5;gz=((Z_/.0147)%1)-.5;r=np.hypot(gx*.017,gz*.0147);dot=1-ss(.0016,.0021,r);ring=g(r-.0040,.0005)
        w=np.cos(Z_*2*np.pi/.013+3*np.cos(A*22));c=mix(flat(0x8e2219)*(1+.10*w+.08*f+.07*a8)[:,None],0xe2d3b4,.85*np.clip(dot+.6*ring,0,1));c=mix(c,0xb0564a,.18*worn);h=.0007*w+.00008*a2+.00005*f;ro=np.full(n,.88)
    elif k=='frame':c=flat(0x0b0b0d);h=.00002*a2;ro=np.full(n,.20)
    elif k=='lens': # blue mirror: sky above, a pale horizon and the sea below
        zc=q[:,2]-np.median(q[:,2]);t=np.clip(.5+zc/.046,0,1);stops=[0,.36,.44,.50,1];tint=[0x1d5796,0x3a80c0,0x6aa6d6,0xb4d8f0,0x7fbcec]
        c=np.stack([np.interp(t,stops,[hexl(x)[i] for x in tint]) for i in range(3)],1);ro=np.full(n,.05)
    elif k=='lock':
        t=S(q[:,2]+.5*uv[:,0]*.01,.009);c=flat(0x2b211b)*(1+.35*t+.25*f)[:,None];h=.0006*t;ro=np.full(n,.7)
    elif k=='bead':
        i=np.floor(q[:,2]/.013).astype(int)%3;c=np.array([hexl(0x9c4a24),hexl(0xd9c79c),hexl(0x2f6f78)])[i]*(1+.08*a8)[:,None];ro=np.full(n,.4)
    else: # brass: buttons and the scallop shell
        c=flat(0xb8893c)*(1+.05*a8)[:,None];c=mix(c,0x5a4020,.35*np.clip(a40*.5+.3,0,1));h=.00004*a2;ro=.34+.06*a8
    return c,h,ro
