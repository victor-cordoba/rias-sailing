"""Fits the face sliders to landmarks measured on private photographs.

The photographs and their landmarks stay outside the repository. What is
kept is the list of slider values, written to caras.json."""
import sys,json,pickle,numpy as np,mh
from scipy.optimize import lsq_linear
from scipy.spatial import cKDTree
from people import people,macro
who=sys.argv[1];shots=pickle.load(open(sys.argv[2],'rb'));base=np.load(sys.argv[3]);lm=np.load(sys.argv[4]);ridge=float(sys.argv[5]) if len(sys.argv)>5 else .0016
rest=base['rest'][:13380];m,a=mh.pack('base.pack');fv=a['faceVerts'].reshape(-1,4)[:13378].astype(int);tri=np.concatenate([fv[:,:3],fv[:,[0,2,3]]])
# landmark -> triangle of the frontal, orthographic neutral head
X=(lm[:,0]/900-.5)*.34;Z=float(base['z'])-(lm[:,1]/900-.5)*.34;A,B,C=(rest[tri[:,i]] for i in range(3));V=np.zeros((len(lm),3),int);W=np.zeros((len(lm),3))
d=(B[:,2]-C[:,2])*(A[:,0]-C[:,0])+(C[:,0]-B[:,0])*(A[:,2]-C[:,2]);d=np.where(abs(d)<1e-12,1e-12,d)
for i,(x,z) in enumerate(zip(X,Z)):
    l=((B[:,2]-C[:,2])*(x-C[:,0])+(C[:,0]-B[:,0])*(z-C[:,2]))/d;k=((C[:,2]-A[:,2])*(x-C[:,0])+(A[:,0]-C[:,0])*(z-C[:,2]))/d;n=1-l-k
    ok=(l>=-1e-6)&(k>=-1e-6)&(n>=-1e-6);y=np.where(ok,l*A[:,1]+k*B[:,1]+n*C[:,1],9);j=y.argmin()
    if y[j]>8:j=np.hypot((A[:,0]+B[:,0]+C[:,0])/3-x,(A[:,2]+B[:,2]+C[:,2])/3-z).argmin();V[i]=tri[j];W[i]=1/3
    else:V[i]=tri[j];W[i]=l[j],k[j],n[j]
np.savez('/tmp/marks.npz',v=V,w=W)
T,t=mh.targets();conv=lambda p:np.stack([p[:,0],-p[:,2],p[:,1]],1)*.1
def delta(k):
    s,c,sc=T[k];q=slice(s,s+c);D=np.zeros((13380,3));idx=np.cumsum(t['idx'][q].astype(int));e=np.stack([(t[x+'lo'][q].astype(np.uint16)|(t[x+'hi'][q].astype(np.uint16)<<8)).cumsum(dtype=np.uint16).astype(np.int16) for x in 'xyz'],1)*sc
    g=idx<13380;np.add.at(D,idx[g],e[g]);return conv(D)
pick=lambda D:(D[V]*W[...,None]).sum(1)
skip=('ears/','neck/','head/head-age','head/head-trans','head/head-angle','nose/nose-trans-in','nose/nose-trans-out','mouth/mouth-trans-in','mouth/mouth-trans-out','nose/nose-compression','eyes/r-','cheek/r-','eyes/l-eye-push','head/head-back','head/head-scale-depth','mouth/mouth-laugh','cheek/l-cheek-inner')
names=[k for k in T if k.split('/')[0] in('nose','cheek','chin','head','eyes','eyebrows','mouth','forehead') and not k.startswith(skip)]
D=[]
for k in names:
    x=delta(k)
    if '/l-' in k:x=x+delta(k.replace('/l-','/r-'))
    D.append(pick(x))
