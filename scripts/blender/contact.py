"""Bake local deck occlusion from the actual fittings, in boat coordinates.

Sample only the stationary mouldings as receivers. Exclude the rotating boom,
tiller, moving sheets and bent wires from the occluder BVH. No sun direction
or time-dependent shadow belongs here. Run after opening the packed .blend.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

kind = bpy.context.scene['modelo']
spec = json.loads((Path(__file__).resolve().parents[2]/'src/deck-atlas.json').read_text())[kind]
W, H = spec['width'], spec['height']
reach = spec['reach']
top = spec['top']
N = 24
args = sys.argv[sys.argv.index('--')+1:]
vertices, triangles = [], []
deck = ('Casco ·', 'Bañera ·', 'Brazola ·', 'Cat 16 · Trampolín' if kind=='cat16' else 'Cubierta')
# The Cat's straps lie above the bed. They cast onto it without becoming
# the receiver. A moving traveller, rudder or daggerboard would leave a ghost.
hardware = ('Herrajes', 'Cabos de labor', 'Poleas de las escot')
if kind == 'cat16':
    hardware += ('Cubierta', 'Jarcia')
all_objects = [o for o in bpy.context.scene.objects if o.type == 'MESH']
dg = bpy.context.evaluated_depsgraph_get()


def add(obj):
    start = len(vertices)
    ob = obj.evaluated_get(dg)
    mesh = ob.to_mesh()
    mesh.calc_loop_triangles()
    try:
        vertices.extend(ob.matrix_world @ v.co for v in mesh.vertices)
        for tri in mesh.loop_triangles:
            indices = tuple(start+i for i in tri.vertices)
            triangles.append(indices if ob.matrix_world.determinant()>0 else indices[::-1])
    finally:
        ob.to_mesh_clear()


for o in all_objects:
    if o.name.startswith(deck):
        add(o)
receiver = BVHTree.FromPolygons(vertices, triangles, all_triangles=True)
for o in all_objects:
    if o.name.startswith(hardware):
        add(o)
nearby = BVHTree.FromPolygons(vertices, triangles, all_triangles=True)
rays = []
for i in range(N):
    r = math.sqrt((i+.5)/N)
    angle = i*2.39996323
    rays.append(Vector((r*math.cos(angle), r*math.sin(angle), math.sqrt(1-r*r))))
pixels = []
down = Vector((0,0,-1))
for j in range(H):
    # V=0 is at the transom. Each boat has a centred metric atlas.
    y = ((j+.5)/H-.5)*spec['length']
    for i in range(W):
        x = ((i+.5)/W-.5)*spec['span']
        p, n, _, d = receiver.ray_cast((x, y, top), down, top-spec['bottom'])
        shade = 0.
        if p is not None and n.z>.35:
            p += n*.0018
            blocked = 0.
            for ray in rays:
                if ray.dot(n)<=0:
                    continue
                gap = nearby.ray_cast(p, ray, reach)[3]
                if gap is not None:
                    blocked += (1-gap/reach)**2
            shade = min(.68, 1.04*blocked/N)
        pixels.extend((shade,shade,shade,1))
    if j%128 == 0:
        print('Bañera', j, H, flush=True)
im = bpy.data.images.new('Apoyos', W, H, alpha=False)
im.colorspace_settings.name = 'Non-Color'
im.pixels.foreach_set(pixels)
im.filepath_raw = str(Path(args[0]).resolve())
im.file_format = 'PNG'
im.save()
