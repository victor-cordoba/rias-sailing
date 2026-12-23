"""Compare the four editable boats in metres, in a new Blender scene."""
import sys
from pathlib import Path
from math import radians, sin, cos

import bpy
from mathutils import Vector
import numpy as np

args = sys.argv[sys.argv.index('--')+1:]
dest = Path(args[0]).resolve()
root = Path(__file__).resolve().parents[2] / 'art'
models = [('El Kraken · Oceanis 34.1', 'flota/El-Kraken-Oceanis-34-1.blend'),
          ('Percebe Salvaje · J/80', 'j80/J80.blend'),
          ('Cat 16', 'flota/Cat-16.blend'), ('Fariña · ILCA 7', 'flota/Farina-ILCA7.blend')]
assert dest not in [(root/path).resolve() for _,path in models]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = 'Flota · Vigo'
scene.unit_settings.system = 'METRIC'
scene.unit_settings.length_unit = 'METERS'
right, forward, up = Vector((.6,-.8,0)), Vector((.8,.6,0)), Vector((0,0,1))
pitch = radians(11)
view = forward*cos(pitch)-up*sin(pitch)
high = up*cos(pitch)+forward*sin(pitch)
basis = np.asarray([right, high, up]).T
studio = bpy.data.collections.new('Estudio · fondo, luces y cámara')
scene.collection.children.link(studio)
cursor = 0.
objects = []
top, bottom = 0., 0.
for title, path in models:
    # Append in isolation so that drivers, modifiers, fonts and embedded
    # maps keep their own targets when several masts have the same name.
    with bpy.data.libraries.load(str(root/path), link=False) as (src, dst):
        dst.scenes = src.scenes[:1]
        dst.texts = [n for n in src.texts if 'OFL' in n]
    source = dst.scenes[0]
    for block in dst.texts:
        block.use_fake_user = True
    if not objects:
        scene.world = source.world
        bg = scene.world.node_tree.nodes.get('Background')
        bg.inputs[1].default_value = .34
        floor = next(o for o in source.objects if o.name.startswith('Suelo'))
        studio.objects.link(floor)
        floor.location.z = source['calado']
        floor.location += forward*3
    group = bpy.data.collections.new(title)
    scene.collection.children.link(group)
    pivot = bpy.data.objects.new(title, None)
    group.objects.link(pivot)
    for c in source.collection.children:
        if not c.name.startswith('07'):
            group.children.link(c)
    bpy.data.scenes.remove(source)
    for obj in group.all_objects:
        if obj!=pivot and obj.parent is None:
            obj.parent = pivot
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    lo, hi = np.full(3, np.inf), np.full(3, -np.inf)
    for obj in group.all_objects:
        if obj.type not in ('MESH','FONT') or obj.hide_render:
            continue
        ev = obj.evaluated_get(dg)
        mesh = ev.to_mesh()
        try:
            if not mesh.vertices:
                continue
            xyz = np.empty(len(mesh.vertices)*3, dtype='f')
            mesh.vertices.foreach_get('co', xyz)
            transform = np.asarray(ev.matrix_world)
            projected = (xyz.reshape(-1,3) @ transform[:3,:3].T + transform[:3,3]) @ basis
            lo = np.minimum(lo, projected.min(axis=0))
            hi = np.maximum(hi, projected.max(axis=0))
        finally:
            ev.to_mesh_clear()
    assert np.isfinite(lo).all() and hi[2]-lo[2]>5
    pivot.location = right*(cursor-lo[0])-up*lo[2]
    cursor += hi[0]-lo[0]+.78
    objects.append(pivot)
    bottom = min(bottom,lo[1]-cos(pitch)*lo[2])
    top = max(top,hi[1]-cos(pitch)*lo[2])
    print(title, 'altura en metros', round(hi[2]-lo[2],3), flush=True)

width = cursor-.78
for pivot in objects:
    pivot.location -= right*(width/2)
focus = high*((top+bottom)/2)
def aim(obj, p, target):
    studio.objects.link(obj)
    obj.location = p
    obj.rotation_euler = (target-p).to_track_quat('-Z','Y').to_euler()

cam = bpy.data.cameras.new('Escala común')
cam.type = 'ORTHO'
camera = bpy.data.objects.new('Vista de la flota', cam)
aim(camera, focus-45*view, focus)
scene.camera = camera
# Each softbox spans the whole line, avoiding four unrelated shadows.
for label, x, depth, h, watts, span, tint in [
        ('Luz principal', -5,-8,12,10800,24,(1,.91,.78)),
        ('Luz de perfil', 1,6,11,7300,26,(.62,.85,1)),
        ('Relleno', 9,-6,3,2100,15,(.79,.87,1))]:
    lamp = bpy.data.lights.new(label, type='AREA')
    lamp.shape = 'RECTANGLE'
    lamp.size, lamp.size_y = span, 4.5
    lamp.energy, lamp.color = watts, tint
    aim(bpy.data.objects.new(label,lamp), right*x+forward*depth+up*h, up*3)
scene.render.engine = 'CYCLES'
scene.render.resolution_x, scene.render.resolution_y = 2120,1280
scene.render.resolution_percentage = 100
cam.ortho_scale = max(width+2.1, (top-bottom+1.85)*2120/1280)
scene.cycles.samples = 32
scene.cycles.max_bounces = 4
scene.cycles.sample_clamp_indirect = 2.4
scene.cycles.sample_clamp_direct = 6
scene.cycles.use_denoising = False
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.image_settings.file_format = 'PNG'
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space = area.spaces.active
            space.region_3d.view_perspective = 'CAMERA'
            space.shading.color_type = 'MATERIAL'
            space.overlay.show_extras = False
            space.overlay.show_floor = False
            space.overlay.show_cursor = False
bpy.context.view_layer.update()
assert all(tuple(p.scale)==(1.,1.,1.) for p in objects)
assert all(im.packed_file for im in bpy.data.images if im.source=='FILE' and im.filepath)
dest.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)
if len(args)>1:
    scene.render.filepath = str(Path(args[1]).resolve())
    scene.cycles.samples = int(args[2]) if len(args)>2 else 6
    bpy.ops.render.render(write_still=True)
