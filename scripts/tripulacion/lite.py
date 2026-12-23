"""Light version for rival crews: fewer triangles, 768 px maps, team colour left to the app."""
import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
import json,struct,bmesh
from PIL import Image
from scipy.spatial import cKDTree
id=sys.argv[1];D=OUTPUT;b=open(D+id+'.bin','rb').read();n=struct.unpack_from('<I',b,4)[0];h=json.loads(b[8:8+n]);A={}
T=dict(position=('<u2',3),normal=('i1',4),uv=('<u2',2),colour=('u1',4),skin=('u1',4),weight=('u1',4),index=('<u2',3))
for k,(t,c) in T.items():o,s=h['arrays'][k];A[k]=np.frombuffer(b[8+n+o:8+n+o+s],t).reshape(-1,c)
F=A['index'][:h['body']//3].astype(int);nv=F.max()+1;lo,hi=map(np.array,h['box']);P=lo+(hi-lo)*A['position'][:nv]/65535;U=A['uv'][:nv]/65535
reset();q,inv=np.unique(np.round(P,6),axis=0,return_inverse=True);G=inv[F];ok=(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2]);G,F=G[ok],F[ok]
me=bpy.data.meshes.new('m');me.from_pydata(q.tolist(),[],G.tolist());u=np.array([U[F[p.index][list(G[p.index]).index(v)]] for p in me.polygons for v in p.vertices],'f')
me.uv_layers.new(name='uv').data.foreach_set('uv',u.ravel());ob=bpy.data.objects.new('m',me);bpy.context.scene.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob;ob.select_set(True)
# keep the face finer than the clothes
head=h['bones'].index('head');W=np.zeros((nv,len(h['bones'])));np.put_along_axis(W,A['skin'][:nv].astype(int),A['weight'][:nv]/255.,1)
wq=np.zeros((len(q),W.shape[1]));wq[inv[:nv]]=W;g=ob.vertex_groups.new(name='g')
for w,idx in ((1,np.nonzero(wq[:,head]<.5)[0]),(.55,np.nonzero(wq[:,head]>=.5)[0])):g.add(idx.tolist(),w,'REPLACE')
m=ob.modifiers.new('d','DECIMATE');m.ratio=7000/len(me.polygons);m.vertex_group='g';bpy.ops.object.modifier_apply(modifier='d')
me=ob.data;b=bmesh.new();b.from_mesh(me);bmesh.ops.triangulate(b,faces=b.faces[:]);b.to_mesh(me);b.free()
p=np.array([v.co[:] for v in me.vertices]);nn=np.array([v.normal[:] for v in me.vertices]);d,i=cKDTree(q).query(p);w=wq[i]
f=np.array([t.vertices[:] for t in me.polygons]);uv=np.zeros(len(me.loops)*2,'f');me.uv_layers[0].data.foreach_get('uv',uv);uv=np.round(np.clip(uv,0,1)*65535).reshape(-1,2)
key=np.concatenate([f.reshape(-1,1),uv],1);un,iv=np.unique(key,axis=0,return_inverse=True);v=un[:,0].astype(int);p,nn,w=p[v],nn[v],w[v];lo,hi=p.min(0),p.max(0)
top=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,top,1);ww/=ww.sum(1,keepdims=True);wi=np.floor(ww*255+.5).astype(int);wi[:,0]+=255-wi.sum(1)
arr={'position':np.round((p-lo)/(hi-lo)*65535).astype('<u2'),'normal':np.c_[np.round(nn*127),0*nn[:,0]].astype('i1'),'uv':un[:,1:].astype('<u2'),'colour':np.full((len(v),4),255,'u1'),'skin':top.astype('u1'),'weight':wi.astype('u1'),'index':iv.reshape(-1,3).astype('<u2')}
off=0;H={};B=b''
for k,a in arr.items():x=a.tobytes();x+=b'\0'*(-len(x)%4);H[k]=[off,a.nbytes];off+=len(x);B+=x
h.update(vertices=len(v),indices=f.size,body=f.size,box=[lo.round(5).tolist(),hi.round(5).tolist()],arrays=H);j=json.dumps(h,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
open(D+id+'-equipo.bin','wb').write(struct.pack('<II',0x31475254,len(j))+j+B)
# red vest or yellow jacket and every navy cap turn to a pale cloth the team colour multiplies
im=Image.open(D+id+'-color.webp').convert('RGB').resize((768,768),Image.LANCZOS);a=np.asarray(im,'f4')/255;r,gr,bl=a[...,0],a[...,1],a[...,2]
hs=np.asarray(im.convert('HSV'),'f4');hue,sat=hs[...,0]*360/255,hs[...,1]/255;val=a.max(2)
m=np.clip((sat-.62)/.14,0,1)*np.clip((val-.3)/.15,0,1)*((np.minimum(hue,360-hue)<13) if id=='gabi' else (abs(hue-40)<9))
if id=='gabi':tee=np.clip((val-.45)/.1,0,1)*np.clip((sat-.25)/.1,0,1)*(abs(hue-51)<9);a=a*(1-tee[...,None])+val[...,None]*tee[...,None]*np.array([.92,.94,.95])
pale=np.clip(val*(1.12 if id=='gabi' else 1.02),0,1)[...,None]*np.ones(3);a=a*(1-m[...,None])+pale*m[...,None]
Image.fromarray((np.dstack([np.clip(a,0,1),1-m*.996])*255+.5).astype('u1'),'RGBA').save(D+id+'-equipo-color.webp',quality=80,alpha_quality=60,exact=True)
Image.open(D+id+'-relief.webp').resize((768,768),Image.BOX).save(D+id+'-equipo-relief.webp',quality=78)
print(id,len(v),len(f))
