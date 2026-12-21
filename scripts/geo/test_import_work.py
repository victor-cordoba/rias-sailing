"""python3 -m unittest discover -s scripts/geo -p test_import_work.py"""
import json
import stat
import struct
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

import import_work as work


def model():
    doc = {
        "asset": {"version": "2.0"},
        "accessors": [{"count": 4, "type": "VEC3", "min": [0, -1, 0], "max": [2, 3, 1]},
                      {"count": 6, "type": "SCALAR"}],
        "meshes": [{"name": "Ría", "primitives": [
            {"attributes": {"POSITION": 0}, "indices": 1},
            {"attributes": {"POSITION": 0}, "mode": 5},
            {"attributes": {"POSITION": 0}, "mode": 6},
            {"attributes": {"POSITION": 0}, "mode": 1},
        ]}],
        "textures": [{"source": 0}], "images": [{"uri": "no-abrir.png"}],
    }
    data = json.dumps(doc).encode()
    data += b" " * (-len(data) % 4)
    return struct.pack("<4sIII4s", b"glTF", 2, 20 + len(data), len(data), b"JSON") + data


class WorkImport(unittest.TestCase):
    def setUp(self):
        parent = tempfile.TemporaryDirectory()
        self.addCleanup(parent.cleanup)
        self.base = Path(parent.name)
        self.zips = [self.base / "a.zip", self.base / "b.zip"]
        self.write(0, [("LEEME.md", "Aquí")])
        self.write(1, [("manifest.json", "{}")])

    def write(self, index, items):
        with zipfile.ZipFile(self.zips[index], "w") as archive:
            for name, payload in items:
                archive.writestr(name, payload)

    def run_import(self):
        return work.import_work(self.zips, self.base)

    def test_common_directory_and_metadata(self):
        geo = struct.pack("<2sHIHHHIII", b"II", 42, 8, 1, 34735, 3, 1, 0, 0)
        self.write(0, [("LEEME.md", "Aquí"), ("m/manifest.json", "{}"),
                       ("vigo-cangas-rande.glb", model()), ("m/orto.JGW", "1\n0\n0\n-1\n3\n4")])
        self.write(1, [("m/manifest.json", "{}"), ("m/RIa.GLB", model()),
                       ("m/fondo.tif", geo), ("acceso-desde-work.json", "{}"),
                       ("probar-fuentes.py", "raise RuntimeError('No ejecutar')")])
        report = self.run_import()
        root = Path(report["carpeta"])
        self.assertEqual((root / "LEEME.md").read_text(encoding="utf8"), "Aquí")
        self.assertTrue((root / "m/fondo.tif").is_file())
        self.assertEqual(report["duplicados_identicos"], ["m/manifest.json"])
        self.assertEqual(report["ausentes"], [])
        self.assertEqual(report["incidencias"], {})
        mesh = report["glb"]["m/RIa.GLB"]
        self.assertEqual(mesh["triangulos_declarados"], 6)
        self.assertEqual(mesh["texturas"], 1)
        self.assertEqual(mesh["detalle"][0]["bbox_local"], [[0, -1, 0], [2, 3, 1]])
        self.assertTrue(report["tiff"]["m/fondo.tif"]["geokeys"])
        self.assertEqual(report["jgw"]["m/orto.JGW"]["E"], -1)
        self.assertNotEqual(self.run_import()["carpeta"], str(root))

    def test_readme_cli(self):
        result = subprocess.run([sys.executable, work.__file__, *self.zips, "--parent",
                                 self.base, "--readme"], capture_output=True, encoding="utf8",
                                check=True)
        self.assertIn("Aquí", result.stdout)

    def test_conflicts_and_cleanup(self):
        for name in ("LEEME.md", "Leeme.md", "LEEME.md/x", "../fuera", "/absoluta",
                     "c:/fuera", "x\\y", "x//y", "./x"):
            with self.subTest(name=name):
                self.write(1, [(name, "diferente")])
                with self.assertRaises(ValueError):
                    self.run_import()
                self.assertCountEqual(self.base.iterdir(), self.zips)

    def test_symlink_and_limits(self):
        link = zipfile.ZipInfo("atajo")
        link.create_system = 3
        link.external_attr = (stat.S_IFLNK | 0o777) << 16
        self.write(1, [(link, "../")])
        with self.assertRaises(ValueError):
            self.run_import()
        self.write(1, [("dos.txt", "data")])
        for key in ("MAX_TOTAL", "MAX_FILE", "MAX_ENTRIES"):
            with patch.object(work, key, 1), self.assertRaises(ValueError):
                self.run_import()
        with self.assertRaises(ValueError):
            work.import_work(self.zips, work.PROJECT)

    def test_crc(self):
        self.zips[1].write_bytes(self.zips[1].read_bytes().replace(b"{}", b"xx", 1))
        with self.assertRaises(zipfile.BadZipFile):
            self.run_import()
        self.assertCountEqual(self.base.iterdir(), self.zips)

    def test_incomplete_sources(self):
        self.write(1, [("ria.glb", b"glTF"), ("foto.tif", b"bad"), ("foto.jgw", "1")])
        report = self.run_import()
        self.assertIn("manifest.json", report["ausentes"])
        self.assertCountEqual(report["incidencias"], ("ria.glb", "foto.tif", "foto.jgw"))


if __name__ == "__main__":
    unittest.main()
