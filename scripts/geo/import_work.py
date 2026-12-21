"""Inspección local de dos ZIP de Work. No carga scripts, imágenes ni URI externas.

python3 scripts/geo/import_work.py uno.zip dos.zip [--readme] [--parent DIRECTORIO]
La carpeta generada permanece para revisión. Eliminarla después de la inspección.
"""
import argparse
import json
import math
import shutil
import stat
import struct
import sys
import tempfile
import unicodedata
import zipfile
import zlib
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[2]
MIB = 1024 * 1024
MAX_ENTRIES = 12_000
MAX_FILE = 2048 * MIB
MAX_TOTAL = 6144 * MIB
MAX_METADATA = 16 * MIB
DEVICES = {"CON", "NUL", "PRN", "AUX"} | {f"{p}{n}" for p in ("COM", "LPT") for n in range(10)}
EXPECTED = ("leeme.md", "manifest.json", "vigo-cangas-rande.glb", "ria.glb",
            "probar-fuentes.py", "acceso-desde-work.json")


def parts_for(info):
    name = info.orig_filename
    parts = name.removesuffix("/").split("/")
    if (len(name) > 1024 or len(parts) > 32 or ":" in name or "\\" in name
            or any(unicodedata.category(c).startswith("C") for c in name)
            or any(p in ("", ".", "..") or p.endswith((" ", "."))
                   or p.split(".")[0].upper() in DEVICES for p in parts)):
        raise ValueError(f"Ruta no admitida: {name!r}")
    kind = stat.S_IFMT(info.external_attr >> 16)
    if kind not in (0, stat.S_IFDIR if info.is_dir() else stat.S_IFREG):
        raise ValueError(f"Enlace o archivo especial: {name!r}")
    if info.flag_bits & 1 or info.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED, zipfile.ZIP_LZMA):
        raise ValueError(f"ZIP cifrado o compresión no admitida: {name!r}")
    if (info.file_size > MAX_FILE or (info.is_dir() and info.file_size)
            or info.file_size > max(16 * MIB, 1000 * info.compress_size)):
        raise ValueError(f"Tamaño o compresión excesiva: {name!r}")
    return parts


def copy_member(archive, info, path, duplicate):
    # Abrir con el ZipInfo exacto permite detectar duplicados incluso en un ZIP.
    # Leer hasta EOF verifica el CRC de cada copia, incluidas las repetidas.
    size = 0
    with archive.open(info) as src, path.open("rb" if duplicate else "xb") as dst:
        while chunk := src.read(MIB):
            size += len(chunk)
            if size > info.file_size:
                raise ValueError(f"Exceso de datos: {path}")
            if duplicate:
                if dst.read(len(chunk)) != chunk:
                    raise ValueError(f"Contenido distinto en la misma ruta: {path}")
            else:
                dst.write(chunk)
        if size != info.file_size or (duplicate and dst.read(1)):
            raise ValueError(f"Tamaño distinto en la misma ruta: {path}")


def unpack(archives, root):
    names, files, duplicates = {}, [], []
    entries = total = 0
    for source in archives:
        if not source.is_file() or source.stat().st_size > MAX_TOTAL:
            raise ValueError(f"No es un ZIP regular de tamaño admitido: {source}")
        with zipfile.ZipFile(source) as archive:
            for info in archive.infolist():
                entries += 1
                total += info.file_size
                if entries > MAX_ENTRIES or total > MAX_TOTAL:
                    raise ValueError("Límite conjunto de entradas o bytes superado")
                parts = parts_for(info)
                name = "/".join(parts)
                # Rechazar colisiones entre fichero/directorio y alias de macOS.
                for i in range(1, len(parts) + 1):
                    prefix = "/".join(parts[:i])
                    key = unicodedata.normalize("NFC", prefix).casefold()
                    record = (prefix, i < len(parts) or info.is_dir())
                    if names.setdefault(key, record) != record:
                        raise ValueError(f"Conflicto de rutas: {prefix!r}")
                path = root.joinpath(*parts)
                if info.is_dir():
                    with archive.open(info) as directory:
                        directory.read(1)
                    path.mkdir(parents=True, exist_ok=True)
                    continue
                path.parent.mkdir(parents=True, exist_ok=True)
                duplicate = path.exists()
                copy_member(archive, info, path, duplicate)
                (duplicates if duplicate else files).append(name)
    return sorted(files), duplicates


def accessor(accessors, index):
    if type(index) is not int or not 0 <= index < len(accessors):
        raise ValueError("Índice de accessor inválido")
    item = accessors[index]
    if type(item["count"]) is not int or not 0 < item["count"] <= 0xffffffff:
        raise ValueError("Recuento inválido")
    return item


def mesh_info(mesh, accessors):
    triangles = 0
    boxes = []
    for primitive in mesh["primitives"]:
        position = accessor(accessors, primitive["attributes"]["POSITION"])
        stream = accessor(accessors, primitive["indices"]) if "indices" in primitive else position
        n = stream["count"]
        mode = primitive.get("mode", 4)
        if mode not in range(7) or (mode == 4 and n % 3):
            raise ValueError("Topología de primitiva inválida")
        if mode == 4:
            triangles += n // 3
        elif mode in (5, 6):
            triangles += max(0, n - 2)
        if "min" in position and "max" in position:
            lo, hi = position["min"], position["max"]
            if (len(lo) != 3 or len(hi) != 3
                    or not all(math.isfinite(v) for v in lo + hi)
                    or any(a > b for a, b in zip(lo, hi))):
                raise ValueError("Límites POSITION inválidos")
            boxes.append((lo, hi))
    bounds = None
    if boxes and len(boxes) == len(mesh["primitives"]):
        bounds = [[fn(b[j][axis] for b in boxes) for axis in range(3)]
                  for j, fn in enumerate((min, max))]
    return dict(nombre=mesh.get("name", "")[:120], triangulos=triangles, bbox_local=bounds)


