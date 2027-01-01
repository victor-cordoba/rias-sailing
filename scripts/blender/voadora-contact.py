"""Visibilidad difusa del gelcoat de A Voadora, sin luces ni sombras solares.

node --experimental-strip-types scripts/qa/voadora-contact.mjs --hornear
Blender recibe los triángulos de Three en metros y en ejes del casco.
128 rayos por texel próximo, alcance 100 mm, sesgo 0,25 mm. No hay cielo
ni color en el mapa, únicamente visibilidad local en el canal R lineal.
"""
import json
import math
import sys
from io import BytesIO
from pathlib import Path

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image

size, reach, samples = 512, .100, 128
data = json.load(sys.stdin)
path = Path(data["mapa"])
down = Vector((0, 0, -1))


def tree(faces):
    vertices = [p for tri, _ in faces for p in tri]
    triangles = [(k, k+1, k+2) for k in range(0, len(vertices), 3)]
    return BVHTree.FromPolygons(vertices, triangles, all_triangles=True)


shell = tree(data["shell"])
fixed = tree(data["fixtures"])
front = tree(data["shell"] + data["fixtures"])


def origin(i, j):
    # Fila superior de la imagen = v alto en Three tras el volteo del cargador.
    return (((i+.5)/size-.5)*1.12, 1.98-(j+.5)*1.12/size, 2.)


for name, i, j, z in data["targets"]:
    hit = front.ray_cast(origin(i, j), down)[0]
    assert hit and abs(hit.z - z) < .0001, (name, i, j, z, hit)
    print(name, (i, j), "profundidad en mm", round(1000*hit.z, 2))


def hemisphere():
    # Disco uniforme elevado al hemisferio. La densidad incluye el coseno.
    for k in range(samples):
        angle = k * math.pi * (3 - math.sqrt(5))
        r = math.sqrt((k+.5)/samples)
        yield (r*math.cos(angle), r*math.sin(angle), math.sqrt(1-r*r))


def bake():
    loss = np.zeros((size, size))
    valid = np.zeros_like(loss, dtype=bool)
    rays = list(hemisphere())
    for j in range(size):
        for i in range(size):
            p, n, _, _ = shell.ray_cast(origin(i, j), down)
            if p is None or n.z < .35:
                continue
            valid[j, i] = True
            # Sin objetos a menos del alcance, todo el hemisferio está libre.
            p += n*.00025
            if fixed.find_nearest(p, reach)[0] is None:
                continue
            # Girar el patrón por texel para evitar bandas junto al visor.
            a = 2*math.pi * ((i*.754877666 + j*.569840296) % 1)
            t = n.orthogonal().normalized()
            u = t*math.cos(a) + n.cross(t)*math.sin(a)
            v = n.cross(u)
            shade = 0.
            for x, y, z in rays:
                gap = fixed.ray_cast(p, u*x + v*y + n*z, reach)[3]
                if gap is not None:
                    shade += (1-gap/reach)**2
            loss[j, i] = shade/samples
    # Filtro de un texel para suavizar el muestreo. Mantener blanco el exterior.
    for axis in (0, 1):
        loss = (np.roll(loss, 1, axis) + 2*loss + np.roll(loss, -1, axis))*.25
    loss[~valid] = 0.
    return np.rint(255*(1-loss)).astype(np.uint8)


def probe(img):
    assert img.format == "WEBP" and img.size == (size, size)
    rgb = np.asarray(img.convert("RGB"))
    assert np.all(rgb == rgb[:, :, :1]), "La visibilidad debe ser gris neutro"
    r = rgb[:, :, 0]
    assert np.all(r[:30] == 255) and np.all(r[400:] == 255)
    assert np.all(r[:, :10] == 255) and np.all(r[:, -10:] == 255)
    def linear(x, y):
        # Filtrado bilineal de Three en el primer nivel, a distancia métrica.
        u, v = (.5+x/1.12)*size-.5, (1.98-y)*size/1.12-.5
        i, j = int(u), int(v)
        a, b = u-i, v-j
        return round((1-b)*((1-a)*r[j, i]+a*r[j, i+1]) +
                     b*((1-a)*r[j+1, i]+a*r[j+1, i+1]))

    for label, x, y in [("visera", -.139, 1.743), ("panel", .1933, 1.445),
                        ("junto al tornillo", .1933, 1.491), ("pulsadores", -.0773, 1.542)]:
        values = [linear(x+d/1000, y) for d in (1, 5, 10, 15)]
        print(label, "R a 1, 5, 10 y 15 mm", values)
        assert 90 < values[0] < 200 and values[-1] > 200, (label, values)
        assert all(b+2 >= a for a, b in zip(values, values[1:])), (label, values)
    print("R mínimo, media, texeles con contacto", r.min(), round(r.mean(), 2),
          np.count_nonzero(r != 255))
    return r


def proof(r, target):
    # Fotogramas de control ortográficos. Solo el gelcoat recibe el mapa.
    # Aluminio y goma se muestran por su color y normal, sin solar ni emisión.
    rgb = np.array([color for _, color in data["shell"] + data["fixtures"]])
    base = np.full((size, size, 3), .09)
    weight = np.zeros((size, size))
    for j in range(size):
        for i in range(size):
            _, n, face, _ = front.ray_cast(origin(i, j), down)
            if face is None:
                continue
            base[j, i] = rgb[face] * (.68+.24*n.y+.12*n.z)
            if face < len(data["shell"]) and n.z > .35:
                weight[j, i] = 1 - int(r[j, i])/255
    print("Contacto visible máximo y medio", round(weight.max(), 3), round(weight.mean(), 3))
    pair = np.hstack((base, base*(1-.74*weight[:, :, None])))
    srgb = np.where(pair <= .0031308, 12.92*pair, 1.055*pair**(1/2.4)-.055)
    Image.fromarray(np.rint(srgb.clip(0, 1)*255).astype(np.uint8)).save(target)


if data.get("hornear"):
    pixels = bake()
    buf = BytesIO()
    Image.fromarray(pixels).convert("RGB").save(buf, "WEBP", lossless=True, method=6)
    channel = probe(Image.open(buf))
    assert np.array_equal(channel, pixels), "WebP cambió el valor de las muestras"
    path.write_bytes(buf.getvalue())
else:
    channel = probe(Image.open(path))
if data.get("vista"):
    proof(channel, data["vista"])
