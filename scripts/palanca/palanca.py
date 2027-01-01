"""Palanca monomando del motor, dibujada con Blender (Cycles).

    python palanca.py carpeta [ángulo ...]

Sin ángulos saca los 51 fotogramas, de 50 grados atrás a 50 avante, y los junta
en palanca.webp. Modelo propio, hecho aquí: sin recursos de terceros.
Las medidas van en píxeles de la interfaz: L, VISTA y la casilla deben coincidir
con las de src/engine-lever.ts.
"""
import bpy, sys, math, os
from mathutils import Matrix, Vector
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
angles=[int(a) for a in sys.argv[2:]] or list(range(-50,51,2))
L,VISTA,W,H,LOW,DENS=94,78,100,190,90,2
U=.01
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene

def mat(name,col,metal=0,rough=.4,coat=0,bump=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Metallic'].default_value=metal
    b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat
    if bump:
        scale,dist,stretch=bump
        t=n.nodes.new('ShaderNodeTexCoord'); mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch
        x=n.nodes.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=scale; x.inputs['Detail'].default_value=6
        u=n.nodes.new('ShaderNodeBump'); u.inputs['Distance'].default_value=dist; u.inputs['Strength'].default_value=.5
        n.links.new(t.outputs['Object'],mp.inputs[0]); n.links.new(mp.outputs[0],x.inputs['Vector'])
        n.links.new(x.outputs['Fac'],u.inputs['Height']); n.links.new(u.outputs[0],b.inputs['Normal'])
    return m
brushed=mat('inox cepillado',(.50,.50,.49),1,.3,bump=(30,.0012,(1,.02,1)))
polished=mat('inox pulido',(.78,.79,.8),1,.12)
black=mat('carcasa',(.018,.021,.025),0,.34,.35,bump=(260,.0006,(1,1,1)))
rubber=mat('goma',(.014,.014,.015),0,.62,bump=(190,.001,(1,1,1)))
red=mat('aro',(.55,.02,.012),0,.3,.5)
dark=mat('hueco',(.004,.004,.004),0,.8)

def finish(o,m,parent=None,bevel=0,seg=5):
    o.data.materials.clear(); o.data.materials.append(m)
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel*U; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(40)
    for p in o.data.polygons: p.use_smooth=True
    w=o.modifiers.new('n','WEIGHTED_NORMAL'); w.keep_sharp=False
    if parent: o.parent=parent
    return o
def prism(pts,z0,z1,m,parent=None,bevel=0,seg=5,axis='Z'):
    """Contorno extruido; con axis='X' el contorno va en (y, z)."""
    f=(lambda p,h:(h*U,p[0]*U,p[1]*U)) if axis=='X' else (lambda p,h:(p[0]*U,p[1]*U,h*U))
    n=len(pts); me=bpy.data.meshes.new('m')
    me.from_pydata([f(p,z0) for p in pts]+[f(p,z1) for p in pts],[],
      [list(range(n))[::-1],list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n] for i in range(n)])
    me.validate(); o=bpy.data.objects.new('o',me); sc.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    return finish(o,m,parent,bevel,seg)
def rounded(w,h,r,cy=0,n=14):
    p=[]
    for sx,sy,a0 in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(n+1):
            a=math.radians(a0+90*i/n); p.append((sx*(w/2-r)+r*math.cos(a),cy+sy*(h/2-r)+r*math.sin(a)))
    return p
def lathe(profile,m,parent=None,at=(0,0,0),n=72):
    """Perfil (x, radio) torneado sobre el eje X."""
    v=[];f=[]
    for x,r in profile:
        for i in range(n):
            a=2*math.pi*i/n; v.append(((at[0]+x)*U,(at[1]+r*math.cos(a))*U,(at[2]+r*math.sin(a))*U))
    for j in range(len(profile)-1):
        for i in range(n): f.append([j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i])
    me=bpy.data.meshes.new('t'); me.from_pydata(v,[],f); me.validate(); o=bpy.data.objects.new('t',me); sc.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    return finish(o,m,parent)

# The plate lies well below the axle, so the lever swings in the air.
AX=23
prism(rounded(82,166,24,3),-AX-3,-AX,rubber,bevel=1.2)
prism(rounded(77,161,22,3),-AX,-AX+3.5,brushed,bevel=1.4)
for x in (-27,27):
    for y in (-65,71):
        prism([(x+4.6*math.cos(a*math.pi/18),y+4.6*math.sin(a*math.pi/18)) for a in range(36)],-AX+3.2,-AX+4.9,polished,bevel=.8)
        prism([(x+2.3*math.cos(a*math.pi/3),y+2.3*math.sin(a*math.pi/3)) for a in range(6)],-AX+4.4,-AX+5,dark)
# Ahead and astern, inlaid between the screws.
for y,k in ((70,1),(-64,-1)):
    prism([(dx,y+k*dy) for dx,dy in ((-9,-4.5),(0,4),(9,-4.5),(6.3,-7),(0,-1),(-6.3,-7))],-AX+3.1,-AX+3.9,dark)
