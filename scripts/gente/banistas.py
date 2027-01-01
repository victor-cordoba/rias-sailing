"""Gente de playa: figuras genéricas en bañador, sobre el cuerpo CC0 de MakeHuman.

MAKEHUMAN=datos/ python banistas.py [prueba.jpg]   -> public/gente/playa.bin y playa.webp

Cuerpos inventados con los mandos de MakeHuman, sin fotografías de nadie. Cada
figura lleva su postura ya puesta y tres mallas: de cerca, media y de lejos.
La textura es una: dos pieles, cuatro peinados y los ojos. En las pieles, la
transparencia marca el bañador, que el juego tiñe en cada persona; en el pelo,
recorta los mechones. Lo lee src/beach-people.ts."""
import json, math, os, pathlib, struct, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
RAIZ = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / 'scripts/tripulacion'))
import bpy, mh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from people import macro, both, E_

SALIDA = RAIZ / 'public/gente'
LADO = 1024
m, A = mh.pack('base.pack')
BASE = 13380
NOMBRES = [b['name'] for b in m['bones']]
off = A['wOff'].astype(int); fila = np.repeat(np.arange(len(off) - 1), np.diff(off))
PESO = np.zeros((len(off) - 1, len(NOMBRES))); np.add.at(PESO, (fila, A['wBone'].astype(int)), A['wVal']); PESO /= np.maximum(1e-9, PESO.sum(1, keepdims=True))

def rot(eje, g): return np.array(Matrix.Rotation(math.radians(g), 3, Vector(eje)))
def uni(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def apunta(a, b):
    a, b = uni(a), uni(b); c = np.cross(a, b); d = a @ b
    K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + K + K @ K / max(1e-6, 1 + d)

class Cuerpo:
    """Frente a -Y, izquierda a +X, altura en Z, en metros."""
    def __init__(s, mezcla, alto):
        v = mh.body(mezcla); s.crudo = v; g = v[:BASE, 1].min(); k = alto / (v[:BASE, 1].max() - g)
        s.conv = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1] - g], 1) * k
        s.reposo = s.conv(v); s.k = k
    def cabo(s, b, fin=False): return s.reposo[m['joints'][m['bones'][NOMBRES.index(b)]['tail' if fin else 'head']]].mean(0)
    def postura(s, P):
        """P: `gira` {hueso: [(eje, grados)]} respecto a su padre; `va` {hueso:
        dirección en el marco del cuerpo}; `mano` {lado: (dedos, palma)}."""
        fin = {'upperarm01': 'lowerarm01', 'lowerarm01': 'wrist', 'upperleg01': 'lowerleg01', 'lowerleg01': 'foot', 'foot': 'toe2-1'}
        R, T = {}, {}
        def hueso(b):
            if b in R: return
            q = m['bones'][NOMBRES.index(b)]; p = q['parent']; h = s.cabo(b)
            if p: hueso(p); Rp, Tp = R[p], T[p]
            else: Rp, Tp = np.eye(3), np.zeros(3)
            n, _, lado = b.partition('.'); Rb = Rp
            for eje, g in P.get('gira', {}).get(b, ()): Rb = Rb @ rot(eje, g)
            if b in P.get('va', {}):
                Rb = apunta(Rb @ (s.cabo(fin[n] + '.' + lado) - h), P['va'][b]) @ Rb
            if n == 'wrist' and lado in P.get('mano', {}):
                f0 = uni(s.cabo('finger3-1.' + lado) - h); w0 = s.cabo('finger2-1.' + lado) - s.cabo('finger5-1.' + lado)
                n0 = np.cross(f0, uni(w0)); n0 = uni(n0 * (1 if (s.cabo('finger1-3.' + lado) - h) @ n0 > 0 else -1))
                f, c = (uni(x) for x in P['mano'][lado]); c = uni(c - f * (c @ f))
                Rb = np.stack([f, c, np.cross(f, c)], 1) @ np.stack([f0, n0, np.cross(f0, n0)], 1).T
            if n.startswith('finger') and not n.startswith('finger1'):
                f0 = uni(s.cabo('finger3-1.' + lado) - s.cabo('wrist.' + lado)); w0 = uni(s.cabo('finger2-1.' + lado) - s.cabo('finger5-1.' + lado)); n0 = np.cross(f0, w0)
                n0 *= 1 if (s.cabo('finger1-3.' + lado) - s.cabo('wrist.' + lado)) @ n0 > 0 else -1
                Rb = Rb @ rot(np.cross(f0, n0), P.get('dedos', {}).get(lado, 14))
            R[b] = Rb; T[b] = Rp @ h + Tp - Rb @ h
        for b in NOMBRES: hueso(b)
        s.RB = np.einsum('vb,bij->vij', PESO, np.stack([R[b] for b in NOMBRES])); s.TB = PESO @ np.stack([T[b] for b in NOMBRES])
        g = np.eye(3)
        for eje, a in P.get('tumba', ()): g = rot(eje, a) @ g
        s.giro = g
    def encaja(s, nombre):
        """Un cuerpo ligero, los ojos o un peinado, con la misma postura."""
        q, a = mh.pack('proxies/' + nombre + '.pack'); v = s.crudo
        r = a['refs'].reshape(-1, 3).astype(int); w = a['weights'].reshape(-1, 3); o = a['offsets'].reshape(-1, 3)
        e = np.array([abs(v[i][x] - v[j][x]) / d for x, (i, j, d) in enumerate(q['scale'])]) if q.get('scale') else np.ones(3)
        p = s.conv((v[r] * w[..., None]).sum(1) + o * e); w = np.clip(w, 0, None); w = w / w.sum(1, keepdims=True)
        RB = (s.RB[r] * w[..., None, None]).sum(1); TB = (s.TB[r] * w[..., None]).sum(1)
        return p, a, lambda p: (np.einsum('vij,vj->vi', RB, p) + TB) @ s.giro.T

