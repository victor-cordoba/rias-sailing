"""Joins the generated head to the painted body: skin tone, maps and mesh."""
import sys,math,numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from mh import TMP
from people import people
import cuello
id=sys.argv[1];K=np.load(f'{TMP}/cabeza-{id}.npz');SZ=K['colour'].shape[0]
S=K['colour'].astype('f4')/255;q,N,T,uv,M=K['q'],K['N'],K['T'],K['uv'].astype(float),K['marks']
OWN=people[id]['cabeza']
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def texels():
    """Position of every texel of the head, and which ones are used."""
    R=np.zeros((SZ,SZ,3),'f4');ok=np.zeros((SZ,SZ),bool);U=np.stack([uv[...,0]*SZ-.5,(1-uv[...,1])*SZ-.5],-1)
    for t,f in zip(U,T):
        a,b,c=t;x0,y0=np.maximum(0,np.floor(t.min(0)-1)).astype(int);x1,y1=np.minimum(SZ-1,np.ceil(t.max(0)+1)).astype(int);den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(den)<1e-9:continue
        Y,X=np.mgrid[y0:y1+1,x0:x1+1];l1=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den;l2=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;l3=1-l1-l2;m=(l1>=-.02)&(l2>=-.02)&(l3>=-.02)
        R[Y[m],X[m]]=np.stack([l1[m],l2[m],l3[m]],1)@q[f];ok[Y[m],X[m]]=True
    return R,ok
R,ok=texels();warm=S[...,0]-S[...,2]
chin=M[152];slant=lambda p:cuello.slant(p,chin,OWN);VISOR=ok&cuello.fill(uv[cuello.brim(K,T)],SZ)
oval=np.linalg.norm((R-(M[1]+[0,.055,.012]))/[.082,.082,.085],axis=2)
SKIN=ok&(warm>.13)&(S[...,0]>OWN.get('sombra',.33))&(oval<1.45)
if OWN.get('placas'):SKIN&=R[...,1]<M[152][1]+.088 # only hair hangs over this nape
srgb=lambda m:np.where(m<=.0031308,m*12.92,1.055*np.maximum(m,1e-9)**(1/2.4)-.055)
hexa=lambda h:np.array([h>>16&255,h>>8&255,h&255])/255.
S0=S
if 'piel' in OWN:
    # sunburn and the cast of the photograph, eased on everything warm
    now=np.median(lin(S[SKIN&(oval<1)]),0);w=nd.gaussian_filter((np.clip((S[...,0]-S[...,1]-.03)/.06,0,1)*ok).astype('f4'),1.5)[...,None];S=np.clip(srgb(lin(S)*(1+w*(lin(hexa(OWN['piel']))/now-1))),0,1)
# tone along the open edge of the neck, and of the whole face
E=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1);e_,n_=np.unique(E,axis=0,return_counts=True);rim=np.unique(e_[n_==1]);TOP=M[1][2]+(0 if OWN.get('placas') else .035);rim=rim[q[rim,2]<TOP]
if 'bajo' in OWN:rim=rim[slant(q[rim])<.012] # the hair is cut open under the hat, and so are the lips: only the throat counts
edge=cKDTree(q[rim])
gap=np.full((SZ,SZ),9.,'f4');k=ok&(R[...,2]<TOP);gap[k]=edge.query(R[k])[0]
bright=.72*np.median(S.mean(2)[SKIN&(oval<1)]);TAN=SKIN|(ok&(warm>.11)&(R[...,2]<TOP)&(not OWN.get('placas')));near=TAN&(gap<.030)&(gap>.0015)&(S.mean(2)>bright);print('borde',near.sum());tree=cKDTree(R[near]);tone=lin(S[near]);face=np.median(lin(S[SKIN&(oval<1)]),0);neck=.55*np.median(tone,0)+.45*face*[.92,.86,.83]
def match(c,p,rel):
    """Stock skin keeps its detail and takes the tone of the head."""
    rel=1+(rel-1)*.55
    if p is None:return face*[.94,.90,.88]*rel
    d,i=tree.query(p,400);local=tone[i].mean(1);w=np.exp(-(d[:,0]/.022)**2)[:,None]*(1-np.clip((p[:,1]-chin[1]-.055)/.025,0,1)[:,None] if OWN.get('placas') else 1);return (local*w+neck*(1-w))*rel
def lids():
    from hair import LID_R,LID_L,LOW_R,LOW_L
    from PIL import Image,ImageDraw
    e=np.zeros((SZ,SZ),bool)
    for up,lo in((LID_R,LOW_R),(LID_L,LOW_L)):
        P=np.r_[M[up],M[lo][::-1]][:,[0,2]];c=P.mean(0);a=np.arctan2(*(P-c).T);P=P[np.argsort(a)];im=Image.new('L',(400,200));lo_,s=c-[.02,.01],1e4;ImageDraw.Draw(im).polygon([tuple((x-lo_)*s) for x in P],fill=1);im=np.asarray(im)
        x=((R[...,0]-lo_[0])*s).astype(int);z=((R[...,2]-lo_[1])*s).astype(int);k=ok&(x>=0)&(x<400)&(z>=0)&(z<200)&(R[...,1]<M[up][:,1].max()+.01);e[k]|=im[z[k],x[k]]>0
    return e
