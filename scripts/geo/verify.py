"""Offline VIG1 shoreline and connectivity checks. Not for real navigation."""
import argparse
from base64 import b64decode
from collections import deque
import gzip
import json
import math
from pathlib import Path
import struct

LAT, LON = 42.244, -8.728
NORTH = 111195
EAST = NORTH * math.cos(math.radians(LAT))
HEADER = struct.Struct('<4sHHiiI')
# Approximate water targets and maximum allowed displacement to a clear node, in m.
TARGETS = [('San Simón', 42.306, -8.639, 1100), ('Rande', 42.2877, -8.6611, 550),
           ('Vigo', LAT, LON, 0), ('Cangas', 42.255, -8.783, 750),
           ('Cíes · Rodas', 42.222, -8.894, 850)]


def require(ok, message):
    if not ok:
        raise ValueError(message)


class Grid:
    def __init__(self, path):
        raw = gzip.decompress(b64decode(b''.join(path.read_bytes().split()), validate=True))
        magic, w, h, self.x0, self.z0, step = HEADER.unpack_from(raw)
        require(magic == b'VIG1' and 0 < step <= 128 and len(raw) == HEADER.size+2*w*h,
                'Invalid VIG1 header, resolution or payload')
        self.w, self.h, self.step = w, h, step
        self.y = []
        for i in range(w*h):
            if i % w == 0:
                height = 0
            value = raw[HEADER.size+i] | (raw[HEADER.size+w*h+i] << 8)
            height += (value >> 1) ^ -(value & 1)
            require(0 <= height < 2000, 'Invalid height')
            self.y.append(height)
        print(f'VIG1 {w}×{h}, {step} m, water {self.y.count(0)/(w*h):.1%}')

    def coordinates(self, i):
        return [round(LON + (self.x0+i%self.w*self.step)/EAST, 7),
                round(LAT - (self.z0+i//self.w*self.step)/NORTH, 7)]

    def nearby(self, lat, lon, radius):
        x = ((lon-LON)*EAST-self.x0)/self.step
        z = ((LAT-lat)*NORTH-self.z0)/self.step
        n = math.ceil(radius/self.step)
        for row in range(max(0,round(z)-n), min(self.h,round(z)+n+1)):
            for col in range(max(0,round(x)-n), min(self.w,round(x)+n+1)):
                d = math.hypot(col-x, row-z)*self.step
                if d <= radius+1e-6:
                    yield d, row*self.w+col

    def landmarks(self):
        for name, lat, lon, radius, minimum in [
                ('Monteagudo', 42.236, -8.905, 1600, 100),
                ('Illa do Faro', 42.211, -8.912, 1100, 80),
                ('San Martiño', 42.195, -8.905, 1150, 60),
                ('O Castro', 42.2317, -8.7258, 400, 80)]:
            values = [self.y[i] for _, i in self.nearby(lat, lon, radius)]
            require(values and max(values) >= minimum, f'Insufficient relief near {name}')
            print(f'{name} DSM maximum within {radius} m = {max(values)} m')
        for name, lat, lon in [('Vigo',42.24,-8.728), ('Cangas',42.26,-8.783),
                               ('Rodas',42.222,-8.902), ('Rande',42.2877,-8.6611)]:
            mask = {self.y[i] > 0 for _, i in self.nearby(lat, lon, 1050)}
            require(mask == {True, False}, f'Expected both coast and water at {name}')
        require(all(self.y[i] == 0 for _, i in self.nearby(42.25, -8.754, 200)),
                'Unexpected land in the open estuary')

    def water(self, margin):
        # Keep a ring of zero-valued neighbours. At least one ring ensures
        # no land triangle touches the corridor connecting two accepted nodes.
        w = self.w
        offsets = [j*w+i for i in range(-margin,margin+1) for j in range(-margin,margin+1)]
        allowed = bytearray(len(self.y))
        for row in range(margin,self.h-margin):
            for col in range(margin,w-margin):
                k = row*w+col
                if self.y[k] == 0 and all(not self.y[k+offset] for offset in offsets):
                    allowed[k] = 1
        return allowed

    def bfs(self, allowed, start, end):
        queue, prev = deque([start]), {start: None}
        while queue:
            v = queue.popleft()
            if v == end:
                path = []
                while v is not None:
                    path.append(v)
                    v = prev[v]
                return path[::-1]
            for dx,dz in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,1),(1,-1),(-1,-1)]:
                u = v+dx+dz*self.w
                # No corner cutting across a dry triangle or a blocked edge.
                if u not in prev and allowed[u] and allowed[v+dx] and allowed[v+dz*self.w]:
                    prev[u] = v
                    queue.append(u)
        return []


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file', type=Path)
    parser.add_argument('--margin', type=int, choices=range(1,5), default=1)
    parser.add_argument('--geojson', type=Path, help='Optional QA traces for the game')
    args = parser.parse_args()
    grid = Grid(args.file)
    grid.landmarks()
    allowed = grid.water(args.margin)
    anchors = []
    for name, lat, lon, radius in TARGETS:
        candidates = [(d,i) for d,i in grid.nearby(lat,lon,radius) if allowed[i]]
        require(candidates, f'No clear water near {name} within {radius} m')
        d, i = min(candidates)
        print(f'{name} {grid.coordinates(i)} offset {d:.0f} m')
        anchors.append((name,i))

    traces = []
    for (a,start),(b,end) in zip(anchors,anchors[1:]):
        route = grid.bfs(allowed,start,end)
        require(route, f'Disconnected water mask between {a} and {b}')
        length = 0
        for p,q in zip(route,route[1:]):
            dx, dz = q%grid.w-p%grid.w, q//grid.w-p//grid.w
            require(max(abs(dx),abs(dz)) == 1 and all(allowed[i] for i in
                    (p,q,p+dx,p+dz*grid.w)), 'Nonadjacent or obstructed segment')
            length += math.hypot(dx,dz)*grid.step
        print(f'{a} → {b} BFS {length/1000:.2f} km, {len(route)-1} connected steps')
        traces.append({'type':'Feature', 'properties':{'from':a, 'to':b, 'gameOnly':True},
                       'geometry':{'type':'LineString','coordinates':[grid.coordinates(i) for i in route]}})
    if args.geojson:
        args.geojson.write_text(json.dumps({'type':'FeatureCollection','features':traces}), encoding='utf-8')
    print(f'Connected DSM water mask, margin {args.margin*grid.step} m. '
          'No check of depths, bridge clearance, traffic, structures or gameplay.')


if __name__ == '__main__':
    main()
