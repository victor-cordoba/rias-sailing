import sys,pickle,json,struct,math,numpy as np
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from scipy import ndimage as nd
from PIL import Image
import mh
from mh import TMP,OUTPUT
from people import people
from marcas import unbranded
from cloth import HANG
CARA='cara' in people[sys.argv[1]];MADE=people[sys.argv[1]].get('cabeza')
id=sys.argv[1];OUT=sys.argv[2] if len(sys.argv)>2 else OUTPUT
SHOE={'bubba':'shoes06','nico':'shoes01','wilmer':'shoes06','sito':'shoes06','capitan':'shoes03','pirata':'shoes01','nemo':'shoes05','gabi':'shoes06','infiesta':'shoes03','patoso':None,'sobrina':'shoes06','ventas':'shoes06'}
Z=np.load(f'{TMP}/bake-{id}.npz');D=pickle.load(open(f'{TMP}/bake-{id}.pkl','rb'));pid=Z['pid'];SZ=pid.shape[0];part=D['part'];pxm=D['pxm'];rng=np.random.default_rng(3)
lin=lambda c:np.where(np.array(c)<=.04045,np.array(c)/12.92,((np.array(c)+.055)/1.055)**2.4)
hexl=lambda h:lin([(h>>16&255)/255,(h>>8&255)/255,(h&255)/255])
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def band(x,a,b,e=.0008):return ss(a-e,a+e,x)*(1-ss(b-e,b+e,x))
col=np.zeros((SZ,SZ,3),'f4');hgt=np.zeros((SZ,SZ),'f4');rough=np.full((SZ,SZ),.8,'f4');alpha=np.ones((SZ,SZ),'f4')
def noise(s,seed=0):
    g=np.random.default_rng(seed).normal(0,1,(max(2,int(SZ/s)+2),)*2).astype('f4');a=nd.zoom(g,s,order=3)[:SZ,:SZ];return a/a.std()
fine=np.random.default_rng(5).normal(0,1,(SZ,SZ)).astype('f4');n2=noise(3,1);n8=noise(8,2);n40=noise(40,3);n160=noise(160,4)
cache={}
def tiedye(x,y,z,a8,a40,a160,arm,along):
    """Faded spiral of a hand-dyed shirt, turning about the breastbone."""
    rg=np.random.default_rng(8);P_=np.stack([x,y,z],1)
    def soft(s,k=14):
        w=rg.normal(0,1,(k,3))*2*np.pi/s;return np.sin(P_@w.T+rg.uniform(0,6.28,k)).sum(1)/math.sqrt(k/2)
    a160,a40,a8=soft(.30),soft(.085),soft(.022)
    cx,cz=.035,D['neck']-.235;dx,dz=(x-cx)*np.where(y<0,1,-1),z-cz;rr=np.hypot(dx,dz)+.004*a40;th=np.arctan2(dz,dx)
    u=np.where(arm,along*11+.10*a40+.5*(z>0)*0,th*2/(2*np.pi)+rr*7.5+.055*a40+.05*a160+.012*a8);u=np.mod(u,1)*6
    dye=np.stack([hexl(h) for h in(0x2c5a78,0x3f9a9a,0xe6dcc0,0xd9a441,0xc2623f,0x7d3f63)]+[hexl(0x2c5a78)]);i=np.floor(u).astype(int);f=ss(.18,.82,u-i)[:,None]
    c=dye[i]*(1-f)+dye[i+1]*f;bleach=np.clip(.16+.13*a8*.5+.16*np.cos(rr*150+th*2+a40)*(~arm),0,.5)[:,None];return c*(1-bleach)+hexl(0xe9e2cf)*bleach
def palms(x,y,z,a2,a8,a40):
    """Sun-bleached wine viscose with cream palm fronds, scattered by hand."""
    rg=np.random.default_rng(21);u=x+.35*y;m=np.zeros(len(x));gold=np.zeros(len(x))
    for cu in np.arange(-.45,.46,.085):
        for cz in np.arange(hip-.10,neck+.16,.085):
            for side in(-1,1):
                ox,oz,an=rg.uniform(-.026,.026),rg.uniform(-.026,.026),rg.uniform(0,6.28);du,dz=u-cu-ox,z-cz-oz;near=(np.hypot(du,dz)<.050)&((y<0)==(side<0))
                if not near.any():continue
                p_=du[near]*math.cos(an)+dz[near]*math.sin(an);q_=-du[near]*math.sin(an)+dz[near]*math.cos(an);t=(p_+.036)/.074
                blade=.021*np.sin(np.pi*np.clip(t,0,1))**.7;cut=np.cos((p_-.75*abs(q_))*2*np.pi/.0085);leaf=(t>0)*(t<1)*np.maximum(ss(blade+.0006,blade-.0006,abs(q_))*ss(-.35,.05,cut),ss(.0014,.0006,abs(q_)))
                if rg.random()<.3:gold[near]=np.maximum(gold[near],leaf)
                else:m[near]=np.maximum(m[near],leaf)
    c=hexl(0x5a1a22)*(1+.10*a40+.05*a8)[:,None];c=c*(1-m[:,None])+hexl(0xcfc0a0)*m[:,None];gold=gold*(1-m);c=c*(1-gold[:,None])+hexl(0xa9773a)*gold[:,None]
    return c*(1+.05*a2)[:,None]
def shirt(x,y,z,a2,a8):
    """Cream poplin with fine wine stripes, the wide-collared kind of 1984."""
    s=np.mod(x+.0*y,.0125)/.0125;w=ss(.10,.16,s)*(1-ss(.34,.40,s));t=ss(.62,.66,s)*(1-ss(.70,.74,s));m=np.clip(w*.92+t*.7,0,1)[:,None]
    return (hexl(0xe8dcc0)*(1-m)+hexl(0x7a2430)*m)*(1+.03*a8)[:,None]
def tex(name,uv):
    if name not in cache:
        T=np.asarray(Image.open(mh.A+'textures/'+name).convert('RGB'),'f4')/255;cache[name]=unbranded(name,T) if name.startswith('outfit_shoes') else T
    T=cache[name];h,w=T.shape[:2];c=np.stack([(1-uv[:,1])*h-.5,uv[:,0]*w-.5]);return np.stack([nd.map_coordinates(T[...,i],c,order=1,mode='nearest') for i in range(3)],1)
