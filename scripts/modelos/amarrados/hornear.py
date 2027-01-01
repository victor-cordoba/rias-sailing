"""Convierte un GLB ajeno en un barco amarrado: una malla, una textura y tres
niveles de detalle. Se ejecuta con el módulo `bpy` de Blender:

    pip install bpy
    python3 hornear.py <carpeta de originales> <carpeta de salida> <receta>...

Sale en metros, con la flotación en y=0, centrado y con la proa hacia +Z en
glTF (-Y en Blender). Las recetas están en recetas.py; los originales no
entran en Git. Después, empaquetar.mjs lo comprime."""
import bpy, bmesh, sys, math, re, json
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
from recetas import RECETAS

SRC, OUT = sys.argv[1:3]
TURN = {'-y': 0, '+y': math.pi, '+x': -math.pi/2, '-x': math.pi/2}


def islands(bm):
    seen, out = set(), []
    for f in bm.faces:
        if f in seen: continue
        stack, group = [f], []
        seen.add(f)
        while stack:
            a = stack.pop(); group.append(a)
            for e in a.edges:
                for b in e.link_faces:
                    if b not in seen: seen.add(b); stack.append(b)
        out.append(group)
    return out


def box(group):
    p = [v.co for f in group for v in f.verts]
    return ([min(c[k] for c in p) for k in range(3)], [max(c[k] for c in p) for k in range(3)])


def material(name, colour, rough=.5, metal=0., mask=0.):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*colour, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    m['mask'] = mask
    return m