def maps():
    c=S.copy();lum=c.mean(2);sat=(c.max(2)-c.min(2))/np.maximum(.02,c.max(2));hair=ok&~SKIN&(oval>.93)
    # loose locks came out grey: give them the brown of the rest
    good=hair&(sat>.24)&(lum>.12)&(lum<.6);brown=np.median(c[good]/lum[good][:,None],0) if good.any() else np.array([1.2,.98,.82])
    g=np.clip((lum-.20)/.12,0,1)*np.clip((.26-sat)/.10,0,1)*hair;g=nd.gaussian_filter(g.astype('f4'),1.2)[...,None];c=c*(1-g)+np.clip(brown*(.20+.52*lum[...,None]),0,1)*g
    back=R[...,1]>M[234][1]-.028
    if 'gorra' in OWN: # one cloth all round, with the shading it came with
        d=S0[...,0]-S0[...,1];ear=M[234];z_=np.interp(R[...,1],[M[10][1],ear[1]-.012,ear[1]+.02,ear[1]+.05],[M[10][2]-.012,M[127][2]+.018,M[127][2]+.004,ear[2]-.05])
        cap=ok&(d<.06)&(lum>.17)&(R[...,2]>z_)|VISOR;w=nd.gaussian_filter(nd.binary_closing(cap,iterations=2).astype('f4'),1.)[...,None];t=hexa(OWN['gorra']);c=c*(1-w)+np.clip(t*(.25+.75*lum[...,None]/np.median(lum[cap])),0,1)*w
        side=ok&~cap&back&(R[...,1]>ear[1]-.017)&(d<.06)&(lum>.13)&(R[...,2]<=z_);w=nd.gaussian_filter(side.astype('f4'),1.)[...,None];c=c*(1-w)+np.array([.17,.13,.11])*(.6+lum[...,None])*w # white glints on the sideburn
        # the temple faded to grey: skin again
        pale=ok&~cap&~side&(R[...,1]>M[10][1]+.02)&(R[...,2]>M[0][2])&(R[...,2]<z_)&(lum>.20);w=(nd.gaussian_filter(pale.astype('f4'),3.)*np.clip((lum-.18)/.16,0,1)*np.clip((.20-(c[...,0]-c[...,2]))/.10,0,1))[...,None];t=hexa(OWN['piel']);c=c*(1-w)+np.clip(t*(lum[...,None]/np.median(lum[SKIN&(oval<1)])),0,1)*w
    if 'pelo' in OWN:
        k=ok&(warm<.10)&((oval>.96)|(R[...,2]>M[10][2]-.004))&(('bajo' not in OWN)|(R[...,1]>M[234][1])|(lum<.30)&(R[...,2]>chin[2]+.03));w=nd.gaussian_filter(k.astype('f4'),1.5)[...,None];c=c*(1-w)+np.clip(hexa(OWN['pelo'])*(.45+1.5*lum[...,None]),0,1)*w
    # the last centimetre fades into the averaged tone the neck is painted with
    scrap=ok&((gap<.022)|(OWN.get('placas',False)&(R[...,2]<M[1][2]-.012)))&(warm<.10)&(lum>.26)&(R[...,1]>M[172][1])&~VISOR&('bajo' not in OWN);c[scrap]=np.array([.19,.14,.11])*(.6+.8*lum[scrap][:,None])
    if OWN.get('placas'):k=ok&(R[...,1]>M[152][1]+.075)&(R[...,2]<M[1][2]-.010)&(lum>.30)&(warm<.12);c[k]=np.array([.20,.145,.11])*(.6+.6*lum[k][:,None])
    W_=.016 if OWN.get('placas') else .026;k=(gap<W_)&(TAN|(warm>.19))&((S.mean(2)>bright)|OWN.get('placas',False));d,i=tree.query(R[k],400);t=np.clip(1-gap[k]/W_,0,1)[:,None];t=t*t*(3-2*t);m=tone[i].mean(1);m=srgb(m);c[k]=c[k]*(1-.9*t)+m*.9*t
    if OWN.get('placas'): # behind the ear the tone of the neck, and shade between the locks of the nape
        y,z=R[...,1]-chin[1],R[...,2]-chin[2];w=(ok&(c[...,0]-c[...,2]>.10))*np.clip((.092-z)/.012,0,1)*np.clip((y-.055)/.025,0,1);w=nd.gaussian_filter(w.astype('f4'),1.)[...,None];c=c*(1-w)+srgb(neck)*w
        w=(ok&(c.mean(2)>.22)&(c[...,0]-c[...,2]>.08))*np.clip((y-.118)/.01,0,1)*np.clip((z-.060)/.006,0,1)*np.clip((.125-z)/.01,0,1);w=nd.gaussian_filter(w.astype('f4'),1.)[...,None];c=c*(1-w)+np.array([.15,.105,.08])*w
    eye=nd.gaussian_filter(lids().astype('f4'),1.2)
    r=K['rough'].astype('f4')/255;r=np.where(SKIN,.52,np.clip(r,.55,.8));r=r*(1-eye)+.10*eye
    i=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True)
    c=c[i[0],i[1]];r=r[i[0],i[1]];n=K['relief'][i[0],i[1]]
    n=n.astype('f4');n[...,:2]=127.5+(n[...,:2]-127.5)*(1-.8*eye[...,None])
    return (c*255+.5).astype('u1'),np.dstack([n[...,0],n[...,1],r*255]).astype('u1')
