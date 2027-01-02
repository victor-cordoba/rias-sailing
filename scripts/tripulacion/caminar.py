"""Convierte un andar de Ajian Motion en el paso de una rueda a otra del Oceanis.

Ajian Motion (MIT, https://github.com/Ajian-Motion/ajian-motion, versión 6.5)
genera el andar con su esqueleto neutro. No se usa su personaje.

  python motion.py --route ruta.json --out andar.json
  python scripts/tripulacion/caminar.py motion/rig.json andar.json src/crew-walk-data.ts

  python motion.py --example relaxed-shift --out reposo.json
  python scripts/tripulacion/caminar.py motion/rig.json reposo.json src/crew-idle-data.ts reposo

ruta.json: {"levels":[[0,0.1],[1.3,0.1],[0,0.15]],"turns":[[0,0],[1,0]],
            "seed":11,"lead":"right","sharpness":0.3}

El andar es recto. Aquí se gira el cuerpo hacia estribor y de vuelta a proa, y
cada apoyo se lleva a su sitio en la bañera sin que el pie resbale.
"""
import json, sys
import numpy as np

rig_file, clip_file, out = sys.argv[1:4]
R = json.load(open(rig_file))
names, ids, parent, rest = R['names'], R['ids'], R['parent'], R['rest']


def matrix(q):
    x, y, z, w = np.array(q) / np.linalg.norm(q)
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
                     [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                     [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])


clip = json.load(open(clip_file))
frames = len(clip['poses'])
pos = {n: np.zeros((frames, 3)) for n in names}
rot = {n: np.zeros((frames, 3, 3)) for n in names}
for t, row in enumerate(clip['poses']):
    for k, (i, n) in enumerate(zip(ids, names)):
        m = matrix(row[3+4*k:7+4*k])
        if n == 'hips':
            pos[n][t], rot[n][t] = row[:3], m
            continue
        up = names[ids.index(parent[i])]
        rot[n][t] = rot[up][t] @ m
        pos[n][t] = pos[up][t] + rot[up][t] @ (np.array(rest[i]) - np.array(rest[parent[i]]))
clock = np.linspace(0, clip['duration'], frames)