def load(r, keep=None):
    """Importa el original y lo deja en una sola malla en metros."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{SRC}/{r['src']}.glb")
    new = [o for o in bpy.data.objects if o not in before]
    if r.get('imagen'):
        for i in bpy.data.images:
            if i.size[0]: r['imagen'](i, np)
    parts = []
    for o in new:
        if o.type != 'MESH' or not len(o.data.polygons): continue
        names = [o.name]+[m.name for m in o.data.materials if m]
        if any(re.search(p, n) for p in r.get('fuera', []) for n in names): continue
        if keep and not any(re.search(keep, n) for n in names): continue
        o.data = o.data.copy()
        o.data.transform(o.matrix_world)
        if o.matrix_world.determinant() < 0: o.data.flip_normals()
        o.parent = None
        o.matrix_world = Matrix()
        # Un único nombre de UV, o join() deja huecos.
        uv = o.data.uv_layers
        if not uv: uv.new(name='a')
        uv[0].name = 'a'
        while len(uv) > 1: uv.remove(uv[1])
        if r.get('pieza'):
            for i, m in enumerate(o.data.materials):
                name = r['pieza'](o, m.name if m else '')
                if name: o.data.materials[i] = bpy.data.materials.get(name) or material(name, *r['pintura'][name])
        parts.append(o)
    for o in new:
        if o not in parts: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    me = o.data
    me.transform(Matrix.Rotation(TURN[r['proa']], 4, 'Z'))
    co = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    lo, hi = co.min(0), co.max(0)
    k = r['eslora']/(hi[1]-lo[1])
    me.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0]+hi[0])/2, -(lo[1]+hi[1])/2, -lo[2])))
    return o


def clean(o, r):
    """Suelda, quita velas y bultos, corta la obra viva y lo que no se ve."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=r['eslora']*2e-5)
    if r.get('isla'):
        dead = [f for g in islands(bm) if r['isla'](*box(g), len(g)) for f in g]
        bmesh.ops.delete(bm, geom=dead, context='FACES')
    if r.get('cara'):
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if r['cara'](f.calc_center_median())], context='FACES')
    if r.get('escala'): bmesh.ops.scale(bm, vec=r['escala'], verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0, r.get('avance', 0), -r['calado']), verts=bm.verts)
    low = -min(.75, r['calado'])
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0, 0, low), plane_no=(0, 0, -1), clear_outer=True)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    if len(bm.faces) > 160000:
        bm.to_mesh(o.data); bm.free()
        decimate(o, 120000)
        bm = bmesh.new(); bm.from_mesh(o.data)
    if r.get('dentro', len(bm.faces) > 9000):
        tree = BVHTree.FromBMesh(bm)
        rays = []
        for e in (4, 18, 40, 68):
            n = {4: 12, 18: 10, 40: 8, 68: 4}[e]
            for i in range(n):
                a, t = 2*math.pi*(i+.5*(e % 3))/n, math.radians(e)
                rays.append(Vector((math.cos(a)*math.cos(t), math.sin(a)*math.cos(t), math.sin(t))))
        dead, last = [], rays[0]
        far = r['eslora']*3
        for f in bm.faces:
            c, n = f.calc_center_median(), f.normal
            seen = False
            for d in [last]+rays:
                s = n if n.dot(d) > 0 else -n
                if tree.ray_cast(c+s*.004, d, far)[0] is None: seen, last = True, d; break
            if not seen: dead.append(f)
        bmesh.ops.delete(bm, geom=dead, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(o.data); bm.free()


def plates(o, r):
    """Paños lisos por sus cuatro esquinas: redes y cubiertas que no merecen malla."""
    for name, quads in r['planchas'].items():
        bm = bmesh.new()
        for q in quads: bm.faces.new([bm.verts.new(p) for p in q])
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        me.materials.append(bpy.data.materials.get(name) or material(name, *r['pintura'][name])); me.uv_layers.new(name='a')
        x = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(x)
        join(o, x)


def floor(o, z):
    """Plan interior de una barca abierta, para que el mar no le asome por dentro."""
    me = o.data; me.calc_loop_triangles()
    tree = BVHTree.FromPolygons([v.co for v in me.vertices], [t.vertices for t in me.loop_triangles])
    ys = [v.co.y for v in me.vertices]; lo, hi = min(ys), max(ys)
    row = []
    for i in range(19):
        y = lo+(hi-lo)*(i+.35)/18.7
        x = []
        for s in (-1, 1):
            h = tree.ray_cast(Vector((s*30, y, z)), Vector((-s, 0, 0)))[0]
            x.append(abs(h.x)-.02 if h else 0)
        if min(x) > .03: row.append((min(x), y))
    bm = bmesh.new()
    vs = [(bm.verts.new((-x, y, z)), bm.verts.new((x, y, z))) for x, y in row]
    for a, b in zip(vs, vs[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
    d = bpy.data.meshes.new('piso'); bm.to_mesh(d); bm.free()
    d.materials.append(material('piso', (.16, .13, .1), .85)); d.uv_layers.new(name='a')
    x = bpy.data.objects.new('piso', d); bpy.context.collection.objects.link(x)
    join(o, x)


def decimate(o, tris):
    n = len(o.data.polygons)
    if n <= tris: return
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris/n
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier='d')


def shell(o, name, n=15):
    """Nivel lejano: una piel sobre el casco y la caseta, medida a rayos sobre el
    nivel cercano. Cada cara toma un solo punto de la textura, así que no se
    rompe por las costuras. Palos y antenas no cuentan."""
    me = o.data
    me.calc_loop_triangles()
    tree = BVHTree.FromPolygons([v.co for v in me.vertices], [t.vertices for t in me.loop_triangles])
    uv = me.uv_layers['b'].data
    tris = [(t.loops[:], [me.vertices[v].co for v in t.vertices]) for t in me.loop_triangles]
    ys = [v.co.y for v in me.vertices]
    lo, hi = min(ys), max(ys)

    def top(x, y):
        z = []
        for dx in (-.16, 0, .16):
            for dy in (-.16, 0, .16):
                h = tree.ray_cast(Vector((x+dx, y+dy, 60)), Vector((0, 0, -1)))[0]
                z.append(h.z if h else 0)
        return sorted(z)[3]

    def side(y, z, s):
        x = []
        for dy in (-.1, 0, .1):
            h = tree.ray_cast(Vector((s*30, y+dy, z)), Vector((-s, 0, 0)))[0]
            x.append(abs(h.x) if h else .02)
        return sorted(x)[1]
    rings = []
    for i in range(n):
        t = i/(n-1)
        y = lo+.03+(hi-lo-.06)*(t+.12*math.sin(2*math.pi*t)/6.28*-1)
        half = max(min(side(y, .25, s) for s in (-1, 1)), .03)
        sheer = max(top(.86*half, y), .3)
        half2 = max(min(side(y, sheer*.8, s) for s in (-1, 1)), half*.7)
        sheer = min(top(.9*half2, y), top(-.9*half2, y)) or .3
        belt = (half*.45+half2*.55, max(sheer, .25)*.42)
        row = [(half, -.15), belt, (half2, max(sheer, .25))]
        mid = [(f*half2, max(top(f*half2, y), .12)) for f in (.6, .42, 0, -.42, -.6)]
        rings.append([Vector((x, y, z)) for x, z in row+mid+[(-x, z) for x, z in reversed(row)]])
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in r] for r in rings]
    for a, b in zip(vs, vs[1:]):
        for k in range(len(a)-1):
            bm.faces.new((a[k], a[k+1], b[k+1], b[k]))
    bm.faces.new(vs[0]); bm.faces.new(list(reversed(vs[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    layer = bm.loops.layers.uv.new('b')
    tag = bm.faces.layers.int.new('q')
    samples = {}
    for f in bm.faces:
        c, got = f.calc_center_median(), []
        for v in f.verts:
            for k in (0, .45, .8):
                p = c.lerp(v.co, k)
                h, _, i, _ = tree.ray_cast(p+f.normal*4, -f.normal, 6)
                if h is None or (h-p).length > 1.2: h, _, i, _ = tree.find_nearest(p)
                loops, q = tris[i]
                got.append(barycentric_transform(h, *q, *[Vector((*uv[l].uv, 0)) for l in loops]).xy)
        f[tag] = len(samples)+1
        samples[f[tag]] = got
    bmesh.ops.triangulate(bm, faces=bm.faces)
    d = bpy.data.meshes.new(name); d.uv_layers.new(name='a')
    bm.to_mesh(d); bm.free()
    if 'a' not in d.uv_layers: d.uv_layers.new(name='a')
    x = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(x)
    return x, samples


def settle(o, samples, colour):
    """Cada cara lejana se queda con la muestra más parecida a su color medio."""
    side = colour.shape[0]
    at = lambda u: colour[min(side-1, max(0, int(u[1]*side))), min(side-1, max(0, int(u[0]*side)))]
    best = {}
    for k, got in samples.items():
        c = np.array([at(u) for u in got])
        best[k] = got[int(np.abs(c-c.mean(0)).sum(1).argmin())]
    q, uv = o.data.attributes['q'].data, o.data.uv_layers['b'].data
    for p in o.data.polygons:
        if q[p.index].value in best:
            for l in p.loop_indices: uv[l].uv = best[q[p.index].value]
    o.data.attributes.remove(o.data.attributes['q'])


def rig(r, level, mats):
    """Aparejo de un velero amarrado: palo, crucetas, obenques, génova
    enrollado, botavara y mayor recogida en su funda. Proa hacia -Y."""
    a = r['aparejo']
    m, foot, top, bow, aft, half, tack = (a[k] for k in ('palo', 'cubierta', 'tope', 'proa', 'popa', 'manga', 'botavara'))
    bm = bmesh.new()

    def tube(pts, radii, sides, mat, flat=1.):
        rings = []
        for i, (p, q) in enumerate(zip(pts, radii)):
            p = Vector(p)
            t = (Vector(pts[min(i+1, len(pts)-1)])-Vector(pts[max(i-1, 0)])).normalized()
            u = t.cross(Vector((1, 0, 0)) if abs(t.x) < .9 else Vector((0, 1, 0))).normalized()
            w = t.cross(u)
            rings.append([bm.verts.new(p+(u*math.cos(k*2*math.pi/sides)*flat+w*math.sin(k*2*math.pi/sides))*q) for k in range(sides)])
        for s, e in zip(rings, rings[1:]):
            for k in range(sides):
                bm.faces.new((s[k], s[(k+1) % sides], e[(k+1) % sides], e[k])).material_index = mat
        for ring in (rings[0], rings[-1]):
            if sides > 2: bm.faces.new(ring).material_index = mat
    h = top-foot
    metal, cloth, dark, line = range(4)
    thick = (1, 1.15, 1.7)[level]*.0072*h
    tube([(0, m, foot-.1), (0, m, foot+h*.6), (0, m+.01*h, top)], [thick, thick, thick*.62], (10, 5, 3)[level], metal, 1.35 if level == 0 else 1)
    # Mayor en su funda sobre la botavara: cae entre garruchos y se afina a popa.
    n = (11, 4, 2)[level]; L = aft-m
    pts, rad = [], []
    for i in range(n):
        t = i/(n-1)
        pts.append((.012*math.sin(i*2.1), m+.16+L*t, tack+.2-.03*t+(.018*math.sin(i*1.7) if level == 0 else 0)))
        rad.append((.19-.1*t)*(h/12)**.5*(1+(.07*math.cos(i*2.9) if level == 0 else 0))*(.55 if i == 0 and level == 0 else 1))
    tube(pts, rad, (9, 5, 3)[level], cloth, 1.35)
    if level < 2:
        tube([(0, m+.05, tack), (0, aft+.1, tack)], [.062, .055], (8, 4)[level], metal, 1.3)
        # Génova enrollado: más grueso abajo, con la banda de protección.
        stay = [Vector((0, bow, a.get('pie', foot+.35))).lerp(Vector((0, m-.06, top-h*.06)), t) for t in ((0, .05, .3, .65, .93, 1) if level == 0 else (0, .1, 1))]
        tube([tuple(p) for p in stay], [.03, .062, .058, .045, .028, .012] if level == 0 else [.035, .06, .025], (8, 4)[level], cloth if a.get('banda') else line)
        for s in (-1, 1):
            tube([(s*half, m+.28, foot-.02), (s*half*.72, m+.12, foot+h*.5), (0, m+.02, top-h*.06)], [.012 if level == 0 else .02]*3, 3, dark)
            tube([(0, m, foot+h*.5), (s*half*.72, m+.14, foot+h*.5)], [.035, .02], (5, 3)[level], metal)
            if level == 0:
                tube([(s*half*.93, m+.5, foot-.02), (0, m+.05, foot+h*.5)], [.011]*2, 3, dark)
                for t in (.35, .72):
                    tube([(s*.14, m+.16+L*t, tack+.1), (0, m+.06, foot+h*.47)], [.006]*2, 3, dark)
        tube([(0, r['eslora']/2-.12, foot+.05), (0, m+.06, top)], [.011 if level == 0 else .018]*2, 3, dark)
    if level == 0:
        tube([(0, m+.05, top), (0, m+.05, top+.55)], [.01, .006], 3, dark)
        tube([(0, m-.05, top-.02), (0, m-.35, top+.1)], [.012, .012], 3, dark)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    me = bpy.data.meshes.new('rig'); bm.to_mesh(me); bm.free()
    for x in mats: me.materials.append(x)
    me.uv_layers.new(name='a')
    o = bpy.data.objects.new('rig', me); bpy.context.collection.objects.link(o)
    return o


def join(a, b):
    bpy.ops.object.select_all(action='DESELECT')
    a.select_set(True); b.select_set(True)
    bpy.context.view_layer.objects.active = a
    bpy.ops.object.join()


def bake(o, side, r):
    """Hornea color, brillo, metal, posición y oclusión sobre la segunda UV."""
    S = bpy.context.scene
    S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'
    S.render.bake.margin = 6
    S.view_settings.view_transform = 'Raw' if 'Raw' in [v.name for v in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.context.view_layer.objects.active = o
    o.data.uv_layers.active = o.data.uv_layers['b']
    mats = [m for m in o.data.materials if m]
    setup = []
    for m in {m.name: m for m in mats}.values():
        m.use_nodes = True
        t = m.node_tree
        b = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not b: b = t.nodes.new('ShaderNodeBsdfPrincipled')
        uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'a'
        for n in t.nodes:
            if n.type == 'TEX_IMAGE' and not n.inputs['Vector'].is_linked: t.links.new(uv.outputs[0], n.inputs['Vector'])
            if n.type == 'UVMAP': n.uv_map = 'a'
        out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
        em, img, geo = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeTexImage'), t.nodes.new('ShaderNodeNewGeometry')
        t.nodes.active = img
        setup.append((m, t, b, em, img, geo, out))

    def run(pick, colour=False):
        image = bpy.data.images.new('x', side, side, float_buffer=True, alpha=True)
        image.colorspace_settings.name = 'Linear Rec.709' if colour else 'Non-Color'
        for m, t, b, em, img, geo, out in setup:
            img.image = image
            for l in list(em.inputs['Color'].links): t.links.remove(l)
            v = pick(m, b, geo)
            if hasattr(v, 'links'): t.links.new(v, em.inputs['Color'])
            else: em.inputs['Color'].default_value = (v, v, v, 1) if isinstance(v, (int, float)) else (*v[:3], 1)
            t.links.new(em.outputs[0], out.inputs['Surface'])
        S.cycles.samples = 1
        bpy.ops.object.bake(type='EMIT')
        a = np.empty(side*side*4, np.float32); image.pixels.foreach_get(a)
        bpy.data.images.remove(image)
        return a.reshape(side, side, 4)[..., :3]
    val = lambda s: s.links[0].from_socket if s.is_linked else s.default_value
    colour = run(lambda m, b, g: val(b.inputs['Base Color']), True)
    rough = run(lambda m, b, g: val(b.inputs['Roughness']))[..., 0]
    metal = run(lambda m, b, g: val(b.inputs['Metallic']))[..., 0]
    mask = run(lambda m, b, g: float(m.get('mask', 0)))[..., 0]
    where = run(lambda m, b, g: g.outputs['Position'])
    normal = run(lambda m, b, g: g.outputs['Normal'])
    image = bpy.data.images.new('ao', side, side, float_buffer=True); image.colorspace_settings.name = 'Non-Color'
    for m, t, b, em, img, geo, out in setup:
        img.image = image
        t.links.new(b.outputs[0], out.inputs['Surface'])
    S.world = S.world or bpy.data.worlds.new('w')
    S.world.light_settings.distance = r['eslora']*.18
    S.cycles.samples = 20
    bpy.ops.object.bake(type='AO')
    a = np.empty(side*side*4, np.float32); image.pixels.foreach_get(a)
    return colour, rough, metal, mask, where, normal, a.reshape(side, side, 4)[..., 0]


def share(o, factor):
    """Reparte la textura según el tamaño real de cada trozo: que un casco liso no
    acabe en una tira de veinte píxeles por culpa de mil piezas menudas."""
    bm = bmesh.new(); bm.from_mesh(o.data); uv = bm.loops.layers.uv['b']
    key = lambda l: (l.vert.index, round(l[uv].uv.x, 5), round(l[uv].uv.y, 5))
    seen = set()
    for f in bm.faces:
        if f in seen: continue
        stack, group = [f], []
        seen.add(f)
        while stack:
            a = stack.pop(); group.append(a)
            for l in a.loops:
                for m in l.vert.link_loops:
                    if m.face not in seen and key(m) == key(l): seen.add(m.face); stack.append(m.face)
        a, b = box(group)
        k = factor((Vector(b)-Vector(a)).length)
        for g in group:
            for l in g.loops: l[uv].uv *= k
    bm.to_mesh(o.data); bm.free()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin=.0015, rotate=True)
    bpy.ops.object.mode_set(mode='OBJECT')


def save(name, rgb, srgb):
    h, w = rgb.shape[:2]
    rgb = np.clip(rgb, 0, 1)
    if srgb: rgb = np.where(rgb <= .0031308, rgb*12.92, 1.055*np.power(np.maximum(rgb, 1e-6), 1/2.4)-.055)
    px = np.ones((h, w, 4), np.float32); px[..., :3] = rgb
    i = bpy.data.images.new('s', w, h); i.colorspace_settings.name = 'Non-Color'
    i.pixels.foreach_set(px.ravel()); i.filepath_raw = name; i.file_format = 'PNG'; i.save()


def work(name):
    r = RECETAS[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    o = load(r)
    if r.get('ver'):
        bm = bmesh.new(); bm.from_mesh(o.data); print(name, box(bm.faces)); return
    clean(o, r)
    for extra in r.get('piezas', []):
        e = load(extra, extra.get('solo')); clean(e, extra); join(o, e)
    visible = len(o.data.polygons)
    decimate(o, r['tris'])
    if 'planchas' in r: plates(o, r)
    if 'piso' in r: floor(o, r['piso'])
    for m in o.data.materials:
        if not m: continue
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.node_tree else None
        for k, (c, ro, me, ma) in r.get('color', {}).items():
            if b and re.search(k, m.name):
                if c is not None:
                    for l in list(b.inputs['Base Color'].links): m.node_tree.links.remove(l)
                    b.inputs['Base Color'].default_value = (*c, 1)
                for s, v in (('Roughness', ro), ('Metallic', me)):
                    if v is None: continue
                    for l in list(b.inputs[s].links): m.node_tree.links.remove(l)
                    b.inputs[s].default_value = v
                m['mask'] = ma
    levels = [o, None, None]
    spar = [material('palo', (.62, .64, .64), .35, .6), material('funda', (1, 1, 1), .85), material('cabo', (.16, .17, .18), .5, .4), material('lona', (.78, .77, .72), .85)]
    spar[1]['mask'] = .5
    if 'aparejo' in r:
        rigs = [rig(r, n, spar) for n in range(3)]
        for x in rigs: x.data.uv_layers.new(name='b')
    o.data.uv_layers.new(name='b')
    # Los tres aparejos comparten la textura del nivel cercano: se despliegan juntos.
    everything = [o]+(rigs if 'aparejo' in r else [])
    for x in everything: x.data.uv_layers.active = x.data.uv_layers['b']
    bpy.ops.object.select_all(action='DESELECT')
    for x in everything: x.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.0015, area_weight=.3)
    bpy.ops.object.mode_set(mode='OBJECT')
    if r.get('reparto'): share(o, r['reparto'])
    c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c)
    # A media distancia sobran las piezas menudas y las juntas entre paños.
    bm = bmesh.new(); bm.from_mesh(c.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=r['eslora']*.0018)
    small = [f for g in islands(bm) if (Vector(box(g)[1])-Vector(box(g)[0])).length < r['eslora']*.05 for f in g]
    bmesh.ops.delete(bm, geom=small, context='FACES')
    bm.to_mesh(c.data); bm.free()
    decimate(c, r.get('medio', 1300))
    levels[1] = c
    levels[2], samples = shell(o, 'lejos', r.get('cuadernas', 13))
    if 'aparejo' in r:
        far = [rigs[1].copy(), rigs[2].copy()]
        for x in far: x.data = x.data.copy(); bpy.context.collection.objects.link(x)
        # Para hornear van todos en la misma malla; los lejanos, apartados.
        for k, x in enumerate(rigs[1:]): x.data.transform(Matrix.Translation((80*(k+1), 0, 0)))
        near = o.copy(); near.data = o.data.copy(); bpy.context.collection.objects.link(near)
        join(o, rigs[1]); join(o, rigs[2])
        keep = rigs[0].copy(); keep.data = rigs[0].data.copy(); bpy.context.collection.objects.link(keep)
        join(o, rigs[0]); join(near, keep)
        for n in (1, 2): join(levels[n], far[n-1])
        levels[0] = near
    side = r.get('lado', 1024)
    # Que los otros niveles no le hagan sombra al que se hornea.
    for x in bpy.data.objects: x.hide_render = x != o
    colour, rough, metal, mask, where, normal, ao = bake(o, side, r)
    if r.get('repinta'): colour, rough, metal, mask = r['repinta'](np, colour, rough, metal, mask, where, normal)
    settle(levels[2], samples, colour)
    shade = .42+.58*np.clip(ao*1.15, 0, 1)
    save(f'{OUT}/{name}-color.png', colour*shade[..., None], True)
    save(f'{OUT}/{name}-orm.png', np.stack([mask, np.clip(rough, .08, 1), metal*.8], -1), False)
    plain = bpy.data.materials.new('barco')
    for n, x in enumerate(levels):
        x.data.validate()
        x.data.materials.clear(); x.data.materials.append(plain)
        for p in x.data.polygons: p.material_index = 0
        x.data.uv_layers.remove(x.data.uv_layers['a'])
        x.name = x.data.name = f'L{n}'
        bpy.ops.object.select_all(action='DESELECT'); x.select_set(True)
        bpy.context.view_layer.objects.active = x
        if r.get('liso') and n < 2:
            # Mallas con bollos: que manden los paños grandes en el sombreado.
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(r['liso']))
            m = x.modifiers.new('n', 'WEIGHTED_NORMAL'); m.keep_sharp, m.weight, m.thresh = True, 100, .01
            bpy.ops.object.modifier_apply(modifier='n')
            continue
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38 if n == 0 else 50))
    bpy.ops.object.select_all(action='DESELECT')
    for x in levels: x.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}-crudo.glb', use_selection=True, export_apply=True, export_materials='PLACEHOLDER', export_animations=False)
    co = [Vector(c) for c in levels[0].bound_box]
    print('HECHO', name, 'visibles', visible, 'tris', [len(x.data.polygons) for x in levels],
          'caja', [round(min(c[k] for c in co), 2) for k in range(3)], [round(max(c[k] for c in co), 2) for k in range(3)], flush=True)


for n in sys.argv[3:]:
    work(n)
