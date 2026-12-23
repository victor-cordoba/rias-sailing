"""Assemble a portable, editable studio file for one boat from the game, Blender 4.3."""
import json
import math
import sys
from pathlib import Path
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from mould import ROOT, generate

args = sys.argv[sys.argv.index('--')+1:]
work = Path(args[0]).resolve()
dest = Path(args[1]).resolve()
assets = ROOT / 'public' / 'j80'
model = json.loads((work/'model.json').read_text())
kind = model['id']
j80 = kind == 'j80'
title = model['name']
draft = model['draft']
scale = model['length']/8
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = title + ' · Astillero de Vigo'
scene['modelo'] = kind
scene['calado'] = draft
scene['eslora'] = model['length']
scene.unit_settings.system = 'METRIC'
scene.unit_settings.length_unit = 'METERS'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.max_bounces = 4
scene.cycles.sample_clamp_indirect = 2.4
scene.cycles.sample_clamp_direct = 6
scene.cycles.use_denoising = False
scene.render.resolution_x = 1460
scene.render.resolution_y = 960
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.film_transparent = False
bpy.context.preferences.filepaths.save_version = 0
C = Matrix.Rotation(1.5707963267948966, 4, 'X')


def collection(title):
    c = bpy.data.collections.new(title)
    scene.collection.children.link(c)
    return c


hulls = collection('01   Casco y apéndices')
deck = collection('02   Cubierta y herrajes')
moulds = collection('03   Brazolas · molde enlazado') if j80 else None
lines = collection('04   Jarcia y maniobra')
sails = collection('05   Velas · claves de forma')
decals = collection('06   Rotulación') if 'mark' in model else None
studio = collection('07   Estudio · ocultar para exportar')


def put(c, name, data):
    obj = bpy.data.objects.new(name, data)
    c.objects.link(obj)
    return obj


def node(graph, kind, x, y):
    n = graph.nodes.new(kind)
    n.location = x, y
    return n


