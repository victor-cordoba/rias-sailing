"""Neutral head of somebody, seen from the front without perspective, for
measuring the 468 landmarks that ajuste.py needs: `base.py <id> <carpeta>`
writes base-<id>.jpg (900 px across 0.34 m) and base-<id>.npz."""
import sys;from common import *;from people import people
id,out=sys.argv[1:3];P=people[id];keep={k:v for k,v in P['mix'].items() if k.startswith(('macrodetails','neck','ears'))}
conv=lambda p:np.stack([p[:,0],-p[:,2],p[:,1]],1)*.1
raw=mh.body(keep);rest=conv(raw);z=float(rest[:13380,2].max()-.118);m,a=mh.pack('base.pack')
reset();k=np.zeros(len(raw),bool);k[:13380]=1
o=mesh('skin',rest,np.full(13378,4),a['faceVerts'],a['faceUVs'],a['uvs'].reshape(-1,2),k);o.data.materials.append(mat('skin',TX+f"skin_{P['skin']}.jpg",rough=.6))
q,e=fit('eyes_low-poly',raw);o=mesh('eyes',conv(q),*polys(e));o.data.materials.append(mat('eyes',TX+f"eyes_{P['eye']}.png",rough=.1))
s=bpy.context.scene;c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));s.collection.objects.link(c);s.camera=c;c.data.type='ORTHO';c.data.ortho_scale=.34
render(f'{out}/base-{id}.jpg',(0,-2,z),(0,0,z),res=(900,900),samples=16)
np.savez(f'{out}/base-{id}.npz',rest=rest,z=z)