def put(M,c):col[M]=c
hip,neck=D['hip'],D['neck'];sh,el,wr=D['sh'],D['el'],D['wr'];Lu=np.linalg.norm(el-sh)
navy=hexl(0x16273a);ink=hexl(0x12171d);white=hexl(0xe3e4dd)
for k,i in part.items():
    M=pid==i
    if not M.any():continue
    R,q,uv,ex=Z['R'][M],Z['q'][M],Z['mh'][M],Z['extra'][M];x,y,z=R.T;f,a2,a8,a40,a160=fine[M],n2[M],n8[M],n40[M],n160[M]
    A=np.stack([abs(x),y,z],1);t1=(A-sh)@((el-sh)/Lu);t2=(A-el)@((wr-el)/np.linalg.norm(wr-el));along=np.where(t2>0,Lu+t2,t1);isarm=abs(x)>sh[0]+.012
    front=y<D['ear'][1] if 0 else y<0
    if id=='pirata' and k not in('head','arms','eyes'):
        import pirata_telas as pt
        col[M],hgt[M],rough[M]=pt.cloth(k,x,y,z,q,uv,along,isarm,front,f,a2,a8,a40,a160,D,Lu,tex,hexl,ss,band)
    elif k in('head','arms'):
        c=lin(np.clip(tex(f"skin_{people[id]['skin']}.jpg",uv),0,1));g=c.mean(1,keepdims=True)
        if MADE:stock=c.mean(0)
        tan={'bubba':(.84,.70,.62),'nico':(.54,.350,.235),'wilmer':(.43,.265,.175),'sito':(.76,.56,.43),'capitan':(.84,.66,.55),'nemo':(.80,.60,.47),'gabi':(.72,.52,.40),'infiesta':(.80,.59,.46),'patoso':(.80,.61,.48),'pirata':(.78,.57,.44),'sobrina':(.92,.755,.655),'ventas':(.79,.585,.455)}[id];lips=ss(1.22,1.5,c[:,0]/np.maximum(.02,c[:,1])/np.median(c[:,0]/np.maximum(.02,c[:,1])));c=c*np.array(tan)*1.05
        # wind and sun: blood near the nose, cheeks and ears, freckled pigment
        if k=='head':
            w=np.exp(-((q[:,0]/.021)**2+((q[:,2]-D['nose'][2]-.008)/.017)**2+((q[:,1]-D['nose'][1]+.01)/.03)**2))*.55+np.exp(-(((abs(q[:,0])-.045)/.017)**2+((q[:,2]-D['nose'][2]+.002)/.017)**2))*.42*(q[:,1]<-.06)+np.exp(-((abs(q[:,0])-.082)/.012)**2)*.35
            c=c*(1-w[:,None]*np.array([.03,.26,.24]))
            if people[id].get('mujer'): # fuller colour on the lips, and freckles over nose and cheeks
                m=lips*np.exp(-(((q-D['mouth'])/.034)**2).sum(1))*.9;c=c*(1-m[:,None]*np.array([.02,.30,.22]))
                m=ss(.30,.75,a2)*np.clip(np.exp(-(((abs(q[:,0])-.036)/.026)**2+((q[:,2]-D['nose'][2]-.004)/.020)**2))+np.exp(-((q[:,0]/.014)**2+((q[:,2]-D['nose'][2]-.022)/.016)**2)),0,1)*(q[:,1]<D['eye'][1]+.03)*.30;c=c*(1-m[:,None]*np.array([.10,.24,.30]))
            hc=np.array({'bubba':(.085,.052,.033),'nico':(.030,.019,.014),'wilmer':(.026,.017,.013),'sito':(.036,.023,.017),'capitan':(.52,.50,.47),'nemo':(.10,.065,.045),'gabi':(.038,.025,.019),'patoso':(.045,.029,.021),'infiesta':(.075,.045,.030),'pirata':(.030,.024,.021),'sobrina':(.085,.052,.028),'ventas':(.017,.011,.008)}[id]);d=np.clip(ex[:,0]*(1.5 if CARA else 1),0,1)*np.clip((({'gabi':.86,'infiesta':.92,'sobrina':.90,'ventas':.96,'bubba':.94}.get(id,.74)+.2*(q[:,2]>D['eye'][2]+.02)) if CARA and k=='head' else {'gabi':.80,'sito':.88}.get(id,.62))+.12*a2,0,.96);c=c*(1-d[:,None])+hc*d[:,None]
        if k=='head':
            if CARA and not MADE:
                # brows between their measured edges, lash line and a soft lid shadow
                from scipy.spatial import cKDTree
                hc=np.array({'nico':(.026,.017,.013),'wilmer':(.022,.015,.012),'sito':(.036,.022,.016),'gabi':(.040,.025,.019),'infiesta':(.085,.05,.032),'sobrina':(.105,.066,.042),'ventas':(.040,.025,.018)}.get(id,(.055,.034,.024)))
                for (Ue,Le) in D['edges']:
                    sg=np.sign(Ue[0,0]);ax=q[:,0]*sg;u,l=Ue[:,0]*sg,Le[:,0]*sg;i0,i1=min(u[0],l[0])-.001,u[-1]+.002;t=(ax-i0)/(i1-i0);hi=np.interp(ax,u,Ue[:,2]);lo=np.interp(ax,l,Le[:,2]);cc,hh=(hi+lo)/2,(hi-lo)/2*(1.05-.35*np.clip(t,0,1))+.0006
                    d=np.clip(1.5-abs(q[:,2]-cc)/hh,0,1)*ss(0,.12,t)*(1-ss(.84,1,t))*(q[:,1]<D['eye'][1]+.03)*np.clip(.40+.16*a2,0,.8)*(.55 if people[id].get('mujer') else 1);c=c*(1-d[:,None])+hc*d[:,None]
                for L_,wd,am in zip(D['lids'],(.0011,.0011,.0007,.0007),(.85,.85,.45,.45)):
                    d=cKDTree(L_).query(q)[0];m=am*np.exp(-(d/wd)**2)+(.06 if id=='bubba' else .16)*np.exp(-(d/.0045)**2);c=c*(1-m[:,None]*np.array([.80,.88,.90]))
            elif not MADE:
                ax=abs(q[:,0]);t=(ax-.010)/.040;zb=D['eye'][2]+.0165+.0065*np.sin(np.minimum(1,t*1.25)*np.pi*.62)-.0035*t;d=np.clip(1-abs(q[:,2]-zb)/(.0066*(1-.5*np.clip(t,0,1))),0,1)*ss(-.04,.08,t)*(1-ss(.85,1.02,t))*(q[:,1]<D['eye'][1]+.02)*.62;c=c*(1-d[:,None])+hc*.8*d[:,None]
            c=c*1.10
        c=c*(1+.035*a8+.03*a40+.022*a2)[:,None]
        if MADE:
            # the body takes the skin of the head, and near the cut its local tone
            import cabeza_piel as cp;c=cp.match(c,q if k=='head' else None,g/g.mean())
        if MADE and MADE.get('placas') and k=='head':
                M_=cp.M;m=ss(.061,.067,q[:,2]-M_[152][2]+.0012*a8)*ss(.085,.105,q[:,1]-M_[152][1]);c=c*(1-m[:,None])+np.array([.030,.019,.013])*(1+.5*a2)[:,None]*m[:,None]
        lum=np.zeros((SZ,SZ),'f4');lum[M]=g[:,0];sm=nd.gaussian_filter(lum,3)/np.maximum(.01,nd.gaussian_filter(M.astype('f4'),3));h=np.clip((lum-sm)[M]/np.maximum(.05,sm[M]),-.35,.35)*.0011+a2*.00004
        ro=np.full(len(x),.50)+.03*a8
        if k=='head':ro-=.10*np.exp(-((q[:,0]/.03)**2+((q[:,2]-D['nose'][2]-.045)/.06)**2))
        if k=='arms' and id=='nemo':
            m=ss(.46,.54,1-ex[:,0])*ss(.60,.66,ex[:,1]);cuff=ss(.60,.66,ex[:,1])*(1-ss(.72,.78,ex[:,1]))
            gc=(ink*1.6)[None]*(1+.12*a8+.1*f)[:,None];c=c*(1-m[:,None])+gc*m[:,None];ro=ro*(1-m)+.86*m;h=h*(1-m)+m*(.0009+.00012*a2)
            edge=np.exp(-((1-ex[:,0]-.56)/.03)**2)*m;c=c*(1-edge[:,None]*.0)
        if k=='arms' and CARA:
            # sun on the forearm, blood at elbow and knuckles, faint veins
            t2=np.where(z<hip,-1,t2) # what follows is for arms: the calves lie on their line too
            ta=ss(-.06,.10,t2);c=c*(1-ta[:,None]*np.array([.10,.17,.21]))
            back_=ss(-.2,.6,(z-(el+(wr-el)*np.clip(t2/np.linalg.norm(wr-el),0,1)[:,None])[:,2])/.03)
            eb=np.exp(-((A-el)**2).sum(1)/.045**2)*.8;hl=np.linalg.norm(wr-el);kn=np.exp(-((t2-hl-.092)/.014)**2)*back_*.9+np.exp(-((t2-hl-.128)/.010)**2)*back_*.5;bl=np.clip(eb+kn,0,1)[:,None];c=c*(1-bl*np.array([.06,.22,.20]))
            vn=np.exp(-(np.sin(y*48+z*20+t2*9+1.3*a160)/.10)**2)*ss(.08,.16,t2)*(1-ss(hl+.05,hl+.09,t2))*back_;h+=vn*.00035;c=c*(1-vn[:,None]*np.array([.045,.015,.0]))
            ro=ro+.06
            if id=='patoso': # bare legs: kneecap, shin bone and the creases that bend them
                kc=D['knee'];X=abs(x)-kc[0];Zk=z-kc[2];leg=z<kc[2]+.16;fr=ss(.01,-.03,y-kc[1])*leg
                cap=np.exp(-((X/.024)**2+((Zk-.012)/.027)**2)**1.5)*fr;ten=np.exp(-(X/.011)**2)*band(Zk,-.075,-.018,.012)*fr;side_=np.exp(-((abs(X)-.031)/.008)**2)*band(Zk,-.03,.03,.012)*fr
                h+=.0060*cap+.0022*ten-.0022*side_-.00030*np.exp(-(np.sin((Zk+.12*X*X/.03)*2*np.pi/.0105)/.35)**2)*band(Zk,.012,.050,.006)*np.exp(-(X/.034)**2)*fr
                sh_=np.exp(-((X-.004)/.012)**2)*band(Zk,-.34,-.08,.03)*fr;h+=.0020*sh_
                c=c*(1-(.9*cap+.35*side_)[:,None]*np.array([.05,.17,.17]));pale=ss(kc[2]-.05,kc[2]+.10,z)*leg;c=c*(1+pale[:,None]*np.array([.05,.09,.11]))
            # muscle under the skin: the mesh gives the volume, this draws the furrows between one belly and the next
            mu=np.zeros(len(x))
            wrap=lambda v:(v+np.pi)%(2*np.pi)-np.pi
            def turn_(o,e,f): # position along a bone, 0 to 1, and angle round it, 0 towards f and growing outwards
                u=e-o;L=np.linalg.norm(u);u=u/L;f=np.array(f,float);f-=u*(f@u);f/=np.linalg.norm(f);g=np.cross(u,f);g*=np.sign(g[0]) or 1;d=A-o;return d@u/L,np.arctan2(d@g,d@f)
            line=lambda v,w:np.exp(-(wrap(v)/w)**2)
            tb,ph=turn_(sh,el,(0,-1,0));up=(t2<.03)&(t2>-1);mu-=.0016*(line(ph-1.25,.20)+line(ph+1.35,.20))*band(tb,.42,.93,.10)*up # biceps in front, triceps behind
            mu+=.0012*line(ph,.55)*band(tb,.45,.86,.10)*up
            tf,ph=turn_(el,wr,(0,-1,0));fo=t2>-.01
            mu-=(.0016*line(ph-.15-.5*tf,.17)*band(tf,.04,.62,.10)+.0013*line(ph-1.75,.17)*band(tf,.10,.75,.10)+.0011*line(ph+1.5,.17)*band(tf,.08,.60,.10))*fo # long muscle of the thumb side, extensors, flexors
            mu+=.0011*line(ph-2.75,.12)*band(tf,.12,.95,.08)*fo # the ulna runs just under the skin
            if id=='patoso':
                kj,fj=D['knee'],D['J0']['foot.L'] if 'J0' in D else None
                if fj is not None:
                    tl,ph=turn_(kj,fj,(0,1,0));lo=z<kc[2]+.07
                    mu-=.0024*line(ph,.15)*band(tl,.08,.44,.08)*lo # the two heads of the calf
                    foot_=np.where(wrap(ph)<0,.56,.49);mu+=.0026*ss(foot_+.09,foot_-.09,tl)*ss(1.35,.95,abs(wrap(ph)))*ss(-.02,.12,tl)*lo # end higher outside than inside
                    mu+=.0026*line(ph,.20)*band(tl,.66,.96,.06)*lo;mu-=.0018*(line(ph-.75,.22)+line(ph+.75,.22))*band(tl,.66,.95,.07)*lo # heel cord
                    mu-=.0016*(line(ph-1.55,.16)+line(ph+1.65,.16))*band(tl,.12,.62,.10)*lo
                    mu+=.0022*(np.exp(-((X-.034)/.007)**2)+np.exp(-((X+.034)/.007)**2))*band(Zk,-.035,.075,.02)*ss(.0,.03,y-kc[1])*lo # hamstrings, either side of the hollow
            h+=1.9*mu;c=c*(1+np.clip(mu/.0024,-1,1)*.10)[:,None]*(1-np.clip(-mu/.0024,0,1)[:,None]*np.array([0,.035,.045])) # furrows sit in their own shade
            tn=np.exp(-((np.sin(y*150+3*a160))/.35)**2)*band(t2,hl-.075,hl-.01,.012)*(1-back_);h+=tn*.0006;ec=np.exp(-((A-el)**2).sum(1)/.030**2);h+=ec*(-.00035*np.exp(-(np.sin(t2*2*np.pi/.0075)/.4)**2)+.0025)
        put(M,c);hgt[M]=h;rough[M]=ro
    elif k=='jacket':
        if id=='nemo':
            c=np.tile(hexl(0xd99a26),(len(x),1));h=.00005*a2+.00002*f;ro=.50+.03*a40
            arm=band(along,.105,.160)*isarm;arb=band(along,.098,.167)*isarm;ch=band(z,hip+.300,hip+.352)*~isarm;chb=band(z,hip+.293,hip+.359)*~isarm
            for m,cc in((np.maximum(arb,chb),navy*1.1),(np.maximum(arm,ch),white)):c=c*(1-m[:,None])+cc*m[:,None]
            m=np.maximum(arm,ch);h+=m*.0004;ro=ro-.12*m
            cf=ss(Lu+.182,Lu+.184,along)*isarm;c=c*(1-cf[:,None])+navy*1.1*cf[:,None];hm=np.exp(-((z-hip+.004)/.0009)**2)*~isarm;h-=hm*.0004;c=c*(1-.22*hm)[:,None]
            fl=(1-ss(.031,.0325,abs(x-.006)))*front*(~isarm);h+=fl*.0011;st=np.exp(-((abs(x-.006)-.027)/.0009)**2)*front*(np.sin(z*2*np.pi/.006)>-.2)*(~isarm);h-=st*.00035;c=c*(1-.25*st[:,None])
            zp=np.exp(-((x+.027)/.0028)**2)*front*(~isarm);c=c*(1-zp[:,None])+ink*zp[:,None]
            for s in(-1,1): # pocket flaps
                px,pz=s*x-.105,z-(hip+.135);m=band(px,-.052,.052)*band(pz,-.028,.028)*front*(~isarm);h+=m*.0010;e=(band(px,-.047,.047,.0005)-band(px,-.0455,.0455,.0005))*band(pz,-.024,.024)*front;h-=np.clip(e,0,1)*.0003
            col_=ss(neck+.002,neck+.006,z)*(abs(x)<.12);h+=col_*.0006
            u,v=x/.062,(z-(hip+.236))/.042;m=(1-ss(.94,1.0,np.hypot(u,v)))*(y>.02)*(~isarm);c=c*(1-m[:,None])+white*m[:,None];d=(1-ss(.18,.23,abs(u*.7+v*.7)))*m;c=c*(1-d[:,None])+hexl(0x2f86b8)*d[:,None]
        elif id=='patoso': # plain cotton tee
            c=np.tile(hexl(0xdedfdc),(len(x),1));h=.00006*a2+.00004*f;ro=np.full(len(x),.95)
            hem=(abs(along-(.62*Lu-.016))<.0008)*isarm+(abs(z-hip)<.0008)*~isarm;cl=np.exp(-((z+.35*np.maximum(0,-y-.02)-(neck-.012))/.0010)**2)*(abs(x)<.11)*~isarm;h-=(hem+cl)*.0004;c=c*(1-.12*np.clip(hem+cl,0,1)[:,None])
        elif id=='wilmer': # ribbed vest, no longer white: sweat, diesel and rust off the hatch
            c=np.tile(hexl(0xcfcabb),(len(x),1));rib=np.cos(np.arctan2(x,.16)*2*np.pi/.022);h=.00022*rib+.00005*a2;ro=np.full(len(x),.95);c=c*(1+.05*rib)[:,None]
            sweat=np.clip(np.exp(-((x/.07)**2+((z-neck+.17)/.10)**2))*(.8+.3*a40)+np.exp(-((abs(x)-.16)/.04)**2)*np.exp(-((z-neck+.16)/.07)**2),0,1);c=c*(1-sweat[:,None]*np.array([.20,.24,.34]))
            oil=ss(.5,1.6,a40+.6*a8)*(.35+.4*ss(neck-.25,hip,z));c=c*(1-oil[:,None])+hexl(0x3d3428)*oil[:,None]
            wipe=np.exp(-(((x+.07)/.045)**2+((z-hip-.13)/.06)**2))*np.clip(.6+.35*a8+.2*a2,0,1)*front*.7;c=c*(1-wipe[:,None])+hexl(0x5b3018)*wipe[:,None]
        elif people[id].get('prenda')=='lino': # white linen shirt: slubbed weave, a short placket below the V and sleeves rolled above the elbow
            slub=np.sin(z*2*np.pi/.0017+1.3*a8)*.6+np.sin(x*2*np.pi/.0019+1.1*a2)*.4;c=np.tile(hexl(0xe9e7e0),(len(x),1))*(1+.035*slub+.02*a8)[:,None];h=.00009*slub+.00006*a2+.00004*f;ro=np.full(len(x),.96);zv=neck-.105
            roll=band(along,.90*Lu-.034,.90*Lu+.002,.0015)*isarm;h+=roll*(.0013+.0004*np.sin(along*2*np.pi/.011));c=c*(1-.10*(abs(along-(.90*Lu-.034))<.0010)*isarm)[:,None]
            hem=(abs(z-(hip-.032))<.0008)*~isarm;h-=hem*.0003;c=c*(1-.14*hem[:,None])
            pl=band(x,-.011,.011)*front*(z<zv+.01)*(z>zv-.13)*~isarm;h+=pl*.0006;st=np.exp(-((abs(x)-.0100)/.0006)**2)*pl;h-=st*.0004;c=c*(1-.12*st[:,None])
            for zb in np.arange(zv-.018,zv-.125,-.05):m=(1-ss(.0042,.0048,np.hypot(x,z-zb)))*front*~isarm;c=c*(1-m[:,None])+hexl(0xd9d2c0)*(1+.06*a2)[:,None]*m[:,None];h+=m*.0009;ro=ro*(1-m)+.5*m
        elif people[id].get('prenda')=='hippie': # hand-dyed cotton shirt with wooden buttons
            c=palms(np.where(isarm,along+.2,x),y,z,a2,a8,a40) if id=='nico' else tiedye(x,y,z,a8,a40,a160,isarm,along);h=.00007*np.sin(x*2*np.pi/.0016)*np.sin(z*2*np.pi/.0016)+.00005*a2+.00005*f;ro=np.full(len(x),.94);zv=neck-.135
            hem=(abs(along-(.80*Lu-.018))<.0008)*isarm+(abs(z-(hip-.032))<.0008)*~isarm;h-=hem*.0003;c=c*(1-.18*hem[:,None])
            pl=band(x,-.014,.014)*front*(z<zv+.01)*~isarm;h+=pl*.0007;st=np.exp(-((abs(x)-.0125)/.0006)**2)*pl;h-=st*.0004;c=c*(1-.18*st[:,None])
            for zb in np.arange(zv-.012,hip,-.082):m=(1-ss(.0050,.0056,np.hypot(x,z-zb)))*front*~isarm;hole=(np.hypot(abs(x)-.0014,z-zb)<.0007)*m;c=c*(1-m[:,None])+hexl(0x6b4526)*(1+.1*a2)[:,None]*(1-.8*hole)[:,None]*m[:,None];h+=m*.0011;ro=ro*(1-m)+.45*m
        elif id=='capitan': # reefer jacket in heavy wool
            c=np.tile(hexl(0x1b2940),(len(x),1));h=.00016*a2+.00009*f+.00008*a8;ro=np.full(len(x),.96);c=c*(1+.16*f+.12*a2)[:,None]
            ln=np.exp(-((x-.088)/.0016)**2)*front*(~isarm);h-=ln*.0007;fl=(1-ss(.0865,.088,x))*(x>-.2)*front*(~isarm);h+=fl*.0010
            for s in(-1,1):
                px,pz=s*x-.125,z-(hip+.095);m=band(px,-.05,.05)*band(pz,-.018,.018)*front*(~isarm);h+=m*.0012
            cf=(abs(along-(Lu+.165))<.001)*isarm;h-=cf*.0007
        elif id=='sito':
            c=shirt(np.where(isarm,z,x),y,z,a2,a8);h=.00005*np.sin(x*2*np.pi/.0014)*np.sin(z*2*np.pi/.0014)+.00004*a2;ro=np.full(len(x),.86);zv=neck-.165
            pl=band(x,-.014,.014)*front*(z<zv+.01)*~isarm;h+=pl*.0006
            for zb in np.arange(zv-.015,hip,-.075):m=(1-ss(.0045,.0050,np.hypot(x,z-zb)))*front*~isarm;c=c*(1-m[:,None])+hexl(0xf1ead8)*m[:,None];h+=m*.0010;ro=ro*(1-m)+.3*m
            cf=(abs(along-(Lu+.196))<.0008)*isarm;h-=cf*.0004
        elif id=='sobrina': # cream fleece with a short zip; navy binding at collar, cuffs and hem
            c=np.tile(hexl(0xe9e3d3),(len(x),1));h=.00022*a2+.00012*f+.00016*a8;ro=np.full(len(x),.98);c=c*(1+.05*f+.05*a2+.02*a8)[:,None];zl=neck-.125
            zp=np.exp(-(x/.0042)**4)*front*(z>zl)*~isarm;c=c*(1-zp[:,None])+navy*1.2*zp[:,None];h-=zp*.0006;ro=ro-.45*zp
            cf=band(along,Lu+.196,Lu+.40)*isarm;rib=np.cos(np.arctan2(y-wr[1],z-wr[2])*42);h=h*(1-.6*cf)+cf*.0005*rib
            for m in(ss(neck+.036,neck+.039,z)*(abs(x)<.14)*~isarm,band(along,Lu+.214,Lu+.40)*isarm,(1-ss(hip-.036,hip-.033,z))*~isarm):c=c*(1-m[:,None])+navy*1.25*m[:,None]
        elif id=='gabi': # white windbreaker: taped seams, zip and elastic cuffs
            c=np.tile(hexl(0xe4e6e6),(len(x),1));h=.00010*a40+.00003*a2;ro=.56+.03*a8;zl=neck-.24
            for q_ in((abs(y-.012)<.0010)*(~isarm),(abs(along-.012)<.0010)*isarm):h-=q_*.0005;c=c*(1-.16*q_[:,None])
            zp=band(x,-.0055,.0055,.0006)*front*~isarm;c=c*(1-zp[:,None])+hexl(0x8e9498)*zp[:,None]*(1-.35*(np.sin(z*2*np.pi/.0026)>0)*(abs(x)<.003))[:,None];h-=zp*.0004;fl=np.exp(-((abs(x)-.010)/.0007)**2)*front*~isarm;h-=fl*.0005;c=c*(1-.20*fl[:,None])
            co_=ss(neck+.018,neck+.022,z)*(abs(x)<.13)*~isarm;c=c*(1-co_[:,None])+hexl(0xa9aeb3)*co_[:,None]
            cf=band(along,Lu+.205,Lu+.40)*isarm;hm=(1-ss(hip+.018,hip+.021,z))*~isarm;rb=np.maximum(cf,hm);h+=rb*.0007*np.cos(np.where(isarm,np.arctan2(y-wr[1],z-wr[2])*26,x*2*np.pi/.007));c=c*(1-.06*rb)[:,None]
        elif id=='ventas': # coral windbreaker, unbranded: taped seams, full zip, stand collar and elastic cuffs
            c=np.tile(hexl(0xe2604d),(len(x),1));h=.00010*a40+.00003*a2;ro=.58+.03*a8;c=c*(1+.04*a40)[:,None]
            for q_ in((abs(y-.012)<.0010)*(~isarm),(abs(along-.012)<.0010)*isarm):h-=q_*.0005;c=c*(1-.14*q_[:,None])
            zp=band(x,-.0050,.0050,.0006)*front*~isarm;c=c*(1-zp[:,None])+hexl(0xd9d4c8)*zp[:,None]*(1-.30*(np.sin(z*2*np.pi/.0026)>0)*(abs(x)<.003))[:,None];h-=zp*.0004;fl=np.exp(-((abs(x)-.010)/.0007)**2)*front*~isarm;h-=fl*.0005;c=c*(1-.18*fl[:,None])
            co_=ss(neck+.018,neck+.022,z)*(abs(x)<.13)*~isarm;c=c*(1-.10*co_[:,None])
            cf=band(along,Lu+.205,Lu+.40)*isarm;hm=(1-ss(hip+.068,hip+.071,z))*~isarm;rb=np.maximum(cf,hm);h+=rb*.0007*np.cos(np.where(isarm,np.arctan2(y-wr[1],z-wr[2])*26,x*2*np.pi/.007));c=c*(1-.10*rb)[:,None]
        else: # half-zip fleece with a short pile
            c=np.tile(hexl(0x46423f),(len(x),1));h=.00022*a2+.00012*f+.00016*a8;ro=np.full(len(x),.98);c=c*(1+.13*f+.13*a2+.05*a8)[:,None];zl=neck-.125
            zp=np.exp(-(x/.0042)**4)*front*(z>zl);c=c*(1-zp[:,None])+ink*1.3*zp[:,None]*(1+.5*(np.sin(z*2*np.pi/.0024)>0))[:,None];h-=zp*.0006;ro=ro-.45*zp
            st=np.exp(-((abs(x)-.0085)/.0007)**2)*front*(z>zl-.004);h-=st*.0006;c=c*(1-.3*st[:,None])
            pl=band(x,-.004,.004)*band(z,zl-.014,zl)*front;c=c*(1-pl[:,None])+hexl(0x77787a)*pl[:,None];ro=ro*(1-pl)+.35*pl;h+=pl*.0008
            sm=np.exp(-((z-neck-.004)/.0010)**2)*(abs(x)<.12)*~isarm;h-=sm*.0007;c=c*(1-.25*sm[:,None])
            cf=band(along,Lu+.196,Lu+.40)*isarm;rb=cf;hm=np.exp(-((z-hip+.028)/.0008)**2)*~isarm;h-=hm*.0006;c=c*(1-.2*hm[:,None]);rib=np.cos(np.arctan2(y-wr[1],z-wr[2])*42);h=h*(1-.6*rb)+rb*.0005*rib;c=c*(1+rb*(.12*rib-.10))[:,None]
            # name stitched on the chest
            from PIL import ImageDraw,ImageFont
            im=Image.new('L',(900,150));ImageDraw.Draw(im).text((450,75),'INFIESTA',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',150),fill=255,anchor='mm');T=np.asarray(im,'f4')/255
            m=nd.map_coordinates(T,np.stack([(.5-(z+.18*(x-.093)-(neck-.115))/.0145)*150,(x-.050)/.086*900]),order=1)*front*~isarm;c=c*(1-m[:,None])+hexl(0xc9d65a)*(1+.2*np.sin((x+z)*2*np.pi/.0011))[:,None]*m[:,None];h+=m*.0006
        c=c*(1+.03*a40+.035*a160+.012*f)[:,None];put(M,c);hgt[M]=h;rough[M]=ro
    elif k=='trousers':
        c=np.tile(hexl({'bubba':0x27344b,'nico':0x8d7f66,'wilmer':0x3c5570,'sito':0x35547c,'capitan':0x20242b,'nemo':0x17263a,'gabi':0x1d2a3b,'infiesta':0xb9a988 if people[id].get('prenda')=='hippie' else 0x26344a,'patoso':0xc77f78,'sobrina':0x1d2a3b,'ventas':0x1b2638}[id]),(len(x),1));kz=D['knee'][2]
        h=.00007*a2+.00003*f
        sm=np.exp(-((y+.01)/.0012)**2)*(z<hip-.1);h-=sm*.0005;c=c*(1+.07*a40+.06*a160+.03*f)[:,None]
        if MADE or id in HANG or id in('nico','wilmer','bubba'):
            # worn cloth: pale on the thigh and the knee, darker along seams, with a stitched hem and soft folds
            J_=D['J'];az_=D['J']['foot.L'][2];hz_=az_+.012 if id!='patoso' else kz+.045;t_=np.arctan2(y-D['knee'][1],abs(x)-D['knee'][0]);jean=id in('infiesta','wilmer')
            wear=(np.exp(-((z-(hip-.17))/.13)**2)*.8+np.exp(-((z-kz-.01)/.06)**2))*ss(.02,-.05,y)*np.clip(.7+.25*a40+.2*a160,0,1.2);c=c*(1+(.55 if jean else .22)*wear)[:,None]
            # folds that start and die at different heights on each leg: evenly spaced they read as rings
            sd=np.sign(x);fold=0*z
            for n_,(zf,tf,lean,wide,amp) in enumerate(((.045,.4,.022,.010,1.),(.078,-1.7,-.030,.013,.8),(.112,2.3,.026,.012,.7),(.150,-.6,-.020,.016,.45))):
                zf=hz_+zf+.011*sd*(-1)**n_;dt=np.angle(np.exp(1j*(t_-tf*sd)));u_=(z-zf-lean*np.sin(dt)-.004*np.sin(3*dt+n_))/wide;fold=fold+amp*np.exp(-(dt/.95)**2)*(1.5*np.exp(-u_**2)-.9*np.exp(-((u_-1.5)/1.1)**2))
            wv=z+.010*np.sin(t_*2+.6);fold=fold+.6*np.sin(wv*2*np.pi/.047)*np.clip(.5+.6*np.sin(z*23+t_*1.7),0,1)*np.exp(-((z-kz)/.06)**2)
            low_=ss(hz_+.24,hz_+.17,z)*(id!='patoso')+.8*np.exp(-((z-kz)/.06)**2)*ss(-.02,.03,y-D['knee'][1]);h+=.0016*fold*low_;c=c*(1+.05*fold*low_)[:,None]
            st=np.exp(-((z-hz_-.022)/.0008)**2)+np.exp(-((z-hz_-.026)/.0007)**2)*(id!='infiesta')*0;h-=st*.0005;c=c*(1-.22*st)[:,None]
            if jean:tw=np.cos((x+y+z*1.6)*2*np.pi/.0021);h+=.00005*tw;c=c*(1+.07*tw)[:,None];s2=np.exp(-((y+.017)/.0008)**2)*(z<hip-.1);c=c*(1-.25*s2)[:,None]+hexl(0x9a7440)*(.25*s2)[:,None]
        if id=='sito': # washed denim: twill, pale thighs, double seams
            tw=np.sin((x*1.6+z)*2*np.pi/.0019);wash=np.exp(-((z-(kz+.13))/.13)**2)*front*np.clip(.55+.25*a40,0,1)+.45*np.exp(-((z-kz)/.05)**2)*front;c=c*(1+.10*tw+.07*a2)[:,None]*(1+.75*wash)[:,None];h+=.00006*tw
            for o_ in(.0055,.0085):st=np.exp(-((y+.01-o_)/.0005)**2)*(np.sin(z*2*np.pi/.004)>-.3)*(z<hip-.05);c=c*(1-st[:,None])+hexl(0xc68a45)*st[:,None]
        if id in('nico','wilmer'): # weeks on board: grime on the thighs and the seat, darker towards the hem
            dirt=np.clip(ss(.3,1.8,a40+.5*a8)*.5+.35*ss(kz,kz-.4,z)*np.clip(.6+.4*a40,0,1),0,.75);c=c*(1-dirt[:,None])+hexl(0x2b241c)*dirt[:,None]
        put(M,np.clip(c,0,1));hgt[M]=h;rough[M]=.78
    elif k in('hat','brim','brimlow','button','band','crown','visor','visorlow','cord','emblem','scarf','tail','vest','web','lapel','coat','frame') or k.startswith('gilt'):
        a=np.arctan2(q[:,0],-(q[:,1]-D['Hc'][1]));e=np.arctan2(q[:,2]-D['Hc'][2],np.hypot(q[:,0],q[:,1]-D['Hc'][1]));h=.00004*a2;ro=np.full(len(x),.95)
        if k=='hat' and id=='nemo':
            cw=(np.cos(a*62));row=np.cos(e*.1*2*np.pi/.0048+np.pi*(cw>0));h=.0007*cw+.00028*row*abs(cw)+.00012*a2+.00006*f;c=hexl(0x1d3350)*(1+.30*cw+.10*row+.10*f+.05*a40)[:,None]
        elif k=='hat' and id=='infiesta': # off-white felt with a bound edge
            c=hexl(0xe9e2d2)*(1+.020*a40+.018*a160+.03*f+.015*a8)[:,None];h=.00006*f+.00008*a2+.00005*a8;ro[:]=.93
        elif id=='bubba' and k in('hat','brim','brimlow'): # woven paper straw, bound at the edge, lined in dark cotton
            rr=np.hypot(q[:,0],q[:,1]-D['Hc'][1]);u_=a*.095/.0034;v_=(e*.095 if k=='hat' else rr)/.0034;wv=np.cos(2*np.pi*(u_+v_))*np.cos(2*np.pi*(u_-v_)*.5)
            if k=='brimlow':c=hexl(0x2a2620)*(1+.05*a8+.05*f)[:,None];h=.00005*f;ro[:]=.95
            else:
                c=hexl(0xc7a468)*(1+.16*wv+.07*a40+.05*a8+.04*f)[:,None];h=.00030*wv+.00005*f;ro[:]=.88
                rib=band(e,e.min()+.0,e.min()+.075,.004) if k=='hat' else 0*a;c=c*(1-.30*rib)[:,None];h=h+rib*.0005
                if k=='brim':ed=ss(rr.max()-.006,rr.max()-.004,rr);c=c*(1-ed[:,None])+hexl(0x2a2620)*ed[:,None];h=h*(1-ed)+ed*.0006
        elif k in('hat','brim','brimlow','button'):
            c=np.tile(hexl(0xb3a589 if id!='gabi' else 0xd6d2c4),(len(x),1));seam=0*a
            if k=='hat':
                for s in np.arange(6)*np.pi/3+np.pi/6:
                    d=np.angle(np.exp(1j*(a-s)))*.095*np.cos(e);seam=seam+np.exp(-(d/.0009)**2)+.5*np.exp(-((abs(d)-.0045)/.0006)**2)
                fr=(1-ss(.60,.62,np.hypot(a/.62,(e-.40)/.30)))*0;h-=.0004*np.clip(seam,0,1)
                st=band(e,.33+.0,.47,.006)*(abs(a)<.55);c=c*(1-st[:,None]*.35);h+=st*.0008
                if CARA:
                    import math;zc=np.degrees(e);co_=np.cos(a);ca=np.radians(6+(19-6)*np.maximum(0,co_)**1.6+(-9-6)*np.maximum(0,-co_)**1.4);w_=np.sqrt((a/.62)**2+((e-ca-.115)/.40)**2);op=(e-ca>.115)&(w_<1);alpha[M]=np.where(op,0,1);hm=np.maximum(band(w_,1.0,1.05,.004)*(e-ca>.10),band(e-ca,.100,.115,.003)*(abs(a)<.64));h+=hm*.0007;st=st*0;c=c*(1-.12*hm[:,None]);fr=band(e-ca,.0,.115,.004)*(abs(a)<.64)
                    c=c*(1-.07*(fr*np.cos(e*.1*2*np.pi/.0018))[:,None])
                bk=band(a,-.09,.09,.004)*(band(e-ca,.008,.107,.006) if CARA else band(e,.335,.465,.006))*(.25 if CARA else 1);c=c*(1-bk[:,None])+hexl(0xa9b0b4)*bk[:,None];ro=ro*(1-bk)+.35*bk
            else:
                rr=np.hypot(q[:,0],q[:,1]-D['Hc'][1]);h-=.0003*np.exp(-((np.mod(rr,.008)-.004)/.0006)**2)
            h=h+.00006*f;c=c*(1+.06*f+.07*a40+.05*a8)[:,None];ro=np.minimum(ro,.92)
        elif k=='frame' and id=='ventas':c=np.tile(hexl(0xe3b24e),(len(x),1));h=0*x;ro[:]=.35 # thin gold wire
        elif k=='band':
            c=hexl(0x101d31 if id=='capitan' else 0x111113)*(1+.22*np.cos(q[:,2]*2*np.pi/.0022))[:,None];h=.0001*np.cos(q[:,2]*2*np.pi/.0022)
        elif k=='crown':c=hexl(0xe4e4df)*(1+.02*a40+.015*a8+.02*f)[:,None];h=.00005*f+.00005*a2;ro[:]=.85
        elif k in('visor','visorlow'):c=np.tile(hexl(0x0c0d10),(len(x),1));h=0*x;ro[:]=.22 if k=='visor' else .7
        elif k=='cord' or k.startswith('gilt'):
            c=np.tile(hexl(0xc99a3c),(len(x),1));ro[:]=.32;h=.0005*np.sin(a*170+q[:,2]*900) if k=='cord' else -.0004*np.exp(-((np.hypot(q[:,0]-q[:,0].mean(),q[:,2]-q[:,2].mean())-.007)/.0008)**2)*0
        elif k=='emblem':
            d=q-D['emb'];rr=np.hypot(d[:,0],d[:,2]);an=np.arctan2(d[:,0],d[:,2]);S=rr.max()/1.0;w=np.pi/5;b=abs(np.mod(an+w,2*w)-w);star=S*.62*np.cos(np.pi/5*1.0)*.52/np.maximum(.2,np.cos(w-b)*.52+np.sin(w-b)*.0+(1-b/w)*-.0)*0
            pt=S*.66*(.42+.58*np.clip(1-b/w,0,1)**1.35);m=1-ss(-.0004,.0004,rr-pt);c=np.where(m[:,None]>.5,hexl(0x14243a),hexl(0xd0a23e));rm=ss(S*.84,S*.88,rr);h=.0008*rm+.0005*m;ro[:]=.38
        elif k in('scarf','tail'):
            w=np.cos(q[:,2]*2*np.pi/.0042+2*np.cos(a*3));h=.0004*w+.0002*a2+.00008*f;c=hexl(0xa32a22)*(1+.14*w+.12*f+.08*a2)[:,None]
        elif k=='lapel' and id=='sito':
            c=shirt(x+.6*z,y,z,a2,a8);h=.00004*a2;ro[:]=.86
        elif k=='lapel':
            c=palms(x+.5*z,y,z,a2,a8,a40) if id=='nico' else tiedye(x,y,z,a8,a40,a160,isarm&False,along);h=.00007*np.sin(x*2*np.pi/.0016)*np.sin(z*2*np.pi/.0016)+.00005*a2;ro[:]=.94
        elif k=='coat': # worn brown leather, knitted hem and cuffs, brass zip
            cr=np.clip(1-abs(n8[M]+.6*n2[M])*2.2,0,1);wear=np.clip(.5*a40+.5*a160,-1,1);c=hexl(0x5b3119)*(1+.13*wear+.05*a8+.03*f)[:,None];h=-.00032*cr+.00006*a2+.0002*a40;c=c*(1+.22*cr*(wear>0))[:,None];ro[:]=.47+.08*wear-.05*cr
            for q_ in((abs(y-.012)<.0011)*~isarm,(abs(along-.014)<.0011)*isarm,(abs(z-(neck-.115))<.0011)*~isarm):h=h-q_*.0007;c=c*(1-.35*q_)[:,None]
            rb=np.maximum((1-ss(hip+.058,hip+.061,z))*~isarm,ss(Lu+.176,Lu+.179,along)*isarm);rib=np.cos(np.where(isarm,np.arctan2(y-wr[1],z-wr[2])*34,(np.where(abs(y-.0)<.09,y,x))*2*np.pi/.0062));c=c*(1-rb[:,None])+hexl(0x2b1a12)*(1+.30*rib+.08*f)[:,None]*rb[:,None];h=h*(1-rb)+rb*.0007*rib;ro=ro*(1-rb)+.95*rb
            gp=.034+.036*ss(neck-.30,neck-.02,z);zp=band(abs(x)-gp,-.004,.0045,.0008)*front*~isarm*(1-rb);c=c*(1-zp[:,None])+hexl(0xb08a45)*(1+.4*(np.sin(z*2*np.pi/.0026)>0))[:,None]*zp[:,None];ro=ro*(1-zp)+.35*zp;h+=zp*.0006
        elif k=='web':
            wv=np.cos(x*2*np.pi/.0024)*np.cos(z*2*np.pi/.0024);c=hexl(0x15171a)*(1+.3*wv+.1*a8)[:,None];h=.00016*wv;ro[:]=.72;m=band(abs(x),.0,.026)*band(z,hip+.150,hip+.200)*front;c=c*(1-m[:,None])+hexl(0x2a2d30)*m[:,None];h+=m*.0016;ro=ro*(1-m)+.38*m
        elif k=='vest' and id in('gabi','patoso'): # gas jacket, black or red: piped cover, webbing loop and red pull
            c=hexl(0x17191c if id=='gabi' else 0xb3202a)*(1+.05*a40+.07*f+.05*a8)[:,None];h=.00007*np.sin(x*2*np.pi/.0018)*np.sin(z*2*np.pi/.0018)+.00004*a2;ro[:]=.74;cc=.070+.012*ss(neck-.20,neck-.02,z);e_=abs(abs(x)-cc)
            pp=np.exp(-((e_-.031)/.0013)**2)*front;h+=pp*.0009;c=c*(1-pp[:,None])+hexl(0x3a3f45 if id=='gabi' else 0x17191c)*pp[:,None]
            for zb in(neck-.12,hip+.215):m=band(z,zb-.010,zb+.010)*front;h+=m*.0008;c=c*(1+.5*m*np.cos(x*2*np.pi/.0024))[:,None]
            rt=band(z,neck-.165,neck-.160)*front*(e_<.024)*(x>0);c=c*(1-rt[:,None])+hexl(0xd7dadb)*rt[:,None];pull=(1-ss(.006,.007,np.hypot(x+.082,(z-(hip+.185))*.6)))*front;c=c*(1-pull[:,None])+hexl(0xc8281e if id=='gabi' else 0xe0b13a)*pull[:,None];ro=ro*(1-pull)+.4*pull
        elif k=='vest':
            c=np.tile(hexl(0xc92f22),(len(x),1));h=.00006*a2+.00004*f;ro[:]=.62;wb=np.zeros(len(x))
            for lo in(.115,.245):wb=np.maximum(wb,band(z,hip+lo,hip+lo+.034))
            up=band(abs(x),.112,.140)*(z>hip+.262);wb=np.maximum(wb,up);weave=np.cos(x*2*np.pi/.0024)*np.cos(z*2*np.pi/.0024);c=c*(1-wb[:,None])+ink*1.35*wb[:,None]*(1+.25*weave[:,None]);h+=wb*(.0012+.00012*weave);ro=ro*(1-wb)+.8*wb
            zp=np.exp(-((abs(x)-.0075)/.0035)**2)*front*(z<neck-.08);c=c*(1-zp[:,None])+ink*zp[:,None]
            rf=band(abs(x),.100,.152)*band(z,hip+.352,hip+.384)*(not CARA);c=c*(1-rf[:,None])+hexl(0xd9dcd9)*rf[:,None]*(1+.05*weave[:,None]);ro=ro*(1-rf)+.4*rf
            bk=np.maximum.reduce([band(abs(x),.012,.052)*band(z,hip+lo-.004,hip+lo+.038)*front for lo in(.115,.245)]);c=c*(1-bk[:,None])+hexl(0x20262b)*bk[:,None];h+=bk*.002;ro=ro*(1-bk)+.42*bk;c=c*(1+.035*a40+.03*a160)[:,None]
        put(M,c);hgt[M]=h;rough[M]=ro
    elif k=='shoes':
        c=lin(tex(f'outfit_{SHOE[id]}.jpg',uv));c=c*(.80 if id not in('infiesta','capitan') else 1.);put(M,c*(1+.06*a40)[:,None]);rough[M]=.62;hgt[M]=.00004*a2
    elif k=='eyes':
        c=lin(tex(f"eyes_{people[id]['eye']}.png",uv));w=c.min(1);c=c*np.where(w>.35,.66 if CARA else .95,1.15 if CARA else 1.35)[:,None]*np.where((w>.35)[:,None],np.array([[1,.95,.90]]),1)
        if CARA:
            # the stock brown is a red one: calm it, then ring, depth and a glint
            g=c.mean(1,keepdims=True);iris=w[:,None]<=.35;k_,tn=(.22,(1.1,1,.85)) if id=='infiesta' else (.42,(1.02,.92,.70));c=np.where(iris,g+(c-g)*k_*np.array([tn]),np.clip(c*1.22,0,.80))
            c=np.where(iris,c*np.array([tn if id!='infiesta' else (1,1,1)])*1.15,c)
            for s_ in(-1,1):
                E_=(q[:,0]*s_>0);j=E_&(w<=.30)&(q[:,1]<np.quantile(q[E_,1],.35));o_=q[j].mean(0);r_=np.hypot(q[:,0]-o_[0],q[:,2]-o_[2])
                R_=np.quantile(r_[j],.97);lb=np.exp(-((r_-R_*.96)/(R_*.10))**2)*E_*(q[:,1]<o_[1]+.004);c=c*(1-.55*lb[:,None])
                gl=(1-ss(R_*.13,R_*.22,np.hypot(q[:,0]-o_[0]-R_*.30,q[:,2]-o_[2]-R_*.38)))*E_*(q[:,1]<o_[1]+.004);c=c*(1-gl[:,None])+.95*gl[:,None]
        put(M,c);rough[M]=.07;hgt[M]=0
valid=pid>=0
# contact shadow, a little warmer on skin than on cloth
ao=np.clip(Z['ao'],0,1);ao=.30+.70*ao # arms move away: what was hidden must not stay black
sk=np.isin(pid,[part['head'],part['arms']])
# the fist the model was baked with leaves bars across the fingers once it opens
q_=Z['R'];A_=np.stack([abs(q_[...,0]),q_[...,1],q_[...,2]],-1);f_=ss(.035,.075,(A_-wr)@((wr-el)/np.linalg.norm(wr-el)))*(pid==part['arms'])*(q_[...,2]>hip-.25)*(abs(q_[...,0])>sh[0]+.1);ao=ao+(1-ao)*.72*f_
# the lap, the groin and the hollow of the knee open when the person stands: keep only a hint of their folds
HIDE=np.zeros(ao.shape);x_,y_,z_=(q_[...,i] for i in range(3))
if MADE or id in HANG:
    kz_=D['knee'];front=ss(.05,.0,y_)
    end_=D['J']['foot.L'][2]+.012 if id!='patoso' else kz_[2]+.045 # hems
    HIDE=np.where(pid==part['jacket'],(1.25*ss(neck-.16,neck-.26,z_) if id in HANG else ss(hip+.16,hip+.08,z_))*(abs(x_)<.26)*front,0)+np.where(pid==part['trousers'],np.maximum(1.4*ss(hip-.25,hip-.13,z_),np.exp(-((z_-kz_[2])/.075)**2)*ss(kz_[1]-.03,kz_[1]+.02,y_)+1.3*ss(end_+.075,end_+.045,z_)),0)
    if id in('nemo','capitan'):HIDE=np.maximum(HIDE,np.where(pid==part['jacket'],np.maximum(np.exp(-(((A_-el)**2).sum(-1)/.065**2)**2)*.95,1.3*np.exp(-((A_-sh-np.array([-.015,0,-.085]))**2).sum(-1)/.085**2)),0)) # the arm was baked bent
    if id=='patoso':HIDE=np.maximum(HIDE,np.where(pid==part['jacket'],1.5*np.exp(-(((A_-sh-np.array([-.02,0,-.115]))/np.array([.075,.12,.095]))**2).sum(-1)**2),0)) # the tee was folded under the arm
    if id!='patoso':HIDE=np.where(pid==part['trousers'],np.maximum(HIDE,2.2*np.exp(-((z_-kz_[2])/.085)**4)*ss(kz_[1]-.045,kz_[1]+.0,y_)),HIDE)
    # the folds of the bent knee turn the corner to the inside of the leg
    if id!='patoso':HIDE=np.where(pid==part['trousers'],np.maximum(HIDE,2*np.exp(-((z_-kz_[2])/.10)**4)*ss(abs(kz_[0])-.005,abs(kz_[0])-.04,abs(x_))),HIDE)
    ao=ao+(1-ao)*np.minimum(1,.9*HIDE)
if MADE:ao=np.where(pid==part['head'],ao+(1-ao)*.7,ao) # shaded by a jaw that is no longer there
eye=pid==part.get('eyes',-9);k=np.where(sk,.62,.80)[...,None]*np.where(eye,.75 if CARA else .35,1)[...,None];A=1-(1-ao[...,None])*k
A=np.where(sk[...,None],np.stack([A[...,0]**.75,A[...,0]**1.05,A[...,0]**1.08],-1),A);col=np.clip(col*A,0,1)
# relief: folds plus painted height, in tangent space
D_=np.zeros((SZ,SZ),'f4')
for n,i in part.items():D_[pid==i]=pxm[n]
def grad(ax):
    d=np.roll(hgt,-1,ax)-np.roll(hgt,1,ax);ok=(np.roll(pid,-1,ax)==pid)&(np.roll(pid,1,ax)==pid);return np.where(ok,d*.5,0)*D_
gx,gy=grad(1),-grad(0);n=Z['n']*2-1;n[~valid]=(0,0,1);n[np.linalg.norm(n,axis=2)<.3]=(0,0,1);n[...,:2]*=1-np.minimum(1,.8*HIDE)[...,None]
lim=lambda g:g/np.sqrt(1+(g/.9)**2)
n=np.stack([n[...,0]/np.maximum(.25,n[...,2])-lim(gx),n[...,1]/np.maximum(.25,n[...,2])-lim(gy),np.ones((SZ,SZ))],-1);n/=np.linalg.norm(n,axis=2,keepdims=True)
# bleed the islands outwards so mip levels never pull in the background
idx=nd.distance_transform_edt(~valid,return_distances=False,return_indices=True);col=col[idx[0],idx[1]];n=n[idx[0],idx[1]];ro=np.clip(rough,.04,1)[idx[0],idx[1]];alpha=alpha[idx[0],idx[1]]
if CARA and not MADE:
    from hair import strip,STRIP
    nr=int(SZ*STRIP);n[:nr]=(0,0,1);ro[:nr]=.60;alpha[:nr]=1
elif not CARA:col[:int(SZ*.013)]=1;n[:int(SZ*.013)]=(0,0,1);ro[:int(SZ*.013)]=.55
sr=np.where(col<=.0031308,col*12.92,1.055*col**(1/2.4)-.055)
import os;os.makedirs(OUT,exist_ok=True)
rgb=(sr*255+.5).astype('u1')
if CARA and not MADE:
    # strands live in their own small map, shared by everybody
    v_,a_=strip();L_=(np.clip(v_,0,1)*255+.5).astype('u1');Image.fromarray(np.dstack([L_,L_,L_,(a_*255+.5).astype('u1')])).save(OUT+'pelo.webp',quality=88,method=5,exact=True)
if CARA and not MADE:rgb=np.dstack([rgb,(np.clip(alpha,0,1)*255+.5).astype('u1')])
rel=(np.stack([n[...,0]*.5+.5,n[...,1]*.5+.5,ro],-1)*255+.5).astype('u1')
if MADE:hr,hn=cp.maps();rgb=np.concatenate([rgb,hr]);rel=np.concatenate([rel,hn]) # body above, head below
Image.fromarray(rgb).save(OUT+id+'-color.webp',quality=82,method=5,exact=True)
# red, green: tangent normal; blue: roughness (z is rebuilt in the shader)
Image.fromarray(rel).save(OUT+id+'-relief.webp',quality=84,method=5)
# geometry
app=lambda v:np.stack([-v[...,0],v[...,2],v[...,1]],-1)
P=[];N=[];U=[];C=[];W=[];F=[];K=[];o=0;groups={}
# fourth byte of the normal: texels per metre over 20, + skin, - cloth, 0 the rest
SOFT=('jacket','trousers','hat','vest','web','lapel','scarf','tail','band','crown','brim','brimlow')
METAL=('gilt','emblem') if id=='pirata' else () # a full -127 tells the shader it is polished
if id in('pirata','sito'):SOFT+=('coat','skirt','waistcoat','sash','cuff','knot')
def weft(k):return -127 if k in METAL or(id=='capitan' and k.startswith('gilt')) else max(1,min(127,round(pxm[k]/20)))*(1 if k in('head','arms') else -1 if k in SOFT and not(k=='hat' and id=='infiesta') else 0)
nb=len(D['bones'])
for k,I in D['info'].items():
    T=I['T'];u=I['uv'];key=np.concatenate([T.reshape(-1,1).astype(float),np.round(u.reshape(-1,2)*65535)],1);un,inv=np.unique(key,axis=0,return_inverse=True);v=un[:,0].astype(int)
    P.append(I['q'][v]);N.append(I['N'][v]);U.append(un[:,1:]/65535);C.append(np.full((len(v),4),255));W.append(I['W'][v]);K.append(np.full(len(v),weft(k)));F.append(inv.reshape(-1,3)+o);o+=len(v)
if MADE:
    U=[np.c_[u[:,0],.5+.5*u[:,1]] for u in U];q_,n_,u_,f_,w_,k_=cp.mesh(D);P.append(q_);N.append(n_);U.append(np.c_[u_[:,0],.5*u_[:,1]]);C.append(np.full((len(q_),4),255));W.append(w_);K.append(k_);F.append(f_+o);o+=len(q_)
body=sum(map(len,F))
head=np.zeros(nb);head[D['bones'].index('head')]=1
hv=[];hf=[]
def mane(v): # long hair: with the head down to the chin, then with the neck, and on the shoulders with the chest
    z=v[:,2]-D['J']['neck'][2];a=ss(.0,.07,z);b=ss(-.075,-.02,z)*(1-a);W_=np.zeros((len(v),nb));W_[:,D['bones'].index('head')]=a;W_[:,D['bones'].index('neck')]=b;W_[:,D['bones'].index('chest')]=1-a-b;return W_
sr1=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
# sixteen-bit indices: thin the hair if the person would not fit
room=(65000-o)/max(1,sum(len(s['v']) for _,s in D['hs']))
for k,s in D['hs']:
    if room<1:
        ok=np.random.default_rng(9).random(s['r'].max()+1)<room*.99;kv=ok[s['r']];mp=np.cumsum(kv)-1;kf=kv[s['f'][:,0]];rr=np.cumsum(ok)-1
        s=dict(uv=s['uv'][kv] if 'uv' in s else None,v=s['v'][kv],n=s['n'][kv],c=s['c'][kv],r=rr[s['r'][kv]],f=mp[s['f'][kf]])
    v=s['v'];P.append(v);N.append(s['n']);U.append(np.where(s['uv'][:,1:]<0,[[.5,1-STRIP*.965]],np.c_[s['uv'][:,0],1-s['uv'][:,1]*.92*STRIP]) if CARA else np.tile([.5,1-.005],(len(v),1)));C.append(np.c_[np.clip(s['c'],0,1)*255,np.full(len(v),255)]);W.append(mane(v) if people[id].get('melena') and k=='scalp' else np.tile(head,(len(v),1)));K.append(np.zeros(len(v)));f=s['f']+o;
    # shuffle whole strands so a shorter draw range thins the hair evenly
    r=s['r'][s['f'][:,0]];perm=rng.permutation(r.max()+1);hf.append((f,perm[r]/len(perm)));o+=len(v)
if hf:f=np.concatenate([a for a,_ in hf]);w=np.concatenate([b for _,b in hf]);F.append(f[np.argsort(w,kind='stable')])
P,N,U,C,W=(np.concatenate(a) for a in(P,N,U,C,W));K=np.concatenate(K);F=np.concatenate(F)
print(id,'verts',len(P),'tris',len(F),'body',body)
assert len(P)<65536
P=app(P);N=app(N);lo,hi=P.min(0),P.max(0)
top=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,top,1);w/=w.sum(1,keepdims=True);wi=np.floor(w*255+.5).astype(int);wi[:,0]+=255-wi.sum(1)
J={k:[round(float(c),5) for c in app(np.asarray(v))] for k,v in D['J'].items()}
arr={'position':np.round((P-lo)/(hi-lo)*65535).astype('<u2'),'normal':np.c_[np.round(N*127),K].astype('i1'),'uv':np.round(np.clip(U,0,1)*65535).astype('<u2'),'colour':C.astype('u1'),'skin':top.astype('u1'),'weight':wi.astype('u1'),'index':F.astype('<u2')}
off=0;H={};B=b''
for k,a in arr.items():b=a.tobytes();b+=b'\0'*(-len(b)%4);H[k]=[off,a.nbytes];off+=len(b);B+=b
j=json.dumps({'bones':D['bones'],'joints':J,'vertices':len(P),'indices':F.size,'body':body*3,**({'tall':2} if MADE else {'hair':STRIP} if CARA else {}),**({'melena':1} if people[id].get('melena') else {}),'box':[lo.round(5).tolist(),hi.round(5).tolist()],'arrays':H},separators=(',',':')).encode();j+=b' '*(-len(j)%4)
open(OUT+id+'.bin','wb').write(struct.pack('<II',0x31475254,len(j))+j+B)