def glb(path):
    # Solo metadatos de glTF 2.0. Las cajas están en espacio local de cada malla,
    # sin transformaciones de nodos, repetición de instancias ni deformaciones.
    with path.open("rb") as f:
        magic, version, size, length, kind = struct.unpack("<4sIII4s", f.read(20))
        if (magic != b"glTF" or version != 2 or size != path.stat().st_size
                or kind != b"JSON" or length % 4 or length > min(MAX_METADATA, size - 20)):
            raise ValueError("Cabecera GLB no admitida")
        doc = json.loads(f.read(length))
        if doc["asset"]["version"] != "2.0":
            raise ValueError("Versión glTF no admitida")
        while f.tell() < size:
            length, kind = struct.unpack("<I4s", f.read(8))
            if length % 4 or f.tell() + length > size:
                raise ValueError("Bloque GLB incompleto")
            f.seek(length, 1)
    meshes = [mesh_info(m, doc["accessors"]) for m in doc.get("meshes", [])]
    images = doc.get("images", [])
    return dict(mallas=len(meshes), detalle=meshes,
                triangulos_declarados=sum(m["triangulos"] for m in meshes),
                texturas=len(doc.get("textures", [])), imagenes=len(images),
                imagenes_externas=sum("uri" in im and not im["uri"].startswith("data:")
                                     for im in images))


def tiff(path):
    # Localizar etiquetas en el primer IFD. No decodificar píxeles ni asumir CRS.
    with path.open("rb") as f:
        endian = {b"II": "<", b"MM": ">"}[f.read(2)]

        def number(fmt):
            return struct.unpack(endian + fmt, f.read(struct.calcsize(endian + fmt)))[0]

        version = number("H")
        if version == 42:
            offset, count, stride = number("I"), "H", 12
        elif version == 43 and number("H") == 8 and number("H") == 0:
            offset, count, stride = number("Q"), "Q", 20
        else:
            raise ValueError("Versión TIFF inválida")
        f.seek(offset)
        n = number(count)
        if n > 4096:
            raise ValueError("Demasiadas etiquetas TIFF")
        tags = set()
        for _ in range(n):
            tag, = struct.unpack(endian + "H", f.read(2))
            tags.add(tag)
            f.seek(stride - 2, 1)
        if f.tell() > path.stat().st_size:
            raise ValueError("IFD truncado")
        return dict(geokeys=34735 in tags,
                    etiquetas_geo=sorted(tags & {33550, 33922, 34264, 34735, 34736, 34737}))


def inventory(root, files):
    wanted = {key: [] for key in EXPECTED}
    models, rasters, worlds, issues = {}, {}, {}, {}
    for name in files:
        path = root / name
        filename, ext = path.name.casefold(), path.suffix.casefold()
        if filename in wanted:
            wanted[filename].append(name)
        try:
            if ext == ".glb":
                models[name] = glb(path)
            elif ext in (".tif", ".tiff", ".geotiff"):
                rasters[name] = tiff(path)
            elif ext in (".jgw", ".jpgw", ".jpegw"):
                if path.stat().st_size > 4096:
                    raise ValueError("Archivo de georreferenciación excesivo")
                coeff = list(map(float, path.read_text(encoding="utf-8-sig").split()))
                if len(coeff) != 6 or not all(map(math.isfinite, coeff)):
                    raise ValueError("JGW inválido")
                worlds[name] = dict(zip("ADBECF", coeff))
            elif filename == "manifest.json":
                if path.stat().st_size > MAX_METADATA:
                    raise ValueError("Manifiesto demasiado grande")
                json.loads(path.read_bytes())
        except (ValueError, TypeError, KeyError, OSError, AttributeError, struct.error,
                RecursionError, OverflowError) as error:
            issues[name] = type(error).__name__
    return dict(buscados=wanted, ausentes=[k for k, v in wanted.items() if not v],
                glb=models, tiff=rasters, jgw=worlds, incidencias=issues)


def import_work(archives, parent=None):
    if len(archives) != 2:
        raise ValueError("Se requieren dos archivos ZIP")
    base = Path(parent or tempfile.gettempdir()).resolve()
    if base == PROJECT or PROJECT in base.parents:
        raise ValueError("Selecciona una carpeta temporal fuera del repositorio")
    root = Path(tempfile.mkdtemp(prefix="rias-work-", dir=base))
    try:
        files, duplicates = unpack(archives, root)
        return dict(carpeta=str(root), archivos=len(files), duplicados_identicos=duplicates,
                    **inventory(root, files))
    except BaseException:
        shutil.rmtree(root)
        raise


def show_readme(report):
    for name in report["buscados"]["leeme.md"]:
        path = Path(report["carpeta"]) / name
        print(f"LEEME del adjunto {name!r}")
        if path.stat().st_size > MAX_METADATA:
            print("  Leer el documento extenso en la carpeta temporal.")
            continue
        for line in path.read_text(encoding="utf-8-sig", errors="replace").splitlines():
            print("  |", "".join(c if c.isprintable() else " " for c in line))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archives", type=Path, nargs=2)
    parser.add_argument("--parent", type=Path, help="Directorio existente fuera del repositorio")
    parser.add_argument("--readme", action="store_true", help="Mostrar los LEEME.md como texto")
    args = parser.parse_args()
    try:
        report = import_work(args.archives, args.parent)
    except (OSError, ValueError, zipfile.BadZipFile, NotImplementedError, zlib.error) as error:
        sys.exit(f"Importación cancelada: {error!a}")
    print(json.dumps(report, indent=2))
    if args.readme:
        show_readme(report)


if __name__ == "__main__":
    main()
