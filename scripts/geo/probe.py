"""Sondeo público y de solo lectura. Python 3.11+ en Linux, sin dependencias.

python3 scripts/geo/probe.py > fuentes.jsonl

Una línea JSON por petición. Los límites geográficos son de búsqueda, no de
navegación. Un catálogo accesible no acredita cobertura, calidad ni derechos
de redistribución. Un fallo de una fuente no impide consultar el resto.
"""
import json
import re
import signal
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from html import unescape
from http.client import HTTPException
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from zoneinfo import ZoneInfo

# Oeste, sur, este, norte en grados. Cíes, Vigo, Cangas, Rande y San Simón.
AREA = (-8.96, 42.15, -8.57, 42.38)
BBOX = ",".join(map(str, AREA))
LIMIT = 2 * 1024 * 1024
THREDDS = "https://thredds.meteogalicia.gal/thredds/"


class SameOrigin(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        dest = urlsplit(newurl)
        if dest.scheme == "https" and dest.netloc == urlsplit(req.full_url).netloc:
            return super().redirect_request(req, fp, code, msg, headers, newurl)
        return None


client = build_opener(SameOrigin)


def deadline(*_):
    raise TimeoutError()


def emit(**row):
    print(json.dumps(row, ensure_ascii=False, separators=(",", ":")), flush=True)


def probe(source, url, parse=None):
    row = dict(fuente=source, url=url)
    try:
        # Acota también DNS, redirecciones y lecturas lentas en el runner.
        signal.alarm(7)
        request = Request(url, headers={
            "User-Agent": "RiasSailing/0.1 (https://sailing.victorcordoba.com/)",
            "Accept-Encoding": "identity",
        })
        with client.open(request, timeout=5) as response:
            row.update(http=response.status, mime=response.headers.get_content_type())
            if response.url != url:
                row["url_final"] = response.url
            size = LIMIT if parse else 65536
            raw = response.read(size + 1)
        if parse:
            if len(raw) > size:
                row["estado"] = "supera el límite de lectura"
                return
            info = parse(raw)
            row.update(estado="respuesta analizada", datos=info)
            return info
        title = re.search(rb"<title[^>]*>(.*?)</title>", raw, re.I | re.S)
        row.update(estado="solo acceso web", titulo=(
            unescape(" ".join(title[1].decode("utf-8", "replace").split()))[:120]
            if title else None))
    except HTTPError as error:
        row.update(http=error.code, estado="error HTTP o redirección externa")
        error.close()
    except (OSError, HTTPException, AttributeError, ValueError, KeyError, TypeError, ET.ParseError,
            IndexError, RecursionError) as error:
        row.update(estado="sin verificar", error=type(error).__name__)
    finally:
        signal.alarm(0)
        emit(**row)


def xml(raw):
    if re.search(rb"<!ENTITY", raw, re.I):
        raise ValueError("entidades XML")
    return ET.fromstring(raw)


def wms(raw):
    root = xml(raw)
    if not root.tag.endswith(("WMS_Capabilities", "WMT_MS_Capabilities")):
        raise ValueError("se esperaba WMS")
    layers = []
    for layer in root.findall(".//{*}Layer"):
        name = layer.findtext("{*}Name")
        if not name:
            continue
        box = layer.find("{*}EX_GeographicBoundingBox")
        relation = "sin extensión propia"
        if box is not None:
            w, s, e, n = [float(box.findtext("{*}" + key)) for key in
                          ("westBoundLongitude", "southBoundLatitude",
                           "eastBoundLongitude", "northBoundLatitude")]
            if e < AREA[0] or n < AREA[1] or w > AREA[2] or s > AREA[3]:
                continue
            relation = "intersección de envolventes"
        layers.append([name[:100], relation])
    return dict(capas_candidatas=len(layers), muestra=layers[:10])


def wcs(raw):
    ids = [x.text for x in xml(raw).findall(".//{*}CoverageId")]
    if not ids:
        raise ValueError("sin identificadores WCS")
    return dict(coberturas=ids[:20])


def tide(raw):
    # Inspecciona únicamente el primer registro de cada lista. Mantiene nombres
    # originales para no asignar por inferencia puerto, datum, unidad o huso.
    fields = {}

    def walk(node, key, depth):
        if depth > 8 or len(fields) >= 45:
            return
        if isinstance(node, dict):
            for name, value in node.items():
                walk(value, key + "." + name[:64], depth + 1)
        elif isinstance(node, list):
            fields[key] = {"registros": len(node)}
            if node:
                walk(node[0], key + "[0]", depth + 1)
        else:
            fields[key] = node[:100] if isinstance(node, str) else node

    walk(json.loads(raw), "$", 0)
    return dict(campos_y_muestra=fields)


def mohid(raw):
    paths = [d.get("urlPath", "") for d in xml(raw).findall(".//{*}dataset")]
    files = sorted(p for p in paths if re.fullmatch(
        r"[\w/-]*MOHID_Vigo_\d{8}_\d{4}\.nc4?", p, re.I))
    return dict(archivos=len(files), ejemplo=files[-1] if files else None)


def variables(raw):
    text = raw.decode()
    if "Dataset" not in text:
        raise ValueError("se esperaba OPeNDAP DDS")
    return dict(variables=re.findall(
        r"(?:Float32|Float64|Int32|Int16|Byte)\s+(\w+)\s*\[", text)[:30])


def stations(raw):
    records = json.loads(raw)["listUltimos10min"]
    return [{"id": r.get("idEstacion"), "utc": r.get("instanteLecturaUTC"),
             "viento": [m.get("codigoParametro") for m in r.get("listaMedidas", [])
                        if str(m.get("codigoParametro")).startswith(("VV_", "DV_"))]}
            for r in records[:5]]


def sentinel(raw):
    results = json.loads(raw)["features"]
    return [{"id": f["id"], "fecha": f["properties"].get("datetime"),
             "bbox": f.get("bbox"), "nubes_pct_escena": f["properties"].get("eo:cloud_cover")}
            for f in results[:3]]


def commons(raw):
    files = json.loads(raw)["query"]["geosearch"]
    return dict(resultados_limitados=len(files), ids=[x["pageid"] for x in files[:3]])


def osm(raw):
    data = json.loads(raw)
    if "remark" in data:
        raise ValueError("consulta incompleta")
    coast, marks = data["elements"]
    return dict(vias_costa=coast["tags"]["total"], objetos_seamark=marks["tags"]["total"])


def main():
    signal.signal(signal.SIGALRM, deadline)
    now = datetime.now(timezone.utc)
    date = now.astimezone(ZoneInfo("Europe/Madrid")).strftime("%Y%m%d")
    emit(utc=now.isoformat(), bbox_lon_lat=AREA, fecha_consulta_ihm=date,
         aviso="Diagnóstico de acceso y metadatos. Verificar datum, licencias y cobertura local.")
    probe("MeteoGalicia · mareas",
          "https://servizos.meteogalicia.gal/mgrss/predicion/mareas/jsonMareas.action?idPorto=3",
          tide)
    probe("IHM · mareas", "https://ideihm.covam.es/api-ihm/getmarea?"
          f"request=gettide&id=29&format=json&date={date}", tide)
    probe("MeteoGalicia · estaciones", "https://servizos.meteogalicia.gal/mgrss/observacion/"
          "ultimos10minEstacionsMeteo.action?idEst=14001,10125", stations)
    catalog = probe("MeteoGalicia · MOHID Vigo",
                    THREDDS + "catalog/mohid_vigo/fmrc/files/catalog.xml", mohid)
    if catalog and catalog["ejemplo"]:
        probe("MOHID · variables", THREDDS + "dodsC/" + catalog["ejemplo"] + ".dds", variables)

    caps = "?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0"
    probe("IGN · PNOA máxima actualidad", "https://www.ign.es/wms-inspire/pnoa-ma" + caps, wms)
    probe("IGN · elevación", "https://servicios.idee.es/wcs-inspire/mdt"
          "?SERVICE=WCS&REQUEST=GetCapabilities&VERSION=2.0.1", wcs)
    probe("IGN · PNOA LiDAR", "https://pnoa.ign.es/web/portal/pnoa-lidar/productos-a-descarga")
    for series in ("MDT02", "MDT05", "MDT25"):
        probe("CNIG · " + series, "https://centrodedescargas.cnig.es/CentroDescargas/"
              "catalogo.do?Serie=" + series)
    probe("Xunta · IET", "https://mapas.xunta.gal/es/mapas/informacion-geografica/centro-de-descargas")
    probe("INTECMAR · batimetría de San Simón", "https://xeocatalogo.intecmar.gal/geonetwork/srv/"
          "api/records/GLG_INTECMAR_BATIMETRIA_SANSIMON_2014/formatters/xsl-view?view=inspire")
    probe("EMODnet · batimetría", "https://ows.emodnet-bathymetry.eu/wms" + caps, wms)
    probe("Copernicus Marine · IBI",
          "https://data.marine.copernicus.eu/product/IBI_ANALYSISFORECAST_PHY_005_001/description")
    probe("Copernicus · Sentinel-2 L2A", "https://stac.dataspace.copernicus.eu/v1/search?"
          f"collections=sentinel-2-l2a&bbox={BBOX}&limit=3", sentinel)
    probe("Puertos del Estado", "https://portus.puertos.es/Portus/html/info/infotr.html")
    probe("Autoridad Portuaria de Vigo", "https://www.apvigo.es/")
    probe("Portos de Galicia", "https://portosdegalicia.gal/")

    w, s, e, n = AREA
    area = f"({s},{w},{n},{e})"
    query = (f'[out:json][timeout:5];way["natural"="coastline"]{area};out count;'
             f'nwr["seamark:type"]{area};out count;')
    probe("OpenStreetMap · costa y señalización de OpenSeaMap",
          "https://overpass-api.de/api/interpreter?" + urlencode({"data": query}), osm)
    probe("OpenSeaMap", "https://www.openseamap.org/")
    probe("OpenAerialMap", f"https://api.openaerialmap.org/meta?bbox={BBOX}&limit=3",
          lambda raw: dict(resultados_limitados=len(json.loads(raw)["results"])))
    for name, point in [("Cíes", "42.22|-8.904"), ("Cangas", "42.26|-8.78"),
                        ("Vigo", "42.24|-8.728"), ("Rande", "42.288|-8.66"),
                        ("San Simón", "42.307|-8.628")]:
        params = urlencode(dict(action="query", list="geosearch", gsnamespace=6,
                                gscoord=point, gsradius=4000, gslimit=10, format="json"))
        probe("Wikimedia Commons · " + name,
              "https://commons.wikimedia.org/w/api.php?" + params, commons)


if __name__ == "__main__":
    main()
