"""Model and re-export the J/80 cockpit surround. Lengths in metres.
In Blender, the bow points towards +Y. In the client it points to -Z.
"""
import json
import sys
from pathlib import Path
import bpy
import bmesh

ROOT = Path(__file__).resolve().parents[2]
NAME = 'Brazola · estribor'


def generate(collection):
    # Longitudinal stations (aft, crown, transverse offset, breadth factor).
    # Raked, rolled ends return into the deck outside the two sheet paths.
    stations = [
        (.174, .683, .001, .43), (.195, .743, .001, .64),
        (.225, .801, .003, .78), (.289, .873, .004, .92),
        (.357, .901, .006, .96), (.477, .922, .007, 1),
        (.65, .925, .009, 1), (.95, .916, .01, 1),
        (1.33, .901, .01, .99), (1.73, .882, .006, .98),
        (2.02, .866, -.004, .97), (2.25, .843, -.015, .97),
        (2.4, .808, -.024, .95), (2.51, .754, -.032, .84),
        (2.57, .691, -.035, .64), (2.58, .671, -.035, .45)]
    # Inboard radius, raised non-skid crown, rolled lip and swept outer web.
    # The first and last rows are below the base of the moulding.
    section = [
        (-.070, 0), (-.069, .09), (-.062, .18), (-.054, .26),
        (-.044, .73), (-.040, .878), (-.037, .943), (-.031, .979),
        (-.023, .996), (-.020, 1), (-.018, 1.007), (.022, 1.007),
        (.025, 1), (.032, .99), (.039, .964), (.044, .918),
        (.046, .85), (.046, .81), (.044, .796), (.043, .76),
        (.044, .71), (.064, .24), (.072, .15), (.084, .092),
        (.095, .063), (.099, .038), (.101, 0)]
    verts, polys, colors = [], [], []
    stride = len(section)
    for i, (z, top, offset, taper) in enumerate(stations):
        for j, (dx, v) in enumerate(section):
            h = .65 + (top - .65) * v
            verts.append((.964 + offset + dx*taper, -z, h))
            mask = float(j in (10, 11) and 4 <= i <= 11)
            # Local occlusion on the rolled edge and on the lower radius.
            ao = min(1, .48 + max(0, h-.654)*7.8)
            if j in (18, 19, 20):
                ao *= (.78, .53, .84)[j-18]
            colors.append((ao, mask, 0, 1))
            k = len(verts) - 1
            if i and j:
                polys.append((k-stride-1, k-1, k, k-stride))
    # Close both narrow ends under the deck with a rounded cap.
    polys.extend([tuple(range(stride)), tuple(reversed(range(len(verts)-stride, len(verts))))])
    for i in range(1, len(stations)):
        k = i*stride
        polys.append((k-stride, k, k+stride-1, k-1))
    mesh = bpy.data.meshes.new('Molde de brazola')
    mesh.from_pydata(verts, [], polys)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    mask = mesh.color_attributes.new(name='Acabado', type='FLOAT_COLOR', domain='POINT')
    for value, rgba in zip(mask.data, colors):
        value.color = rgba
    for p in mesh.polygons:
        p.use_smooth = True
    stb = bpy.data.objects.new(NAME, mesh)
    collection.objects.link(stb)
    port = stb.copy()
    port.name = 'Brazola · babor'
    port.scale.x = -1
    collection.objects.link(port)
    return stb


def export(obj, target):
    # Export only the starboard mould. Mirror once in the client. Use
    # evaluated geometry, including non-destructive modifiers and normals.
    bpy.context.view_layer.update()
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = evaluated.to_mesh()
    try:
        matrix = evaluated.matrix_world
        normal = matrix.to_3x3().inverted().transposed()
        if matrix.determinant() <= 0:
            raise ValueError('El molde maestro debe mirar a estribor')
        attrs = mesh.color_attributes['Acabado'].data
        rows = []
        for i, v in enumerate(mesh.vertices):
            x, y, z = matrix @ v.co
            a, b, c = (normal @ v.normal).normalized()
            ao, grip = attrs[i].color[:2]
            rows.append([round(q*10000) for q in (x, z, -y)] +
                        [round(q*127) for q in (a, c, -b)] +
                        [round(255*ao), round(255*grip)])
        if not (3 <= len(rows) <= 6000):
            raise ValueError('Revisar presupuesto de geometría')
        mesh.calc_loop_triangles()
        tris = [i for tri in mesh.loop_triangles for i in tri.vertices]
        name = bpy.data.curves.get('Nombre de costado')
        mark = name.body.strip() if name else 'Percebe Salvaje'
        if len(mark) > 18 or '\n' in mark:
            raise ValueError('Para el vinilo usa una línea de hasta 18 caracteres')
        payload = {'mark': mark, 'points': rows, 'faces': tris}
        target.write_text(json.dumps(payload, separators=(',', ':'))+'\n', encoding='utf-8')
        print(target, len(rows), 'vértices,', len(tris)//3, 'triángulos')
    finally:
        evaluated.to_mesh_clear()


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:]
    obj = bpy.data.objects.get(NAME)
    if args[0] == 'init':
        if obj:
            raise ValueError('Ejecutar init con el archivo de inicio')
        obj = generate(bpy.context.scene.collection)
    elif args[0] != 'export' or not obj:
        raise ValueError('Abrir el .blend y usar export o generar con init')
    export(obj, Path(args[1]) if len(args)>1 else ROOT / 'src/j80-mould.json')