# Cuerpos corrientes, de playa: ni modelos ni atletas.
def hombre(edad, musculo, peso, alto): return dict(sexo='h', alto=alto, mezcla={**macro(edad, musculo, peso, 0), **both({'armslegs/lr-upperleg-muscle-incr': .2, 'armslegs/lr-lowerleg-muscle-incr': .25, 'armslegs/lr-upperarm-muscle-incr': .25, 'armslegs/lr-lowerarm-muscle-incr': .3, 'neck/neck-scale-horiz-incr': .2})})
def mujer(edad, musculo, peso, alto): return dict(sexo='m', alto=alto, mezcla={**macro(edad, musculo, peso, 0, sex='female'), **both({'armslegs/lr-lowerarm-muscle-incr': .1})})
joven, maduro, mayor = hombre(.08, .25, -.05, 1.79), hombre(.38, .05, .5, 1.75), hombre(.7, -.15, .35, 1.71)
chica, senora, delgada = mujer(.06, .1, -.05, 1.66), mujer(.42, 0, .45, 1.62), mujer(.15, .15, -.3, 1.70)

# x a la izquierda de la persona, y hacia atrás, z arriba; siempre como si estuviera de pie.
L, D = '.L', '.R'
def par(b, x, y, z): return {b + L: (x, y, z), b + D: (-x, y, z)}
FIGURAS = {
 # De pie, el peso en una pierna y los brazos sueltos.
 'de-pie': (joven, 'short04', dict(gira={'root': [((0, 1, 0), 2)], 'spine03': [((0, 1, 0), -3), ((1, 0, 0), 2)], 'neck02': [((0, 0, 1), 16), ((1, 0, 0), 5)]},
   va={'upperleg01' + L: (.13, -.10, -1), 'lowerleg01' + L: (.05, .07, -1), 'upperleg01' + D: (-.02, .02, -1), 'lowerleg01' + D: (-.04, .05, -1),
       'upperarm01' + L: (.20, .03, -1), 'lowerarm01' + L: (.08, -.28, -1), 'upperarm01' + D: (-.22, .10, -1), 'lowerarm01' + D: (-.05, -.22, -1)},
   mano={'L': ((.0, -.25, -1), (-1, .1, 0)), 'R': ((.02, -.2, -1), (1, .1, 0))}, dedos={'L': 20, 'R': 22})),
 # Brazos en jarras, mirando el mar.
 'en-jarras': (maduro, 'short02', dict(gira={'spine03': [((1, 0, 0), -3)], 'neck02': [((0, 0, 1), -14)]},
   va={**par('upperleg01', .11, -.02, -1), **par('lowerleg01', .02, .06, -1), **par('upperarm01', .62, .28, -.74), 'lowerarm01' + L: (-.62, -.42, -.42), 'lowerarm01' + D: (.62, -.42, -.42)},
   mano={'L': ((-.35, -.75, -.5), (-.8, .5, -.1)), 'R': ((.35, -.75, -.5), (.8, .5, -.1))}, dedos={'L': 24, 'R': 24})),
 # Una mano de visera.
 'visera': (delgada, 'ponytail01', dict(gira={'root': [((0, 1, 0), -2)], 'spine03': [((0, 1, 0), 3)], 'neck02': [((0, 0, 1), 8), ((1, 0, 0), 3)]},
   va={'upperleg01' + L: (.03, .02, -1), 'lowerleg01' + L: (-.02, .05, -1), 'upperleg01' + D: (-.12, -.12, -1), 'lowerleg01' + D: (.03, .10, -1),
       'upperarm01' + D: (-.72, -.58, .22), 'lowerarm01' + D: (.55, -.22, .62), 'upperarm01' + L: (.18, .05, -1), 'lowerarm01' + L: (.10, -.20, -1)},
   mano={'R': ((.93, -.15, .12), (.05, -.2, -1)), 'L': ((.02, -.15, -1), (-1, .1, 0))}, dedos={'L': 18, 'R': 4})),
 # Charla con los brazos cruzados por delante, sin apretar.
 'charla': (senora, 'bob02', dict(gira={'spine03': [((1, 0, 0), 2)], 'neck02': [((0, 0, 1), -18), ((1, 0, 0), 6)]},
   va={'upperleg01' + L: (.10, -.08, -1), 'lowerleg01' + L: (.04, .08, -1), 'upperleg01' + D: (-.05, .02, -1), 'lowerleg01' + D: (-.02, .05, -1),
       'upperarm01' + L: (.26, -.10, -1), 'lowerarm01' + L: (.05, -.92, .30), 'upperarm01' + D: (-.24, .06, -1), 'lowerarm01' + D: (-.08, -.20, -1)},
   mano={'L': ((-.1, -.8, .4), (-.6, .1, .7)), 'R': ((0, -.1, -1), (1, .1, 0))}, dedos={'L': 16, 'R': 20})),
 # Boca arriba, una rodilla doblada y una mano bajo la cabeza.
 'boca-arriba': (chica, 'bob02', dict(gira={'neck02': [((1, 0, 0), 8), ((0, 0, 1), 10)]},
   va={'upperleg01' + L: (.10, -.72, -.70), 'lowerleg01' + L: (-.02, .74, -.68), 'foot' + L: (.05, -.25, -.95), 'upperleg01' + D: (-.07, -.02, -1), 'lowerleg01' + D: (-.05, .01, -1), 'foot' + D: (-.25, -.80, -.5),
       'upperarm01' + L: (.30, .10, -.95), 'lowerarm01' + L: (.10, -.08, -1), 'upperarm01' + D: (-.86, -.05, .46), 'lowerarm01' + D: (.72, .10, .62)},
   mano={'L': ((.02, 0, -1), (0, 1, 0)), 'R': ((.95, .15, .2), (0, -1, 0))}, dedos={'L': 12, 'R': 14}, tumba=[((1, 0, 0), -90)])),
 # Boca abajo, la cara sobre los brazos.
 'boca-abajo': (senora, 'ponytail01', dict(gira={'neck01': [((1, 0, 0), -8)], 'neck03': [((0, 0, 1), 38)], 'spine03': [((1, 0, 0), -5)]},
   va={**par('upperleg01', .09, -.10, -1), **par('lowerleg01', .03, -.03, -1), **par('foot', .12, .02, -1),
       'upperarm01' + L: (.74, -.16, .62), 'lowerarm01' + L: (-.88, -.14, .42), 'upperarm01' + D: (-.74, -.16, .62), 'lowerarm01' + D: (.88, -.20, .36)},
   mano={'L': ((-.97, -.02, .2), (0, -1, 0)), 'R': ((.97, -.02, .2), (0, -1, 0))}, dedos={'L': 8, 'R': 8}, tumba=[((1, 0, 0), 90)])),
 # Boca abajo, apoyado en los codos, leyendo el horizonte.
 'codos': (joven, 'short02', dict(gira={'spine05': [((1, 0, 0), -8)], 'spine04': [((1, 0, 0), -12)], 'spine03': [((1, 0, 0), -12)], 'spine02': [((1, 0, 0), -10)], 'neck01': [((1, 0, 0), -14)], 'neck02': [((1, 0, 0), -14)]},
   va={**par('upperleg01', .10, -.14, -1), 'lowerleg01' + L: (.02, -.03, -1), 'lowerleg01' + D: (.05, .80, -.60), 'foot' + L: (.08, .02, -1), 'foot' + D: (.05, 1, .1),
       **par('upperarm01', .22, -.93, .10), 'lowerarm01' + L: (-.48, -.14, .86), 'lowerarm01' + D: (.48, -.14, .86)},
   mano={'L': ((-.6, -.05, .8), (0, -1, 0)), 'R': ((.6, -.05, .8), (0, -1, 0))}, dedos={'L': 12, 'R': 12}, tumba=[((1, 0, 0), 90)])),
 # Sentado, apoyado atrás en las manos.
 'sentado': (maduro, 'short04', dict(gira={'root': [((1, 0, 0), -24)], 'spine03': [((1, 0, 0), 8)], 'neck02': [((1, 0, 0), 14), ((0, 0, 1), 12)]},
   va={'upperleg01' + L: (.17, -.84, .52), 'lowerleg01' + L: (.02, -.80, -.58), 'foot' + L: (.15, -.93, -.20), 'upperleg01' + D: (-.14, -1, .02), 'lowerleg01' + D: (-.06, -1, -.05), 'foot' + D: (-.25, -.65, .75),
       **par('upperarm01', .30, .60, -.80), **par('lowerarm01', .08, .12, -1)},
   mano={'L': ((.45, .85, -.12), (0, 0, -1)), 'R': ((-.45, .85, -.12), (0, 0, -1))}, dedos={'L': 2, 'R': 2})),
 # Sentada, abrazada a las rodillas.
 'rodillas': (delgada, 'bob02', dict(gira={'root': [((1, 0, 0), 2)], 'spine05': [((1, 0, 0), 6)], 'spine03': [((1, 0, 0), 12)], 'spine02': [((1, 0, 0), 8)], 'neck02': [((1, 0, 0), -12), ((0, 0, 1), -16)]},
   va={**par('upperleg01', .05, -.62, .78), **par('lowerleg01', .02, -.58, -.80), **par('foot', .08, -.96, -.22),
       **par('upperarm01', .25, -.80, -.48), 'lowerarm01' + L: (-.42, -.88, -.12), 'lowerarm01' + D: (.42, -.88, -.20)},
   mano={'L': ((-.9, -.4, -.1), (.1, 1, 0)), 'R': ((.9, -.4, -.1), (-.1, 1, 0))}, dedos={'L': 22, 'R': 22})),
 # A braza, con la cabeza fuera.
 'nadando': (mayor, 'short04', dict(gira={'spine03': [((1, 0, 0), -12)], 'neck01': [((1, 0, 0), -24)], 'neck02': [((1, 0, 0), -26)]},
   va={**par('upperleg01', .22, -.12, -1), **par('lowerleg01', .15, .30, -1), **par('foot', .35, .55, -.7), **par('upperarm01', .62, -.18, .72), **par('lowerarm01', .30, -.20, .92)},
   mano={'L': ((.25, -.1, 1), (.3, -1, 0)), 'R': ((-.25, -.1, 1), (-.3, -1, 0))}, dedos={'L': 6, 'R': 6}, tumba=[((1, 0, 0), 80)])),
}
LIGERO = {'h': 'body_male1591', 'm': 'body_female1605'}
# Cuadros del atlas: (x, y, lado) en fracciones, y hacia abajo.
CUADRO = {'h': (0, 0, .5), 'm': (0, .5, .5), 'short04': (.5, 0, .25), 'short02': (.75, 0, .25), 'bob02': (.5, .25, .25), 'ponytail01': (.75, .25, .25), 'ojo': (.5, .5, .0625)}
OJO = [.0276, .0327, .9649, .9716]