def mesh(D):
    global T,uv
    ce=np.clip((uv.mean(1)*[1,-1]+[0,1])*SZ,0,SZ-1).astype(int);keep=~cuello.scraps(q[T].mean(1),S[ce[:,1],ce[:,0]],M,OWN);T,uv=T[keep],uv[keep]
    key=np.concatenate([T.reshape(-1,1).astype(float),np.round(uv.reshape(-1,2)*65535)],1);un,inv=np.unique(key,axis=0,return_inverse=True);v=un[:,0].astype(int);p=q[v];f=inv.reshape(-1,3)
    x=np.clip((un[:,1]/65535*SZ).astype(int),0,SZ-1);y=np.clip(((1-un[:,2]/65535)*SZ).astype(int),0,SZ-1)
    # rigid with the skull, easing into the neck at the cut
    nb=len(D['bones']);h=np.zeros(nb);h[D['bones'].index('head')]=1;h_=h.copy();g=D['G'][cKDTree(D['B']).query(p,6)[1]].mean(1);w=np.clip(slant(p)/.06,0,1)[:,None];w=w*w*(3-2*w);w=np.where((p[:,1]<chin[1]+.045)[:,None],np.maximum(w,.0),w);w[v>=(int(K['visera']) if 'visera' in K else 1<<30)]=1;W=h*w+g*(1-w);W/=W.sum(1,keepdims=True)
    # texels per metre over 20 on skin, so pores keep their size
    a=uv[:,1]-uv[:,0];b=uv[:,2]-uv[:,0];A2=abs(a[:,0]*b[:,1]-a[:,1]*b[:,0]).sum();A3=np.linalg.norm(np.cross(q[T[:,1]]-q[T[:,0]],q[T[:,2]]-q[T[:,0]]),axis=1).sum()
    sk=SKIN[y,x]&(oval[y,x]<1.2)
    n_,uv_,k_=N[v],un[:,1:]/65535,np.where(sk,min(127,round(3000/20)),0)
    if OWN.get('placas'): # between the locks one looked into an empty head: dark lining behind them
        a=np.radians(np.arange(-115,116,10));z=np.arange(.068,.165,.009);c0=chin+[0,.10,0];d=p-c0;pa,pr=np.arctan2(d[:,0],d[:,1]),np.hypot(d[:,0],d[:,1]);G=np.full((len(z),len(a)),np.nan)
        for i,h in enumerate(z):
            for j,t in enumerate(a):
                m=(abs(pa-t)<.10)&(abs(d[:,2]-h)<.007)&(pr>.045)
                if m.sum()>3:G[i,j]=np.percentile(pr[m],50)-.011
        G=np.where(np.isnan(G),np.nanmedian(G),G);G=nd.gaussian_filter(nd.median_filter(G,3,mode='nearest'),.8,mode='nearest');G[0]=.6*G[1]
        g=c0+np.stack([G*np.sin(a),G*np.cos(a),np.repeat(z[:,None],len(a),1)],-1);gn=np.stack([np.repeat(np.sin(a)[None],len(z),0),np.repeat(np.cos(a)[None],len(z),0),0*G],-1)
        I=np.arange(G.size).reshape(G.shape);A_,B_,C_,D_=(x.ravel() for x in(I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]));gf=np.r_[np.c_[A_,B_,C_],np.c_[A_,C_,D_]]
        fn=np.cross(g.reshape(-1,3)[gf[:,1]]-g.reshape(-1,3)[gf[:,0]],g.reshape(-1,3)[gf[:,2]]-g.reshape(-1,3)[gf[:,0]]);gf=gf if (fn*gn.reshape(-1,3)[gf[:,0]]).sum()>0 else gf[:,::-1]
        dark=np.argmin(abs(S[y,x]-[.17,.12,.09]).sum(1)+9*sk);f=np.concatenate([f,gf+len(p)]);p=np.concatenate([p,g.reshape(-1,3)]);n_=np.concatenate([n_,gn.reshape(-1,3)]);uv_=np.concatenate([uv_,np.repeat(uv_[dark:dark+1],G.size,0)]);W=np.concatenate([W,np.repeat(h_[None],G.size,0)]);k_=np.r_[k_,np.zeros(G.size,k_.dtype)]
    return p,n_,uv_,f,W,k_
