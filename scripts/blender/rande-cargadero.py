"""Rebuild Rande structures from live instances. Defaults to Coto Wagner."""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

path, out, *names = sys.argv[sys.argv.index("--") + 1:]
data = json.loads(Path(path).read_text())
folder = Path(out).resolve()
folder.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.render.engine = "CYCLES"
scene.cycles.samples = 24
# Portable to Blender builds without OpenImageDenoise.
scene.cycles.use_denoising = False
scene.render.resolution_percentage = 100
scene.render.resolution_x = 960
scene.render.resolution_y = 640
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 96
scene.world = bpy.data.worlds.new("Bóveda neutra")
scene.world.color = (.76, .76, .76)
rotate = Matrix.Rotation(math.pi / 2, 4, "X")


def collection(name):
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


def material(name, rgb, metal=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.metallic = metal
    mat.roughness = .65 if metal else .84
    return mat


# Instanced batches share a mesh. Override the material slot per object
# so editing the dimensions or colour of a single rolled section is easy.
paints = {}
for batch in data["batches"]:
    label = batch["name"]
    group = collection(label)
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(batch["points"], [], batch["triangles"])
    mesh.update()
    mesh.materials.append(None)
    for i, piece in enumerate(batch["parts"]):
        obj = bpy.data.objects.new(f"{label} {i + 1:03d}", mesh)
        group.objects.link(obj)
        flat = piece["matrix"]
        obj.matrix_world = rotate @ Matrix([flat[j:j+4] for j in range(0, 16, 4)]).transposed()
        key = (batch["metal"], *piece["rgb"])
        if key not in paints:
            family = "Acero" if batch["metal"] else "Hormigón"
            paints[key] = material(f"{family} {len(paints) + 1}", piece["rgb"], .43 if batch["metal"] else 0)
        obj.material_slots[0].link = "OBJECT"
        obj.material_slots[0].material = paints[key]

# Separate measuring guides. The surrogate's feet touch the cap and its
# crown reaches 1.75 m. Neither it nor the mean-water plane goes into Three.
guides = collection("Escala · ocultar para exportar")
origin = rotate @ Vector(data["reference"])
for label, x, y, z, rx, ry, rz in [
        ("Cabeza", 0, 0, 1.63, .09, .11, .12), ("Tronco", 0, 0, 1.18, .215, .14, .37),
        ("Pierna I", -.105, 0, .46, .09, .09, .46), ("Pierna D", .105, 0, .46, .09, .09, .46),
        ("Brazo I", -.23, 0, 1.15, .061, .063, .33), ("Brazo D", .23, 0, 1.15, .061, .063, .33)]:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, location=origin + Vector((x, y, z)))
    guide = bpy.context.object
    guide.name = label
    guide.scale = (rx, ry, rz)
    guides.objects.link(guide)
    scene.collection.objects.unlink(guide)
bpy.ops.mesh.primitive_plane_add(size=2600)
sea = bpy.context.object
sea.name = "Nivel medio · 0 m"
guides.objects.link(sea)
scene.collection.objects.unlink(sea)
sun = bpy.data.lights.new("Sol de estudio", "SUN")
sun.energy = 2.74
sun.angle = math.radians(1.4)
light = bpy.data.objects.new(sun.name, sun)
scene.collection.objects.link(light)
light.rotation_euler = Vector((.64, -.72, -1)).to_track_quat("-Z", "Y").to_euler()

cameras = collection("Cámaras del simulador")
for name, shot in data["shots"].items():
    camera = bpy.data.cameras.new(name)
    eye = bpy.data.objects.new(name, camera)
    cameras.objects.link(eye)
    eye.location = rotate @ Vector(shot["ojo"])
    eye.rotation_euler = (rotate @ Vector(shot["mira"]) - eye.location).to_track_quat("-Z", "Y").to_euler()
    camera.sensor_fit = "VERTICAL"
    camera.sensor_height = 24
    camera.lens = 12 / math.tan(math.radians(shot["fov"]) / 2)
    camera.clip_end = 5000

scene.camera = cameras.objects[data.get("first", "desde-meirande")]
model = Path(data.get("model", "Coto-Wagner-Rande.blend")).name
bpy.ops.wm.save_as_mainfile(filepath=str(folder / model))
bpy.context.view_layer.material_override = material("Arcilla", (.26, .26, .26))
for name in names or data["shots"]:
    scene.camera = cameras.objects[name]
    scene.render.filepath = str(folder / (name + ".jpg"))
    bpy.ops.render.render(write_still=True)
