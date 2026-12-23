"""Headless inspection of a boat studio. Never saves the open file."""
import json
import math
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from mould import NAME, ROOT, export

scene = bpy.context.scene
photos = [im for im in bpy.data.images if im.source == 'FILE' and im.filepath]
kind = scene['modelo']
assert len(photos) >= (11 if kind=='j80' else 4) and all(im.packed_file for im in photos)
hull = next(o for o in scene.objects if o.name.startswith('Casco ·'))
assert abs(hull.dimensions.y-scene['eslora']) < .005, (hull.dimensions.y, scene['eslora'])
assert len([item for item in scene.objects if item.type == 'CAMERA']) == 4
if kind=='j80':
    assert len(photos)>=14
    assert bpy.data.objects[NAME].data is bpy.data.objects['Brazola · babor'].data
assert not bpy.data.curves.get('Puerto')
if kind=='cat16':
    assert not any(o.type=='FONT' for o in scene.objects)
else:
    a,b = [bpy.data.objects['Nombre de costado · '+key] for key in ('estribor','babor')]
    assert a.data is b.data and a.data.font.packed_file
    assert any(t.name.endswith("SIL OFL 1.1") for t in bpy.data.texts)
    assert a.data.body == dict(j80=json.loads((ROOT/'src/j80-mould.json').read_text())['mark'],
                               ilca='Fariña',oceanis='El Kraken')[kind]
    for o,side in [(a,1),(b,-1)]:
        ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = ev.to_mesh()
        try:
            # Reject glyphs still floating on their unprojected plane.
            assert len(mesh.vertices)>100
            assert all(.36 < (ev.matrix_world @ v.co).x*side < abs(o.location.x)-.07 for v in mesh.vertices)
        finally:
            ev.to_mesh_clear()
    print('Dos bandas', a.data.body)
for label in (('Mayor',) if kind=='ilca' else ('Mayor','Foque')):
    obj = bpy.data.objects[label]
    yarn = bpy.data.objects['Catavientos de '+label.lower()]
    assert len(yarn.data.vertices)==156
    assert any(n.type=='NORMAL_MAP' for n in obj.data.materials[0].node_tree.nodes)
    keys = obj.data.shape_keys.key_blocks
    a, b = keys['Portando'], keys['Desventada']
    assert len(a.data) == len(b.data)
    offsets = [(q.co-p.co).length for p,q in zip(a.data,b.data)]
    assert all(math.isfinite(x) for x in offsets)
    assert max(offsets)>.08
    assert all(offsets[i]<.0001 for i in (0,-25,-1))
    print(label, len(a.data), 'vértices, recorrido máximo', round(max(offsets)*1000), 'mm')
    for value in (0,.5,1):
        b.value = value
        bpy.context.view_layer.update()
        pose = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        strip = yarn.evaluated_get(bpy.context.evaluated_depsgraph_get())
        for side in range(2):
            for j,(r,c) in enumerate([(10,5),(18,4),(28,3)]):
                k = 26*(side*3+j)
                root = strip.data.vertices[k].co.lerp(strip.data.vertices[k+1].co,.5)
                assert (root-pose.data.vertices[25*r+c].co).length < .0021
        i = offsets.index(max(offsets))
        assert (pose.data.vertices[i].co-a.data[i].co.lerp(b.data[i].co,value)).length < 1e-5
    b.value = 0

if kind=='j80':
    with tempfile.TemporaryDirectory() as folder:
        out = Path(folder) / 'roundtrip.json'
        stb = bpy.data.objects[NAME]
        export(stb, out)
        assert out.read_bytes() == (ROOT/'src/j80-mould.json').read_bytes()
        baseline = json.loads(out.read_text())
        # Edit the shared source only in memory. Check units, sign of the
        # longitudinal axis and that the editable text goes back to the client.
        bpy.data.curves['Nombre de costado'].body = 'RÍA DE VIGO'
        stb.data.vertices[0].co += Vector((.002, .003, .001))
        stb.data.update()
        export(stb, out)
        edited = json.loads(out.read_text())
        assert edited['mark'] == 'RÍA DE VIGO'
        assert [a-b for a,b in zip(edited['points'][0][:3],baseline['points'][0][:3])] == [20,10,-30]
        assert edited['faces'] == baseline['faces']
print('Escena verificada', kind, len(photos), 'mapas empaquetados')