def zona(sexo):
    """Bañador sobre el cuerpo entero en reposo: 1 dentro, con borde suave, por vértice."""
    c = Cuerpo((joven if sexo == 'h' else chica)['mezcla'], 1.7); p = c.reposo; x, y, z = p.T; ax = abs(x)
    cad = (c.cabo('upperleg01.L')[2]); borde = lambda d: np.clip(.5 + d / .012, 0, 1); pierna = PESO[:, [i for i, n in enumerate(NOMBRES) if n.startswith(('finger', 'wrist', 'lowerarm', 'upperarm', 'metacarpal'))]].sum(1) < .5
    if sexo == 'h': w = np.minimum(borde(cad + .105 - z), borde(z - (cad - .20)))
    else:
        # Braga de bikini, alta de cadera, y sujetador con espalda y tirantes.
        pelvis = np.minimum(borde(cad + .085 - z), borde(z - (cad - .085 + np.clip(ax - .03, 0, 1) * .95)))
        pecho = c.cabo('breast.L', True); zb = pecho[2]; frente = y < c.cabo('spine02')[1]
        copa = np.minimum(borde(.088 - np.hypot((ax - abs(pecho[0]) * .96) * .95, (z - zb - .008))), frente * 1.)
        banda = borde(.017 - abs(z - (zb - .058))); tira = np.minimum(borde(.008 - abs(ax - (.068 + .10 * np.clip(z - zb, 0, .2)))), borde(z - zb - .03)) * frente
        w = np.maximum(pelvis, np.maximum(np.maximum(copa, banda), tira))
    return w * pierna * (np.arange(len(x)) < BASE)