def material(name, color, rough, metal=0, coat=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.location = (130, 170)
    m.node_tree.nodes.get('Material Output').location = (500, 170)
    for k, v in [('Base Color', (*color, 1)), ('Roughness', rough),
                 ('Metallic', metal), ('Coat Weight', coat), ('Coat Roughness', .152)]:
        p.inputs[k].default_value = v
    return m, p


def image(g, path, x, y, linear=False):
    tex = node(g, 'ShaderNodeTexImage', x, y)
    tex.image = bpy.data.images.load(str(path), check_existing=True)
    if linear:
        tex.image.colorspace_settings.name = 'Non-Color'
    return tex


def weather(g, p, rough, scale, depth):
    # In local metres. Fine orange peel on polyester, a shallower satin
    # structure on aluminium. The variation stays attached to the surface.
    coord = node(g, 'ShaderNodeTexCoord', -1130, -120)
    grain = node(g, 'ShaderNodeTexNoise', -870, -140)
    grain.inputs['Scale'].default_value = scale
    grain.inputs['Detail'].default_value = 3.7
    g.links.new(coord.outputs['Object'], grain.inputs['Vector'])
    gloss = node(g, 'ShaderNodeMapRange', -540, -170)
    gloss.inputs['To Min'].default_value = max(.05, rough-.175)
    gloss.inputs['To Max'].default_value = min(.93, rough+.17)
    g.links.new(grain.outputs[0], gloss.inputs[0])
    g.links.new(gloss.outputs[0], p.inputs['Roughness'])
    bump = node(g, 'ShaderNodeBump', -235, -400)
    bump.inputs['Strength'].default_value = .22
    bump.inputs['Distance'].default_value = depth
    g.links.new(grain.outputs[0], bump.inputs['Height'])
    g.links.new(bump.outputs[0], p.inputs['Normal'])


def resin(g, p, rough):
    # Project metres on the three axes. Scuffs scatter the clear lobe and
    # shorten the glints, leaving the owner's choice of pigment intact.
    coord = node(g, 'ShaderNodeTexCoord', -1520, -180)
    scale = node(g, 'ShaderNodeVectorMath', -1320, -180)
    scale.operation = 'SCALE'
    scale.inputs['Scale'].default_value = 1.54
    g.links.new(coord.outputs['Object'], scale.inputs[0])
    surface = image(g, assets/'polyester.webp', -1060, -120, True)
    surface.projection = 'BOX'
    surface.projection_blend = .2
    g.links.new(scale.outputs[0], surface.inputs[0])
    chips = node(g, 'ShaderNodeSeparateColor', -702, -160)
    g.links.new(surface.outputs[0], chips.inputs[0])
    for i, (socket, low, high) in enumerate([('Roughness', rough-.14, rough+.14),
                                            ('Coat Roughness', .06, .27)]):
        gloss = node(g, 'ShaderNodeMapRange', -428, -390*i)
        gloss.inputs['To Min'].default_value = max(.06, low)
        gloss.inputs['To Max'].default_value = high
        g.links.new(chips.outputs[2], gloss.inputs[0])
        g.links.new(gloss.outputs[0], p.inputs[socket])
    bump = node(g, 'ShaderNodeBump', -194, -480)
    bump.invert = True
    bump.inputs['Strength'].default_value = .38
    bump.inputs['Distance'].default_value = .00024
    g.links.new(chips.outputs[2], bump.inputs['Height'])
    g.links.new(bump.outputs[0], p.inputs['Normal'])


def planking():
    m, p = material('Tablas · bañera y mesa', (.40,.224,.117), .59)
    g = m.node_tree
    grain = image(g, assets/'veneer.webp', -1020, 0, True)
    fields = node(g, 'ShaderNodeSeparateColor', -700, 70)
    g.links.new(grain.outputs[0], fields.inputs[0])
    colour = node(g, 'ShaderNodeValToRGB', -442, 470)
    colour.color_ramp.elements[0].color = (.063,.029,.012,1)
    colour.color_ramp.elements[1].color = (.745,.469,.266,1)
    g.links.new(fields.outputs[0], colour.inputs[0])
    g.links.new(colour.outputs[0], p.inputs['Base Color'])
    gloss = node(g, 'ShaderNodeMapRange', -335, 75)
    gloss.inputs['To Min'].default_value = .4
    gloss.inputs['To Max'].default_value = .76
    g.links.new(fields.outputs[2], gloss.inputs[0])
    g.links.new(gloss.outputs[0], p.inputs['Roughness'])
    bump = node(g, 'ShaderNodeBump', -264, -307)
    bump.inputs['Strength'].default_value = .33
    bump.inputs['Distance'].default_value = .00061
    g.links.new(fields.outputs[0], bump.inputs['Height'])
    g.links.new(bump.outputs[0], p.inputs['Normal'])
    return m


def finish(part):
    if part['wood']:
        m, p = material('Tablazón · fotografía y calafateado', (.31,.177,.082), .63)
        g = m.node_tree
        for i, (k, dest) in enumerate([('color','Base Color'), ('rough','Roughness'), ('normal','Normal')]):
            tex = image(g, assets / ('sole-'+k+'.webp'), -660, 460-335*i, i>0)
            if i == 2:
                normal = node(g, 'ShaderNodeNormalMap', -300, -260)
                g.links.new(tex.outputs[0], normal.inputs['Color'])
                g.links.new(normal.outputs[0], p.inputs[dest])
            else:
                g.links.new(tex.outputs[0], p.inputs[dest])
        return m

    metal = part['metallic']
    main = part['sail']
    rough = part['rough']
    hull = part['name'].startswith('Casco')
    if metal > .4:
        rough, metal = .235, .82
    m, p = material(part['name']+' · acabado', part['albedo'], rough, metal, .42 if hull else .06)
    g = m.node_tree
    tint = None
    if part.get('rgb'):
        data = node(g, 'ShaderNodeVertexColor', -970, 475)
        data.layer_name = 'Pintura'
        tint = data.outputs[0]
    if part.get('map'):
        tex = image(g, work / part['map'], -980, 215)
        if part['name']=='Cat 16 · Trampolín':
            g.links.new(tex.outputs['Alpha'], p.inputs['Alpha'])
            tint = node(g, 'ShaderNodeRGB', -930, 540).outputs[0]
            tint.default_value = (*part['albedo'],1)
        if tint:
            mix = node(g, 'ShaderNodeMixRGB', -510, 350)
            mix.blend_type = 'MULTIPLY'
            mix.inputs[0].default_value = 1
            g.links.new(tint, mix.inputs[1])
            g.links.new(tex.outputs[0], mix.inputs[2])
            tint = mix.outputs[0]
        else:
            tint = tex.outputs[0]
        if main:
            relief = image(g, work / part['normal'], -950, -110, True)
            bump = node(g, 'ShaderNodeNormalMap', -480, -175)
            g.links.new(relief.outputs[0], bump.inputs['Color'])
        else:
            relief = tex if part['map']==part['bump'] else image(g, work / part['bump'], -950, -110, True)
            bump = node(g, 'ShaderNodeBump', -480, -175)
            bump.inputs['Distance'].default_value = .00067
            bump.inputs['Strength'].default_value = .64
            g.links.new(relief.outputs[0], bump.inputs['Height'])
        g.links.new(bump.outputs[0], p.inputs['Normal'])
        if main:
            woven = image(g, assets / 'weave.webp', -920, -510, True)
            coord = node(g, 'ShaderNodeTexCoord', -1540, -540)
            scale = node(g, 'ShaderNodeVectorMath', -1250, -520)
            scale.operation = 'MULTIPLY'
            scale.inputs[1].default_value = (4,8,1)
            g.links.new(coord.outputs['UV'], scale.inputs[0])
            g.links.new(scale.outputs[0], woven.inputs['Vector'])
            channels = node(g, 'ShaderNodeSeparateColor', -480, -520)
            g.links.new(woven.outputs[0], channels.inputs[0])
            g.links.new(channels.outputs[1], p.inputs['Roughness'])
            p.inputs['Sheen Weight'].default_value = .17
            p.inputs['Subsurface Weight'].default_value = .035
            p.inputs['Subsurface Scale'].default_value = .001
            transmission = image(g, work / part['through'], -460, -870)
            thin = node(g, 'ShaderNodeBsdfTranslucent', 130, -500)
            g.links.new(transmission.outputs[0], thin.inputs['Color'])
            g.links.new(bump.outputs[0], thin.inputs['Normal'])
            mix = node(g, 'ShaderNodeMixShader', 545, 140)
            mix.inputs[0].default_value = .245
            g.links.new(p.outputs[0], mix.inputs[1])
            g.links.new(thin.outputs[0], mix.inputs[2])
            out = g.nodes.get('Material Output')
            out.location = (830, 150)
            g.links.new(mix.outputs[0], out.inputs['Surface'])
    elif metal>.4:
        metal_map = image(g, assets/'satin.webp', -870, -85, True)
        metal_map.projection = 'BOX'
        metal_map.projection_blend = .18
        coord = node(g, 'ShaderNodeTexCoord', -1460, -100)
        factor = node(g, 'ShaderNodeVectorMath', -1170, -100)
        factor.operation = 'SCALE'
        factor.inputs['Scale'].default_value = 3.6
        g.links.new(coord.outputs['Object'], factor.inputs[0])
        g.links.new(factor.outputs[0], metal_map.inputs['Vector'])
        rg = node(g, 'ShaderNodeSeparateColor', -540, -90)
        g.links.new(metal_map.outputs[0], rg.inputs[0])
        gloss = node(g, 'ShaderNodeMapRange', -230, -100)
        gloss.inputs['To Min'].default_value = .055
        gloss.inputs['To Max'].default_value = .405
        g.links.new(rg.outputs[1], gloss.inputs[0])
        g.links.new(gloss.outputs[0], p.inputs['Roughness'])
        bump = node(g, 'ShaderNodeBump', -215, -440)
        bump.inputs['Strength'].default_value = .28
        bump.inputs['Distance'].default_value = .00027
        g.links.new(rg.outputs[0], bump.inputs['Height'])
        g.links.new(bump.outputs[0], p.inputs['Normal'])
    elif hull or part.get('grip'):
        resin(g, p, rough)
    if tint:
        mix = node(g, 'ShaderNodeMixRGB', -160, 445)
        mix.name = 'Personalizar color'
        mix.label = 'Tinte · personalizable'
        mix.blend_type = 'MULTIPLY'
        mix.inputs[0].default_value = 1
        mix.inputs[2].default_value = (1,1,1,1)
        g.links.new(tint, mix.inputs[1])
        g.links.new(mix.outputs[0], p.inputs['Base Color'])
    return m


glazing, _ = material('Metacrilato ahumado', (.012,.035,.052), .093, .32, .62)
grip, pg = material('Antideslizante', (.685,.713,.687), .69)
weather(grip.node_tree, pg, .68, 420, .0013)
cove, _ = material('Cinta · azul de Prusia', (.008,.047,.089), .24, 0, .45)
if j80:
    gel, pg = material('Brazola · poliéster', (.863,.855,.766), .245, 0, .4)
    resin(gel.node_tree, pg, .245)
    single = generate(moulds)
    single.data.materials.append(gel)
    single.data.materials.append(grip)
    attrs = single.data.color_attributes['Acabado'].data
    for f in single.data.polygons:
        if all(attrs[i].color[1]>.5 for i in f.vertices):
            f.material_index = 1


def coords(raw):
    return list(zip(raw[0::3], [-q for q in raw[2::3]], raw[1::3]))


def build(part):
    label = part['name']
    body = label.startswith('Casco')
    sail = bool(part['sail'])
    dest = sails if part.get('slack') else hulls if body or label in ('Quilla', 'Timón', 'Pala abatible', 'Orza', 'Pala') else (
        deck if part['wood'] or part.get('grip') or label in ('Herrajes','Cubierta','Rueda','Cat 16 · Trampolín') else lines)
    me = bpy.data.meshes.new(label)
    points = coords(part['p'])
    indices = part.get('tri', range(len(points)))
    faces = list(zip(indices[::3],indices[1::3],indices[2::3]))
    me.from_pydata(points, [], faces)
    me.update()
    me.materials.append(finish(part))
    for p in me.polygons:
        p.use_smooth = True
    if part.get('n') and not sail:
        me.normals_split_custom_set_from_vertices(coords(part['n']))
    if part.get('rgb'):
        colors = me.color_attributes.new(name='Pintura', type='FLOAT_COLOR', domain='POINT')
        raw = part['rgb']
        colors.data.foreach_set('color', [q for rgb in zip(raw[::3], raw[1::3], raw[2::3]) for q in (*rgb,1)])
    if part.get('uv'):
        uv = me.uv_layers.new(name='Paños' if sail else 'UV')
        a, b = part.get('repeat',[1,1])
        raw = part['uv']
        uv.data.foreach_set('uv', [q for i in indices for q in (a*raw[2*i], b*raw[2*i+1])])
    for key, mat in [('glass',glazing), ('grip',grip)]:
        if part.get(key):
            me.materials.append(mat)
            for face in me.polygons:
                if all(part[key][j]>.5 for j in face.vertices):
                    face.material_index = len(me.materials)-1
    if part.get('plank'):
        boards = part['plank']
        me.materials.append(planking())
        uv = me.uv_layers.new(name='Tablas')
        for face in me.polygons:
            if not all(boards[4*j+2]>.01 for j in face.vertices):
                continue
            face.material_index = len(me.materials)-1
            for i in face.loop_indices:
                j = me.loops[i].vertex_index
                x, z = part['p'][3*j], part['p'][3*j+2]
                u, v = boards[4*j:4*j+2]
                uv.data[i].uv = (x/.61+(z-v)*.713, z/2.56+(x-u)*2.972)
    if body and j80:
        me.materials.append(cove)
        for f in me.polygons:
            if all(points[j][2]>.4 and part['rgb'][3*j]<.05 for j in f.vertices):
                f.material_index = len(me.materials)-1
    # Reuse a material for instances of the same rope colour.
    tints = {}
    for k, matrix in enumerate(part['instances']):
        obj = put(dest, label, me)
        if part['tints']:
            tint = tuple(part['tints'][k])
            if tint not in tints:
                painted = me.materials[0].copy()
                shader = painted.node_tree.nodes.get('Principled BSDF')
                input_color = shader.inputs['Base Color']
                if input_color.links:
                    mul = node(painted.node_tree,'ShaderNodeMixRGB', -110,340)
                    mul.blend_type = 'MULTIPLY'
                    mul.inputs[0].default_value = 1.
                    mul.inputs[2].default_value = (*tint,1)
                    painted.node_tree.links.new(input_color.links[0].from_socket,mul.inputs[1])
                    painted.node_tree.links.new(mul.outputs[0],input_color)
                input_color.default_value = (*tint,1)
                tints[tint] = painted
            obj.material_slots[0].link = 'OBJECT'
            obj.material_slots[0].material = tints[tint]
        m = Matrix([matrix[j:j+4] for j in range(0,16,4)]).transposed()
        obj.matrix_world = C @ m @ C.inverted()
        if part.get('slack'):
            obj.shape_key_add(name='Portando')
            key = obj.shape_key_add(name='Desventada', from_mix=False)
            key.data.foreach_set('co', [v for q in coords(part['slack']) for v in q])
            key.value = 0
            if not sail:
                panel = bpy.data.objects['Foque' if label.endswith('foque') else 'Mayor']
                link = key.driver_add('value').driver
                link.type = 'AVERAGE'
                control = link.variables.new()
                control.type = 'SINGLE_PROP'
                target = control.targets[0]
                target.id_type = 'KEY'
                target.id = panel.data.shape_keys
                target.data_path = 'key_blocks["Desventada"].value'
    return obj


for data in json.loads((work/'boat.json').read_text()):
    item = build(data)
    if data['name'].startswith('Casco'):
        hull = item

# The two instances share a real editable text curve. Project each one in
# its own normal direction so the lettering follows the curvature of the hull.
vinyl = []
if 'mark' in model:
    mark = model['mark']
    size = .315 if j80 else .2
    vinyl.append((mark['name'], 'Nombre de costado', size, mark['y'], mark['z']))
    if j80:
        vinyl.append(('80','Dorsal de prueba',.43,.44,-3.30))
for text, label, size, h, z in vinyl:
    curve = bpy.data.curves.new(label, 'FONT')
    curve.body, curve.align_x, curve.align_y = text, 'CENTER', 'CENTER'
    curve.size = size
    if label == 'Nombre de costado':
        family = mark['font'].replace(' ', '')
        curve.font = bpy.data.fonts.load(str(ROOT/'public/fonts'/f'{family}-Regular.ttf'))
        curve.resolution_u = 3
        if j80:
            curve.shear = .105
    curve.materials.append(cove)
    for side in (1,-1):
        o = put(decals, label + (' · estribor' if side==1 else ' · babor'), curve)
        placement = Matrix(((0,0,side,(model['beam']/2+.165)*side),(side,0,0,-z),(0,1,0,h),(0,0,0,1)))
        if not j80:
            # Fit the editable font to the same ink box as the browser.
            bpy.context.view_layer.update()
            middle = sum((Vector(v) for v in o.bound_box), Vector()) / 8
            sx = mark['w'] * .89 / o.dimensions.x
            sy = mark['h'] * .82 / o.dimensions.y
            placement = placement @ Matrix.Diagonal((sx,sy,1,1)) @ Matrix.Translation(-middle)
        o.matrix_world = placement
        mod = o.modifiers.new('Adhesivo curvado', 'SHRINKWRAP')
        mod.target = hull
        mod.wrap_method = 'PROJECT'
        mod.use_project_z = True
        mod.use_negative_direction = True
        mod.use_positive_direction = False
        mod.offset = .003

world = bpy.data.worlds.new('Estudio fotográfico')
scene.world = world
world.use_nodes = True
g = world.node_tree
env = node(g, 'ShaderNodeTexEnvironment', -580, 230)
env.image = bpy.data.images.load(str(work/'studio_small_09_1k.hdr'))
g.links.new(env.outputs[0], g.nodes.get('Background').inputs[0])
g.nodes.get('Background').inputs[1].default_value = .42
floor = bpy.data.meshes.new('Suelo')
# A seamless sweep keeps the studio lights outside the camera frame.
path = [(-40, -draft-.005)] + [(7+4*math.sin(i*math.pi/40), 3.995-draft-4*math.cos(i*math.pi/40)) for i in range(21)]
path.append((11, 36))
sheet = [(.8*v+.6*u, .6*v-.8*u, z) for v,z in path for u in (-38,38)]
floor.from_pydata(sheet, [], [(i,i+1,i+3,i+2) for i in range(0,len(sheet)-2,2)])
for face in floor.polygons:
    face.use_smooth = True
slate, mat = material('Pizarra mate', (.04,.083,.11), .84)
mat.inputs['Specular IOR Level'].default_value = .16
floor.materials.append(slate)
put(studio, 'Suelo', floor)


def aim(ob, pos, at):
    ob.location = pos
    ob.rotation_euler = (Vector(at)-Vector(pos)).to_track_quat('-Z','Y').to_euler()


for lamp, pos, watts, size, tint in [
        ('Ventana', (-4, 3, 7), 1050, 5.4, (1,.89,.74)),
        ('Perfil', (3, -3, 4.8), 740, 3.8, (.71,.86,1)),
        ('Relleno', (2, 6, 9), 910, 6, (1,.98,.91))]:
    l = bpy.data.lights.new(lamp, type='AREA')
    l.energy, l.size, l.color = watts, size, tint
    aim(put(studio, lamp, l), pos, (0,0,1))


def camera(name, pos, focus, lens):
    cam = bpy.data.cameras.new(name)
    cam.lens = lens
    cam.clip_start = .028
    obj = put(studio, name, cam)
    aim(obj, tuple(k*scale for k in pos), tuple(k*scale for k in focus))
    return obj


camera(title+' entero', (-14,-9.2,7.7), (0,0,4.2), 47)
if j80:
    camera('Detalle · winche', (1.24,-.86,1.29), (.7,-.28,.923), 57)
else:
    camera('Detalle · costado', (-4.5,-3.7,1.47), (-1,-2.35,.43), 47)
camera('Desde la popa', (-1.48,-5.25,2.08), (0,.19,1.05), 37)
scene.camera = camera('Tres cuartos', (-8.4,-6.2,4), (0,-.55,.96), 40)
guide = bpy.data.texts.new('LEEME · '+title)
guide.write(f"""O CAPITÁN DO CARALLO   /   {title}   ·   Vigo
Unidades en metros. Proa +Y. Escena de estudio y medidas aproximadas del juego.
01 · Ajusta el tinte del casco en el nodo Personalizar color.
05 · Mueve Desventada de 0 a 1 en Mayor o Foque. Los catavientos siguen su paño.
07 · Para el plano entero usa la cámara {title} entero en vertical.
Los cabos y el viento de esta instantánea son estáticos.
Trama CC0 de Rough Linen por colormass y Rico Cilliers, Poly Haven.
Luz de Studio Small 09 por Sergej Majboroda, Poly Haven.
Acero cepillado a partir de Metal009 de ambientCG, CC0.
Poliéster adaptado de Plastic001 de ambientCG, CC0.
Las Cíes desde Samil derivan del relieve de IGN y Xunta de Galicia.
Escala vertical 1,8 y suavizado. https://creativecommons.org/licenses/by/4.0/
Geometría y paños originales de Rías Sailing.
""")
if kind == 'oceanis':
    guide.write('Veta de White Oak Veneer por Jenelle van Heerden, Poly Haven, CC0.\n')
if decals:
    guide.write('06 · Cambia el nombre en modo Edición. Ambas bandas comparten el texto.\n')
    license_text = bpy.data.texts.new(mark['font'] + ' · SIL OFL 1.1')
    license_text.write((ROOT/'public/fonts'/f'{family}-OFL.txt').read_text())
if j80:
    guide.write("""03 · Edita la brazola de estribor en modo Edición. La de babor comparte el molde.
Solo las brazolas y el nombre vuelven al juego mediante mould.py export.
Madera CC0 de Wood Table 001 por Dimitrios Savva y Rico Cilliers, Poly Haven.
""")
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.clip_start = .01
            space.shading.color_type = 'MATERIAL'
            space.overlay.show_extras = False
            space.overlay.show_floor = False
            space.region_3d.view_location = (0,0,3.7*scale)
            space.region_3d.view_distance = 15.5*scale
            space.region_3d.view_rotation = (Vector((0,0,3.7))-Vector((-12,-9,7))).to_track_quat('-Z','Y')
            space.shading.show_cavity = True
            space.overlay.show_cursor = False
bpy.context.view_layer.objects.active = hull
hull.select_set(True)
bpy.ops.file.pack_all()
dest.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)
