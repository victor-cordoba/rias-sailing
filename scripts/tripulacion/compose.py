from dress import *
from hair import groom,strip,STRIP
SHOE={'bubba':'shoes06','nico':'shoes01','wilmer':'shoes06','sito':'shoes06','capitan':'shoes03','pirata':'shoes01','nemo':'shoes05','gabi':'shoes06','infiesta':'shoes03','patoso':None,'sobrina':'shoes06','ventas':'shoes06'}
def assemble(id):
    bpy.ops.wm.open_mainfile(filepath=f'{TMP}/{id}.blend')
    p=Person(id);D=bpy.data.objects
    for o in D:
        for m in list(o.modifiers):o.modifiers.remove(m)
    from cloth import adjacency
    skin,jk,tr=D['skin'],D['jacket'],D['trousers'];H=Head(p,skin);
    if id=='infiesta': # the cloth still knots on the breast: iron it there
        R=attr(jk,'rest');q=co(jk);k=np.exp(-(((abs(R[:,0])-.105)/.055)**2+((R[:,2]-p.h('neck01')[2]+.185)/.060)**2))*(R[:,1]<-.02);k=np.clip(k*1.6,0,1)[:,None];A=adjacency(jk)
        for _ in range(60):q=q+k*.6*(A@q-q)
        setco(jk,q)
    parts={'skin':skin,'jacket':jk,'trousers':tr};bpy.context.view_layer.update()
    e={'bubba':BUCKET,'nico':HEADBAND,'wilmer':HEADBAND,'sito':HEADBAND,'capitan':tilt(20,7,-6),'pirata':tilt(23,7,-8),'nemo':tilt(17,3,-13),'gabi':__import__('hair').CAP,'infiesta':COWBOY,'patoso':HEADBAND}.get(id,HEADBAND)
    if not p.P.get('sombrero',True):e=lambda a:1.45 # bareheaded: nothing lies under a brim
    made=p.P.get('cabeza') # a generated head brings its own hair, hat and eyes
    if not made:
        for o in hats(p,H):parts[o.name]=o
    if SHOE[id]:q,a,G=p.proxy('shoes_'+SHOE[id]);o=mesh('shoes',q,*polys(a));parts['shoes']=o
    if not made:q,a,G=p.proxy('eyes_low-poly');o=mesh('eyes',q,*polys(a));parts['eyes']=o
    if id=='pirata':__import__('pirata').wardrobe(p,H,parts)
    if p.P.get('gafas'):parts['frame']=__import__('gafas').glasses(p,H);parts['frame'].visible_shadow=False # in the preview a hard sun draws the wire again on the cheek
    if id=='nemo':parts['emblem']=emblem(p,H,parts['hat'],H.c[2]+.045,.019)
    if id=='capitan':
        parts['emblem']=emblem(p,H,parts['band'],co(parts['band'])[:,2].mean()+.018,.017)
        for o in neckerchief(p,jk,skin):parts[o.name]=o
        z=p.h('neck01')[2]
        for o in studs(p,jk,[(s*.055,z-d) for s in (-1,1) for d in (.19,.28,.37)],.0105,'gilt'):parts[o.name]=o
    if id in('gabi','infiesta','patoso','sito','nico'):__import__('ropa').dress_up(id,p,parts)
    if id=='bubba':parts['cord']=__import__('ropa').hoops(p)
    hs,fn=([],dict(beard=None,moustache=lambda x,n:0,scalp=lambda x,n:0)) if made else groom(p,skin,H,e) if 'cara' in p.P else hairs(p,skin,H,e)
    for i,(k,s,_) in enumerate(hs):
        me=bpy.data.meshes.new('hair');me.from_pydata(s['v'].tolist(),[],s['f'].tolist());
        if 'uv' in s:
            u=s['uv'][s['f']].reshape(-1,2).copy();solid=u[:,1]<0;u[:,1]=1-(u[:,1]*.92);u[solid]=(.5,.02);me.uv_layers.new(name='pelo').data.foreach_set('uv',u.astype('f').ravel())
        o=bpy.data.objects.new('hair%d'%i,me);bpy.context.scene.collection.objects.link(o);parts['hair%d'%i]=o
        c=me.color_attributes.new('Col','FLOAT_COLOR','POINT');c.data.foreach_set('color',np.c_[s['c'],np.ones(len(s['c']))].astype('f').ravel());me.normals_split_custom_set_from_vertices(s['n'].tolist())
    return p,H,parts,hs,fn,e