def smooth(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def angles(m):  # rumbo a la derecha, inclinación adelante y balanceo
    f = m[:, :, 2]
    return np.arctan2(f[:, 0], f[:, 2]), np.arcsin(-f[:, 1]), np.arctan2(-m[:, 1, 0], m[:, 1, 1])


rad = np.pi/180
if len(sys.argv) > 4:  # reposo: un bucle con el último segundo y medio fundido
    FADE, n = 1.5, 32
    length = clip['duration']-FADE
    rows = [pos['hips'][:, 0], pos['hips'][:, 1]]
    yaw, pitch, roll = angles(rot['chest'])
    hyaw, hpitch, hroll = angles(rot['head'])
    rows += [-yaw, pitch, -roll, -hyaw, hpitch, -hroll]
    key = np.arange(n)*length/n
    k = smooth(0, FADE, key)
    rows = [np.interp(key, clock, v)*k + np.interp(key+length, clock, v)*(1-k) for v in rows]
    table = np.round(np.stack([v-v.mean() for v in rows], 1)*1000).astype(int)
    body = ',\n  '.join(','.join(map(str, r)) for r in table)
    open(out, 'w').write(f'''// Generado por scripts/tripulacion/caminar.py con Ajian Motion 6.5 (MIT).
// Bucle de reposo en milímetros y milésimas de radián, sobre su media. Columnas:
// cadera (a estribor, sube), tronco y cabeza (rumbo, cabeceo, balanceo).
export const idleSeconds={length:.2f}
export const idle=new Int16Array([
  {body}
])
''')
    sys.exit()

START, END, KEYS = .15, 2.85, 41
POST, STANCE, AFT = .99, .184, 4.24          # rueda, medio paso y tobillos
MIDDLE = 4.27                                # línea por la que camina
size = 1.06                                  # pierna de la tripulación / Ajian
along = pos['hips'][:, 2]
first, last = np.interp([START, END], clock, along)
gauge = 2*POST/(last-first)
# El cuerpo se abre hacia donde va, sin llegar a ponerse de perfil del todo.
turn = 72*rad*(smooth(.30, 1.25, clock) - smooth(1.70, 2.72, clock))
off = smooth(.3, 1.1, clock) - smooth(1.9, 2.8, clock)

key = np.linspace(START, END, KEYS)
columns = []


def put(v):
    columns.append(np.interp(key, clock, v))


hx = -POST + (along-first)*gauge
put(hx)
put((pos['hips'][:, 1]-np.interp(START, clock, pos['hips'][:, 1]))*size)
# El balanceo lateral de la cadera queda a proa y a popa según se gira.
put((MIDDLE-AFT)*off - pos['hips'][:, 0]*size*np.sin(-turn))
yaw, pitch, roll = angles(rot['chest'])
put(-(turn+yaw))
put(pitch - np.interp(START, clock, pitch))
put(-roll)
hyaw, hpitch, _ = angles(rot['head'])
# Mira antes a la otra rueda y vuelve antes a proa.
look = 66*rad*(smooth(.18, .85, clock) - smooth(1.45, 2.35, clock))
put(-(look+hyaw))
put(hpitch - np.interp(START, clock, hpitch))

# Apoyos: desde, hasta, x, z y rumbo del pie.
# El primero y el último son los de gobernar, en skipperPose.
NEAR = .0159
steps = {
    'left': [(0, .92, -POST-STANCE, AFT-NEAR, .19), (1.55, 1.93, .25, MIDDLE-.07, 74*rad), (2.63, 9, POST-STANCE, AFT+NEAR, .09)],
    'right': [(0, .30, -POST+STANCE, AFT+NEAR, -.09), (.97, 1.38, -.25, MIDDLE+.07, 58*rad), (2.08, 9, POST+STANCE, AFT-NEAR, -.19)],
}
for s, side in (('left', -1), ('right', 1)):
    p = pos[s+'Foot']
    raw = np.stack([-POST+(p[:, 2]-first)*gauge, np.full(frames, 0.)], 1)
    fyaw, fpitch, _ = angles(rot[s+'Foot'])
    want = []
    for a, b, x, z, h in steps[s]:
        mid = (clock >= a) & (clock <= b)
        want.append((a, b, x-raw[mid, 0].mean(), z, h))
    dx, z, h = (np.full(frames, float(want[0][i])) for i in (2, 3, 4))
    for u, v in zip(want, want[1:]):
        k = smooth(u[1], v[0], clock)
        for arr, i in ((dx, 2), (z, 3), (h, 4)):
            arr += (v[i]-u[i])*k
    # El pie que pasa se separa del que apoya.
    put(raw[:, 0]+dx)
    put((p[:, 1]-.077)*size)
    put(z)
    put(-h)
    put(fpitch)
for s in ('left', 'right'):
    d = pos[s+'Hand']-pos[s+'UpperArm']
    d = np.einsum('tji,tj->ti', rot['chest'], d)*1.40
    put(d[:, 0]); put(d[:, 1]); put(-d[:, 2])

table = np.round(np.stack(columns, 1)*1000).astype(int)
body = ',\n  '.join(','.join(map(str, r)) for r in table)
open(out, 'w').write(f'''// Generado por scripts/tripulacion/caminar.py con Ajian Motion 6.5 (MIT).
// Milímetros y milésimas de radián, de babor a estribor. Columnas: cadera
// (x, sube, popa), tronco (rumbo, cabeceo, balanceo), cabeza (rumbo, cabeceo),
// pie de babor y de estribor (x, sube, z, rumbo, cabeceo) y manos desde el hombro.
export const walkColumns={table.shape[1]}
export const walkSeconds={END-START:.2f}
export const walk=new Int16Array([
  {body}
])
''')
print(table.shape)
