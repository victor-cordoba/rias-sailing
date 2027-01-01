"""Mapas fuera de Galicia: extensión, origen y conversión de coordenadas.

Cada mapa usa la misma cuadrícula local que la ría: metros, X este, Z sur,
equirectangular alrededor de su propio origen. Las teselas miden 4096 m."""
import math, pathlib

RAIZ = pathlib.Path(__file__).resolve().parents[2]
GRADO = 111195
TESELA = 4096

class Mapa:
    def __init__(self, nombre, lat, lon, x0, z0, columnas, filas, arriba=0):
        self.nombre, self.lat, self.lon, self.x0, self.z0 = nombre, lat, lon, x0, z0
        self.columnas, self.filas = columnas, filas
        self.ancho, self.fondo = columnas * TESELA, filas * TESELA
        # Filas añadidas al norte después: 1-n1, 1-n2. La 0-0 no se mueve.
        self.arriba, self.destino = arriba, None
        self.escala = GRADO * math.cos(math.radians(lat))

    def grados(self, x, z):
        """Longitud y latitud de un punto del juego."""
        return self.lon + x / self.escala, self.lat - z / GRADO

    def metros(self, lon, lat):
        return (lon - self.lon) * self.escala, (self.lat - lat) * GRADO

    def caja(self, x0=None, z0=None, ancho=None, fondo=None):
        """Oeste, sur, este y norte en grados de un rectángulo en metros."""
        x0 = self.x0 if x0 is None else x0
        z0 = self.z0 if z0 is None else z0
        o, n = self.grados(x0, z0)
        e, s = self.grados(x0 + (ancho or self.ancho), z0 + (fondo or self.fondo))
        return o, s, e, n

    def esquina(self, clave):
        c, f = (int(n.replace('n', '-')) for n in clave.split('-'))
        return self.x0 + c * TESELA, self.z0 + (f + self.arriba) * TESELA

    @property
    def salida(self):
        d = self.destino or RAIZ / 'public/geodata' / self.nombre
        d.mkdir(parents=True, exist_ok=True)
        return d

MAPAS = {m.nombre: m for m in (
    Mapa('creus', 42.285, 3.285, -16384, -20480, 6, 12, arriba=2),
    Mapa('eivissa', 38.92, 1.41, -22528, -24576, 11, 14),
    Mapa('brava', 41.914, 3.176, -12288, -16384, 6, 7),
    Mapa('bravasur', 41.76, 2.95, -16384, -12288, 8, 7),
    Mapa('maresme', 41.60, 2.615, -16384, -12288, 8, 7),
    Mapa('barcelona', 41.45, 2.305, -16384, -12288, 8, 7),
    Mapa('garraf', 41.25, 1.88, -20480, -12288, 10, 7),
    Mapa('daurada', 41.14, 1.425, -18432, -12288, 9, 7),
    Mapa('dauradasur', 40.98, 0.98, -20480, -16384, 10, 8),
    Mapa('delta', 40.68, 0.70, -18432, -18432, 9, 9),
)}