def rasteriza(w, lado):
    """Lleva un valor por vértice a la textura de la piel."""
    im = np.zeros((lado, lado), 'f4'); uv = A['uvs'].reshape(-1, 2); fv = A['faceVerts'].reshape(-1, 4); fu = A['faceUVs'].reshape(-1, 4)
    for f, t in zip(fv, fu):
        W = w[f]
        if W.max() <= 0: continue
        P = uv[t] * lado; P[:, 1] = lado - P[:, 1]
        for q in ((0, 1, 2), (0, 2, 3)):
            a, b, c = P[list(q)]; va, vb, vc = W[list(q)]
            x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
            X, Y = np.meshgrid(np.arange(max(0, x0), min(lado, x1 + 1)), np.arange(max(0, y0), min(lado, y1 + 1))); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(d) < 1e-9 or not X.size: continue
            u = ((b[1] - c[1]) * (X + .5 - c[0]) + (c[0] - b[0]) * (Y + .5 - c[1])) / d; v = ((c[1] - a[1]) * (X + .5 - c[0]) + (a[0] - c[0]) * (Y + .5 - c[1])) / d; e = -.15
            k = (u > e) & (v > e) & (1 - u - v > e); im[Y[k], X[k]] = np.maximum(im[Y[k], X[k]], (u * va + v * vb + (1 - u - v) * vc)[k])
    return im