if __name__=='__main__':
    id=sys.argv[1];p,H,parts,hs,fn,e=assemble(id)
    C={'bubba':(.86,.85,.82),'nico':(.25,.04,.05),'wilmer':(.75,.72,.64),'sito':(.60,.50,.38),'capitan':(.012,.02,.04),'pirata':(.72,.66,.54),'nemo':(.8,.40,.03),'gabi':(.82,.83,.84),'infiesta':(.05,.046,.046),'patoso':(.8,.8,.78),'sobrina':(.80,.76,.66),'ventas':(.78,.30,.22)}[id];navy=(.012,.025,.05)
    col=dict(jacket=C,trousers=navy,hat=navy,brim=navy,brimlow=navy,button=navy,emblem=(.75,.5,.15),band=(.01,.018,.035),crown=(.8,.8,.78),visor=(.01,.01,.012),visorlow=(.01,.01,.012),cord=(.75,.5,.15),scarf=(.45,.03,.025),tail=(.45,.03,.025),vest=(.6,.03,.02))
    hm=mat('hair',rough=.5);n=hm.node_tree;t=n.nodes.new('ShaderNodeVertexColor');t.layer_name='Col';n.links.new(t.outputs['Color'],n.nodes['Principled BSDF'].inputs['Base Color'])
    if 'cara' in p.P:
        v,a=strip();im=bpy.data.images.new('pelo',v.shape[1],v.shape[0],alpha=True,float_buffer=True);im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(np.stack([v,v,v,a],-1)[::-1].astype('f').ravel());x=n.nodes.new('ShaderNodeTexImage');x.image=im;g=n.nodes.new('ShaderNodeMix');g.data_type='RGBA';g.blend_type='MULTIPLY';g.inputs[0].default_value=1;n.links.new(t.outputs['Color'],g.inputs[6]);n.links.new(x.outputs['Color'],g.inputs[7]);n.links.new(g.outputs[2],n.nodes['Principled BSDF'].inputs['Base Color']);n.links.new(x.outputs['Alpha'],n.nodes['Principled BSDF'].inputs['Alpha'])
    if id=='gabi':col.update(dict.fromkeys(('hat','brim','brimlow','button'),(.62,.60,.54)),vest=(.02,.02,.022),web=(.03,.03,.033))
    if id=='sito':col.update(trousers=(.10,.17,.30),coat=(.10,.045,.022),lapel=(.60,.50,.38))
    if id=='patoso':col['trousers']=(.62,.23,.20)
    if id=='pirata':col.update(trousers=(.045,.038,.034),hat=(.035,.022,.014),scarf=(.42,.03,.025),knot=(.42,.03,.025),frame=(.01,.01,.012),lens=(.15,.45,.75),lock=(.05,.03,.02),bead=(.6,.35,.1),coat=(.055,.040,.050),skirt=(.055,.040,.050),lapel=(.065,.046,.052),cuff=(.065,.046,.052),waistcoat=(.12,.13,.10),sash=(.40,.10,.05),boots=(.06,.032,.018))
    if id=='infiesta':col.update(hat=(.80,.77,.69),lapel=(.13,.36,.40))
    if id=='bubba':col.update(hat=(.62,.47,.26),brim=(.62,.47,.26),brimlow=(.05,.045,.035))
    if id=='ventas':col.update(frame=(.83,.60,.25))
    for k,o in parts.items():
        o.data.materials.clear()
        if k=='skin':m=mat(k,TX+f"skin_{p.P['skin']}.jpg",sss=.12,rough=.5,tint=p.P.get('tono'))
        elif k=='shoes':m=mat(k,TX+f'outfit_{SHOE[id]}.jpg')
        elif k=='eyes':m=mat(k,TX+f"eyes_{p.P['eye']}.png",rough=.08)
        elif k.startswith('hair'):m=hm
        else:m=mat(k,color=col.get(k,(.75,.5,.15)),rough=.3 if k in('visor','emblem','cord') or 'gilt' in k else .75)
        o.data.materials.append(m);print(k,len(o.data.vertices),end=' ')
    O=TMP+'/';z=H.c[2]-.02
    render(O+f'h-{id}.jpg',(.42,-1.0,z+.05),(0,-.05,z-.02),lens=70,res=(560,640),samples=20)
    render(O+f'g-{id}.jpg',(-1.1,.25,z+.05),(0,-.03,z-.02),lens=70,res=(420,480),samples=8)
    render(O+f'c-{id}.jpg',(1.9,-2.6,1.6),(0,-.2,1.0),lens=66,res=(420,480),samples=8)
    if 'caras' in sys.argv: # front, three quarters and profile, to set beside the photographs
        bpy.context.scene.cycles.transparent_max_bounces=96 # long hair is many layers of cards
        for n,a in(('frente',0),('medio',38),('perfil',90),('nuca',180)) if 'una' not in sys.argv else (('medio',38),):
            a=math.radians(a);render(O+f'cara-{id}-{n}.jpg',(1.5*math.sin(a),H.c[1]-1.5*math.cos(a),z+.02),(0,H.c[1],z-.035),lens=85,res=(640,760),samples=24)
