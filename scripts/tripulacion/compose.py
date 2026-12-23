from dress import *
SHOE={'nemo':'shoes05','gabi':'shoes06','infiesta':'shoes03'}
def assemble(id):
    bpy.ops.wm.open_mainfile(filepath=f'{TMP}/{id}.blend')
    p=Person(id);D=bpy.data.objects
    for o in D:
        for m in list(o.modifiers):o.modifiers.remove(m)
    skin,jk,tr=D['skin'],D['jacket'],D['trousers'];H=Head(p,skin);parts={'skin':skin,'jacket':jk,'trousers':tr};bpy.context.view_layer.update()
    e={'nemo':tilt(17,3,-13),'gabi':tilt(22,8,-7),'infiesta':tilt(20,7,-6)}[id]
    for o in hats(p,H):parts[o.name]=o
    q,a,G=p.proxy('shoes_'+SHOE[id]);o=mesh('shoes',q,*polys(a));parts['shoes']=o
    q,a,G=p.proxy('eyes_low-poly');o=mesh('eyes',q,*polys(a));parts['eyes']=o
    if id=='nemo':parts['emblem']=emblem(p,H,parts['hat'],H.c[2]+.045,.019)
    if id=='infiesta':
        parts['emblem']=emblem(p,H,parts['band'],co(parts['band'])[:,2].mean()+.018,.017)
        for o in neckerchief(p,jk,skin):parts[o.name]=o
        z=p.h('neck01')[2]
        for o in studs(p,jk,[(s*.055,z-d) for s in (-1,1) for d in (.19,.28,.37)],.0105,'gilt'):parts[o.name]=o
    if id=='gabi':
        parts['vest']=vest(p,jk)
    hs,fn=hairs(p,skin,H,e)
    for i,(k,s,_) in enumerate(hs):
        me=bpy.data.meshes.new('hair');me.from_pydata(s['v'].tolist(),[],s['f'].tolist());o=bpy.data.objects.new('hair%d'%i,me);bpy.context.scene.collection.objects.link(o);parts['hair%d'%i]=o
        c=me.color_attributes.new('Col','FLOAT_COLOR','POINT');c.data.foreach_set('color',np.c_[s['c'],np.ones(len(s['c']))].astype('f').ravel());me.normals_split_custom_set_from_vertices(s['n'].tolist())
    return p,H,parts,hs,fn,e
if __name__=='__main__':
    id=sys.argv[1];p,H,parts,hs,fn,e=assemble(id)
    C={'nemo':(.8,.40,.03),'gabi':(.85,.75,.35),'infiesta':(.012,.02,.04)}[id];navy=(.012,.025,.05)
    col=dict(jacket=C,trousers=navy,hat=navy,brim=navy,brimlow=navy,button=navy,emblem=(.75,.5,.15),band=(.01,.018,.035),crown=(.8,.8,.78),visor=(.01,.01,.012),visorlow=(.01,.01,.012),cord=(.75,.5,.15),scarf=(.45,.03,.025),tail=(.45,.03,.025),vest=(.6,.03,.02))
    hm=mat('hair',rough=.5);n=hm.node_tree;t=n.nodes.new('ShaderNodeVertexColor');t.layer_name='Col';n.links.new(t.outputs['Color'],n.nodes['Principled BSDF'].inputs['Base Color'])
    for k,o in parts.items():
        o.data.materials.clear()
        if k=='skin':m=mat(k,TX+f"skin_{p.P['skin']}.jpg",sss=.12,rough=.5)
        elif k=='shoes':m=mat(k,TX+f'outfit_{SHOE[id]}.jpg')
        elif k=='eyes':m=mat(k,TX+f"eyes_{p.P['eye']}.png",rough=.08)
        elif k.startswith('hair'):m=hm
        else:m=mat(k,color=col.get(k,(.75,.5,.15)),rough=.3 if k in('visor','emblem','cord') or 'gilt' in k else .75)
        o.data.materials.append(m);print(k,len(o.data.vertices),end=' ')
    O=TMP+'/';z=H.c[2]-.02
    render(O+f'h-{id}.jpg',(.42,-1.0,z+.05),(0,-.05,z-.02),lens=70,res=(560,640),samples=20)
    render(O+f'g-{id}.jpg',(-1.1,.25,z+.05),(0,-.03,z-.02),lens=70,res=(420,480),samples=8)
    render(O+f'c-{id}.jpg',(1.9,-2.6,1.6),(0,-.2,1.0),lens=66,res=(420,480),samples=8)