D=np.array(D);ex=[k for k in T if k.startswith('expression/units/caucasian/')];EX=np.array([pick(delta(k)) for k in ex])
P=people[who];keep={k:v for k,v in P['mix'].items() if k.startswith(('macrodetails','neck','ears'))}
B0=pick(conv(mh.body(keep))[:13380]);oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
w=np.ones(len(lm));w[oval]=2.2;w[468:]=0
for i in(152,148,377):w[i]=3
S=[q for (n,_),q in shots.items() if n==who]
Q=[np.stack([q[:len(lm),0],-q[:len(lm),1]],1) for q in S];x=np.zeros(len(names));e=np.zeros((len(S),len(ex)));eye=[33,263,133,362]
def camera(M,q):
    c=np.average(M,axis=0,weights=w);cq=np.average(q,axis=0,weights=w);Y=((M-c)*w[:,None]).T@(M-c);G=(((q-cq)*w[:,None]).T@(M-c))@np.linalg.inv(Y)
    u,s,v=np.linalg.svd(G,full_matrices=False);R=u@v;return s.mean(),R,cq-s.mean()*R@c
cams=lambda i:camera(B0+np.tensordot(x,D,1)+np.tensordot(e[i],EX,1),Q[i])
# a face seen from the side says little about its width: trust it less
yaw=lambda R:abs(np.degrees(np.arctan2(*(np.cross(R[0],R[1])[:2]*[1,-1]))));turn=[yaw(camera(B0,q)[1]) for q in Q];ws=[]
for a_ in turn:
    k=w.copy();k*=1 if a_<22 else .35
    if a_>=22:k[oval]=0
    ws.append(k)
print('giro',np.round(turn))
for it in range(14):
    M0=B0+np.tensordot(x,D,1);rows=[];rhs=[];n=len(names);N=n+len(ex)*len(S)
    for i,q in enumerate(Q):
        s,R,o=camera(M0+np.tensordot(e[i],EX,1),q);J=np.zeros((2*len(lm),N));k=np.sqrt(ws[i])[:,None]
        J[:,:n]=np.stack([((d@R.T)*k).ravel() for d in D],1);J[:,n+i*len(ex):n+(i+1)*len(ex)]=np.stack([((d@R.T)*k).ravel() for d in EX],1)
        rows.append(J);rhs.append((((q-o)/s-B0@R.T)*k).ravel())
    # sliders pay for their use, expressions a little more
    g=np.full(N,ridge*len(lm)**.5);g[n:]*=1.5;rows.append(np.diag(g));rhs.append(np.zeros(N))
    r=lsq_linear(np.concatenate(rows),np.concatenate(rhs),bounds=(0,1.),max_iter=60).x;x=r[:n];e=r[n:].reshape(len(S),-1)
M0=B0+np.tensordot(x,D,1);z=np.zeros_like(x)
for i,q in enumerate(Q):
    for nm,xx in(('antes',z),('ajuste',x)):
        M=B0+np.tensordot(xx,D,1)+(np.tensordot(e[i],EX,1) if xx is x else 0);s,R,o=camera(M,q);err=np.linalg.norm((q-(s*M@R.T+o))[w>0],axis=1)/s*1000;print(who,i,nm,'mm medio',err.mean().round(2),'p95',np.percentile(err,95).round(2))
# what the sliders cannot reach: a smooth displacement, mirrored, from the
# views closest to the front
mir=cKDTree(np.c_[-X,Z]).query(np.c_[X,Z])[1];r=np.zeros((len(lm),3));tot=0
for i,q in enumerate(Q):
    if turn[i]>=22:continue
    s,R,c=cams(i);M=M0+np.tensordot(e[i],EX,1);d2=(q-c)/s-M@R.T;r+=d2@R;tot+=1
r/=max(1,tot);r=.5*(r+r[mir]*[-1,1,1]);r[468:]=0;l_=np.linalg.norm(r,axis=1,keepdims=True);r*=np.minimum(1,.006/np.maximum(l_,1e-9));print('resto mm',l_.mean()*1000)
o={}
for k,v in zip(names,x):
    if v>.03:
        o[k]=round(float(v),3)
        if '/l-' in k:o[k.replace('/l-','/r-')]=round(float(v),3)
import os
f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'caras.json');J=json.load(open(f)) if os.path.exists(f) else {};J[who]=dict(mandos=o,marcas=[[int(a),int(b),int(c)] for a,b,c in V[:468]],pesos=np.round(W[:468],3).tolist(),resto=np.round(r[:468]*1000,2).tolist());json.dump(J,open(f,'w'),separators=(',',':'),sort_keys=True);print({k:v for k,v in o.items() if '/r-' not in k})