# Housing: a smooth hump moulded in one piece, higher over the axle.
def hump(x0,x1,foot,top,m,nx=48,ny=96):
    v=[];f=[]
    for j in range(ny+1):
        for i in range(nx+1):
            # The ends of the grid gather on the rim, where it bends most.
            s=math.sin(math.pi/2*(2*i/nx-1)); q=math.sin(math.pi/2*(2*j/ny-1))
            half=(x1-x0)/2*(1-abs(q)**4)**.25
            z=(top+AX-3)*(.24+.76*(.5+.5*math.cos(math.pi*min(1,abs(q)*1.02)))**.8)*((1-abs(s)**5)*(1-abs(q)**7))**.42
            v.append((((x0+x1)/2+s*half)*U,q*foot*U,(-AX+3+max(0,z))*U))
    for j in range(ny):
        for i in range(nx): k=j*(nx+1)+i; f.append([k,k+1,k+nx+2,k+nx+1])
    me=bpy.data.meshes.new('h'); me.from_pydata(v,[],f); o=bpy.data.objects.new('h',me); sc.collection.objects.link(o)
    return finish(o,m)
hump(-29,16,52,23,black)
# Neutral mark, inlaid on the crown.
prism([(x-6.5,y) for x,y in rounded(22,2.4,1.1,0)],20,23.5,polished)

arm=bpy.data.objects.new('palanca',None); sc.collection.objects.link(arm)
# Hub, arm and grip. The arm leaves the drum on the starboard side.
lathe([(0,0),(0,17),(1.2,18.6),(9.5,18.6),(11.6,17),(12.2,13),(12.2,0)],polished,arm,(16,0,0))
def side(w0,w1,l,n=16):
    p=[(w0*math.cos(a),w0*math.sin(a)) for a in [math.pi+math.pi*i/n for i in range(n+1)]]
    return p+[(w1*math.cos(a),l+w1*math.sin(a)) for a in [math.pi*i/n for i in range(n+1)]]
prism(side(15,9,L),15.5,28.5,polished,arm,bevel=3.4,axis='X')
grip=[(-33,0),(-33,7),(-32,9.3),(-30,10.2),(-28.6,10.2)]
lathe(grip+[(-28.6,0)],polished,arm,(0,0,L))
body=[(-28.8,0),(-28.8,9.6)]
for i in range(81):
    x=-28.3+45*i/80; u=(x+5.8)/22.5
    groove=.75*max(0,math.cos(x*2*math.pi/5.2))**6
    body.append((x,11.9+1.5*(1-u*u)-groove))
body+=[(17.2,9.6),(17.2,0)]
lathe(body,rubber,arm,(0,0,L))
lathe([(17,0),(17,10.6),(18.6,10.8),(19.4,10.6),(19.4,0)],red,arm,(0,0,L))
lathe([(19,0),(19,9.8),(28,9.8),(30.4,8),(31,0)],polished,arm,(0,0,L))
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=H*U; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
e=math.radians(VISTA); up=Vector((0,math.sin(e),math.cos(e))); back=Vector((0,-math.cos(e),math.sin(e)))
rot=Matrix((Vector((1,0,0)),up,back)).transposed(); c=up*((H/2-LOW)*U)+back*6
co.matrix_world=Matrix.Translation(c)@rot.to_4x4()
def area(at,size,power,col=(1,1,1)):
    l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=power; l.color=col; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o)
    o.location=at; o.rotation_euler=(-Vector(at)).to_track_quat('-Z','Y').to_euler()
area((-2.2,2.6,3.4),1,230,(1,.94,.85)); area((3,-.6,2.2),1.6,22,(.72,.86,1))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; n=w.node_tree
t=n.nodes.new('ShaderNodeTexCoord'); s=n.nodes.new('ShaderNodeSeparateXYZ'); r=n.nodes.new('ShaderNodeValToRGB')
n.links.new(t.outputs['Generated'],s.inputs[0]); n.links.new(s.outputs['Z'],r.inputs[0]); n.links.new(r.outputs[0],n.nodes['Background'].inputs[0])
k=r.color_ramp.elements; k[0].position=0; k[0].color=(.03,.07,.1,1); k[1].position=1; k[1].color=(.16,.27,.4,1)
for p,cc in ((.05,(.8,.85,.88,1)),(.45,(.55,.66,.76,1))): q=k.new(p); q.color=cc
n.nodes['Background'].inputs[1].default_value=.5
sc.render.engine='CYCLES'; sc.cycles.samples=72; sc.cycles.use_denoising=True; sc.cycles.seed=7
sc.render.film_transparent=True; sc.render.resolution_x=W*DENS; sc.render.resolution_y=H*DENS; sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.35
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
for a in angles:
    arm.rotation_euler=(-math.radians(a),0,0)
    sc.render.filepath=os.path.join(out,f'{a+50:03d}.png'); bpy.ops.render.render(write_still=True)
if len(angles)==51:
    from PIL import Image
    sheet=Image.new('RGBA',(W*DENS*13,H*DENS*4))
    for i,a in enumerate(angles): sheet.paste(Image.open(os.path.join(out,f'{a+50:03d}.png')),(i%13*W*DENS,i//13*H*DENS))
    sheet.save(os.path.join(out,'palanca.webp'),quality=86,method=6,alpha_quality=92)