def atlas():
    T = pathlib.Path(mh.A) / 'textures'; hoja = Image.new('RGBA', (LADO, LADO), (120, 100, 85, 255))
    def pon(n, im): x, y, l = CUADRO[n]; l = round(l * LADO); hoja.paste(im.resize((l, l), Image.LANCZOS), (round(x * LADO), round(y * LADO)))
    for s, f in (('h', 'skin_young_caucasian_male.jpg'), ('m', 'skin_young_caucasian_female.jpg')):
        lado = LADO // 2; im = np.asarray(Image.open(T / f).convert('RGB').resize((lado * 2,) * 2, Image.LANCZOS)).astype('f4'); w = np.clip(rasteriza(zona(s), lado * 2), 0, 1)
        # Bajo el bañador queda la tela, clara, con una arruga tenue.
        g = np.random.default_rng(3).normal(size=(lado * 2, lado * 2)).astype('f4'); g = gaussian_filter(g, 6) * 3
        tela = np.clip(222 + 90 * g, 150, 250)[..., None].repeat(3, 2); rgb = im * (1 - w[..., None]) + tela * w[..., None]
        a = 255 - 150 * w; pon(s, Image.fromarray(np.dstack([rgb, a]).clip(0, 255).astype('u1'), 'RGBA'))
    for n in ('short04', 'short02', 'bob02', 'ponytail01'):
        # El pelo se guarda en gris claro: el color lo pone cada persona.
        im = np.asarray(Image.open(T / f'hair_{n}.png').convert('RGBA').resize((LADO // 2,) * 2, Image.LANCZOS)).astype('f4'); luz = im[..., :3].mean(2); a = im[..., 3]; v = a > 128
        luz = np.clip(150 + (luz - luz[v].mean()) / max(1, luz[v].std()) * 38, 50, 250); luz[~v] = 140
        pon(n, Image.fromarray(np.dstack([luz] * 3 + [np.clip(a * 1.25, 0, 255)]).astype('u1'), 'RGBA'))
    o = Image.open(T / 'eyes_brown.png').convert('RGB'); pon('ojo', o.convert('RGBA'))
    return hoja

def lleva(uv, n):
    x, y, l = CUADRO[n]; return np.stack([x + uv[:, 0] * l, y + (1 - uv[:, 1]) * l], 1)

def malla(p, a, n, parte, fuera=None):
    fv = a['faceVerts'].astype(int).reshape(-1, 4); fu = a['faceUVs'].astype(int).reshape(-1, 4); uv = lleva(a['uvs'].reshape(-1, 2).astype(float), n)
    if fuera is not None: k = ~fuera[fv].all(1); fv, fu = fv[k], fu[k]
    return dict(p=p, f=fv, t=uv[fu], parte=parte)

def objeto(partes):
    me = bpy.data.meshes.new('f'); P = np.concatenate([q['p'] for q in partes]); F = []; U = []; M = []; o = 0
    for q in partes:
        for f, t in zip(q['f'] + o, q['t']):
            i = [k for k in range(4) if f[k] not in f[:k]]
            if len(i) > 2: F.append([int(f[k]) for k in i]); U += [t[k] for k in i]; M.append(q['parte'])
        o += len(q['p'])
    me.from_pydata([tuple(x) for x in P], [], F); l = me.uv_layers.new(name='uv'); l.data.foreach_set('uv', np.array(U, 'f').ravel())
    for i in '01': me.materials.append(bpy.data.materials.get(i) or bpy.data.materials.new(i))
    me.polygons.foreach_set('material_index', M); me.polygons.foreach_set('use_smooth', [True] * len(F))
    ob = bpy.data.objects.new('f', me); bpy.context.scene.collection.objects.link(ob); return ob

def reduce(ob, caras):
    c = ob.copy(); c.data = ob.data.copy(); bpy.context.scene.collection.objects.link(c); bpy.context.view_layer.objects.active = c
    d = c.modifiers.new('d', 'DECIMATE'); c.data.calc_loop_triangles(); d.ratio = min(1, caras / len(c.data.loop_triangles)); d.use_collapse_triangulate = True
    e = bpy.context.evaluated_depsgraph_get(); r = bpy.data.meshes.new_from_object(c.evaluated_get(e)); bpy.data.objects.remove(c); return r

def sombra(P, N, arbol, suelo):
    """Cuánto cielo ve cada punto, con la arena debajo si está apoyado."""
    g = np.random.default_rng(1).normal(size=(48, 3)); g /= np.linalg.norm(g, axis=1, keepdims=True); r = np.zeros(len(P))
    for i, (p, n) in enumerate(zip(P, N)):
        d = g * np.sign(g @ n)[:, None]; w = d @ n; o = p + n * .006; libre = 0
        for v, k in zip(d, w):
            h = arbol.ray_cast(Vector(o), Vector(v), .9)[0]
            if h is None: libre += k * (1 if not suelo or v[2] > -.02 or o[2] / -v[2] > .8 else .45)
        r[i] = libre / w.sum()
    return r

def saca(me, arbol, suelo):
    """Vértices de la tarjeta: uno por punto, normal y textura distintos."""
    me.calc_loop_triangles(); P = np.array([v.co for v in me.vertices]); uv = me.uv_layers[0].data; ln = me.corner_normals; clave, V, I = {}, [], []
    N = np.array([v.normal for v in me.vertices]); S = sombra(P, N, arbol, suelo)
    for t in me.loop_triangles:
        q = me.polygons[t.polygon_index].material_index
        for l in t.loops:
            i = me.loops[l].vertex_index; u = uv[l].uv; k = (i, q, round(u[0] * 2048), round(u[1] * 2048))
            if k not in clave: clave[k] = len(V); V.append((*P[i], *N[i], u[0], u[1], S[i], q))
            I.append(clave[k])
    return np.array(V), np.array(I, 'u2')

def figura(nombre):
    quien, pelo, pose = FIGURAS[nombre]; c = Cuerpo(quien['mezcla'], quien['alto']); c.postura(pose); h = quien['sexo'] == 'h'
    def cuerpo(tipo):
        p, a, pon = c.encaja(tipo); r = a['refs'].reshape(-1, 3).astype(int); w = np.clip(a['weights'].reshape(-1, 3), 0, None); w = w / w.sum(1, keepdims=True); b = (zona(quien['sexo'])[r] * w).sum(1)
        # El bañador es ropa: pantalón suelto hacia abajo en ellos, ceñido en ellas.
        fv = a['faceVerts'].astype(int).reshape(-1, 4); n = np.zeros_like(p); q = np.cross(p[fv[:, 2]] - p[fv[:, 0]], p[fv[:, 3]] - p[fv[:, 1]]); [np.add.at(n, fv[:, k], q) for k in range(4)]; n /= np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True))
        cad = c.cabo('upperleg01.L')[2]; n[:, 2] *= .2
        grosor = .008 + .020 * np.clip((cad - p[:, 2]) / .2, 0, 1) if h else .003
        p = p + n * (np.clip(b, 0, 1) * grosor)[:, None]; return malla(pon(p), a, quien['sexo'], 0)
    def resto():
        q = []
        p, a, pon = c.encaja('hair_' + pelo); ob = objeto([malla(pon(p), a, pelo, 1)]); me = reduce(ob, 620); bpy.data.objects.remove(ob); q.append(me)
        p, a, pon = c.encaja('eyes_low-poly'); ob = objeto([malla(pon(p), a, 'ojo', 0)]); q.append(reduce(ob, 60)); bpy.data.objects.remove(ob); return q
    base = objeto([cuerpo(LIGERO[quien['sexo']])]); extra = [bpy.data.objects.new('e', x) for x in resto()]
    for e in extra: bpy.context.scene.collection.objects.link(e)
    bpy.ops.object.select_all(action='DESELECT')
    for e in extra + [base]: e.select_set(True)
    bpy.context.view_layer.objects.active = base; bpy.ops.object.join(); me = base.data
    P = np.array([v.co for v in me.vertices]); agua = nombre == 'nadando'; P[:, 2] -= P[:, 2].min()
    if agua: P[:, 2] -= P[:, 2].max() - .24   # el cero es la superficie
    P[:, :2] -= P[:, :2].mean(0); me.vertices.foreach_set('co', P.ravel()); me.update()
    me.calc_loop_triangles(); arbol = BVHTree.FromPolygons([tuple(v) for v in P], [tuple(t.vertices) for t in me.loop_triangles])
    return base, [saca(x, arbol, not agua) for x in (reduce(base, 4200), reduce(base, 900), reduce(base, 190))]

def apoyos(nombre):
    """Altura de cada parte sobre la más baja, en centímetros, para retocar una postura."""
    quien, _, pose = FIGURAS[nombre]; c = Cuerpo(quien['mezcla'], quien['alto']); c.postura(pose); z = ((np.einsum('vij,vj->vi', c.RB, c.reposo) + c.TB) @ c.giro.T)[:BASE, 2]; z = (z - z.min()) * 100
    g = lambda *q: np.isin(PESO[:BASE].argmax(1), [i for i, n in enumerate(NOMBRES) if n.startswith(q[0]) and (len(q) < 2 or n.endswith(q[1]))])
    print(nombre, {k: round(float(z[v].min()), 1) for k, v in dict(culo=g(('root', 'pelvis', 'spine05', 'upperleg01')), pecho=g(('spine01', 'spine02', 'spine03', 'breast')), cabeza=g(('head', 'jaw', 'special', 'oris')), manoI=g(('finger', 'wrist', 'metacarpal'), 'L'), manoD=g(('finger', 'wrist', 'metacarpal'), 'R'), codoI=g('lowerarm01', 'L'), codoD=g('lowerarm01', 'R'), rodillaI=g('lowerleg01', 'L'), rodillaD=g('lowerleg01', 'R'), pieI=g(('foot', 'toe'), 'L'), pieD=g(('foot', 'toe'), 'R')).items()})

if __name__ == '__main__':
    if sys.argv[1:] == ['apoyos']: [apoyos(n) for n in FIGURAS]; sys.exit()
    bpy.ops.wm.read_factory_settings(use_empty=True); SALIDA.mkdir(exist_ok=True)
    hoja = atlas(); hoja.save(SALIDA / 'playa.webp', quality=82, method=6, exact=True, alpha_quality=90)
    solo = os.environ.get('SOLO'); cab, cuerpo, obs = [], b'', []
    for n in FIGURAS:
        if solo and n not in solo.split(','): continue
        ob, niveles = figura(n); obs.append(ob); ficha = dict(nombre=n, mallas=[])
        for V, I in niveles:
            # De Blender al juego: y arriba, la persona mira a +z.
            p = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1); nn = np.stack([V[:, 3], V[:, 5], -V[:, 4]], 1)
            r = np.zeros(len(V), np.dtype([('p', '<i2', 4), ('n', 'i1', 4), ('t', '<u2', 2), ('c', 'u1', 4)]))
            r['p'][:, :3] = np.round(p * 10000); r['n'][:, :3] = np.round(nn * 127); r['t'] = np.round(np.clip(V[:, 6:8], 0, 1) * 65535); r['c'][:, 0] = np.round(V[:, 8] * 255); r['c'][:, 1] = V[:, 9] * 255
            ficha['mallas'].append([len(V), len(I)]); cuerpo += r.tobytes() + I.tobytes() + b'\0' * (-len(I) * 2 % 4)
        ficha['alto'] = round(float(niveles[0][0][:, 2].max()), 3); cab.append(ficha); print(n, ficha['mallas'], ficha['alto'], flush=True)
    j = json.dumps(cab, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    if not solo: (SALIDA / 'playa.bin').write_bytes(b'GEN1' + struct.pack('<I', len(j)) + j + cuerpo); print(len(j) + len(cuerpo) + 8)
    if len(sys.argv) > 1:
        # Vista previa con la misma textura que usa el juego.
        from common import render
        mt = bpy.data.materials.new('v'); mt.use_nodes = True; nt = mt.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .6
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(str(SALIDA / 'playa.webp')); t.image.alpha_mode = 'CHANNEL_PACKED'; nt.links.new(t.outputs[0], b.inputs['Base Color'])
        pl = mt.copy(); q = pl.node_tree; q.links.new(q.nodes['Image Texture'].outputs[1], q.nodes['Principled BSDF'].inputs['Alpha']); mx = q.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = (.16, .09, .05, 1); q.links.new(q.nodes['Image Texture'].outputs[0], mx.inputs[6]); q.links.new(mx.outputs[2], q.nodes['Principled BSDF'].inputs['Base Color'])
        for i, ob in enumerate(obs):
            ob.location = ((i % 5) * 1.9, -(i // 5) * 2.8, 0); ob.data.materials.clear(); ob.data.materials.append(mt); ob.data.materials.append(pl)
            l = ob.data.uv_layers[0].data
            for k in l: k.uv = (k.uv[0], 1 - k.uv[1])
            ob.rotation_euler = (0, 0, math.radians(float(os.environ.get('GIRA', 25))))
        s = bpy.data.meshes.new('s'); s.from_pydata([(-20, -20, 0), (30, -20, 0), (30, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('s', s); bpy.context.scene.collection.objects.link(o)
        a = float(os.environ.get('CERCA', 1)); n = len(obs); w = min(n, 5) - 1
        render(sys.argv[1], (w * .95, -10 * a - 2, 3.6 * a + .4), (w * .95, -.9 if n > 5 else 0, .55), lens=42, res=(1500, 950), samples=20)
