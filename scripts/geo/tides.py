"""Contraste diario de extremos de marea de Vigo, sin uso náutico.

Ejecutar en Linux con python3 scripts/geo/tides.py. Contrasta dos hipótesis
sobre los relojes publicados. La concordancia de una fecha no fija por sí
sola ni la zona horaria oficial ni la referencia vertical.
"""
import json
import math
import signal
from datetime import date, datetime, time, timedelta, timezone
from http.client import HTTPException
from urllib.request import Request
from zoneinfo import ZoneInfo

from probe import LIMIT, client, deadline, emit

MADRID = ZoneInfo("Europe/Madrid")
UTC = timezone.utc
MG = "https://servizos.meteogalicia.gal/mgrss/predicion/mareas/jsonMareas.action?idPorto=3"
IHM = "https://ideihm.covam.es/api-ihm/getmarea?request=gettide&id=29&format=json&date="
ERRORS = (KeyError, TypeError, ValueError, OSError, HTTPException, IndexError, AttributeError)


def read(url):
    signal.alarm(8)
    try:
        req = Request(url, headers={"User-Agent": "RiasSailing/0.1 (https://sailing.victorcordoba.com/)"})
        with client.open(req, timeout=6) as response:
            body = response.read(LIMIT + 1)
        if len(body) > LIMIT:
            raise ValueError("respuesta excesiva")
        return json.loads(body)["mareas"]
    finally:
        signal.alarm(0)


def event(day, row, key):
    kind = {"preamar": "P", "pleamar": "P", "baixamar": "B", "bajamar": "B"}[
        row[key].strip().casefold()]
    height = float(row["altura"])
    stamp = datetime.combine(day, time.fromisoformat(row["hora"]))
    if stamp.tzinfo is not None or not math.isfinite(height):
        raise ValueError("formato inesperado")
    return stamp, kind, height


def galicia():
    record = read(MG)[0]
    if record["nomePorto"] != "Vigo" or int(record["idPorto"]) != 3:
        raise ValueError("puerto inesperado")
    day = date.fromisoformat(record["data"][:10])
    events = [event(date.fromisoformat(r["data"][:10]), r, "tipoMarea")
              for r in record["listaMareas"]]
    if not events or any(t.date() != day for t, _, _ in events):
        raise ValueError("día inválido")
    return day, sorted(events)


def navy(day):
    record = read(IHM + day.strftime("%Y%m%d"))
    if record["puerto"] != "Vigo" or int(record["id"]) != 29 or record["fecha"] != day.isoformat():
        raise ValueError("puerto o fecha inesperados")
    events = [event(day, r, "tipo") for r in record["datos"]["marea"]]
    if len(events) != int(record["ndatos"]) or not events:
        raise ValueError("día incompleto")
    return events


def compare(mg, ihm, zone):
    # Mismo tipo, asignación única y ventana que admite el desfase de verano.
    available = list(ihm)
    pairs = []
    omitted = 0
    for clock, kind, height in mg:
        local = clock.replace(tzinfo=zone)
        if local.utcoffset() != local.replace(fold=1).utcoffset():
            # Hora repetida o inexistente en Europe/Madrid.
            omitted += 1
            continue
        utc = local.astimezone(UTC)
        candidates = [(abs((t - utc).total_seconds()), t, h)
                      for t, k, h in available if k == kind]
        if not candidates or min(candidates)[0] > 3 * 3600:
            continue
        _, t, h = min(candidates)
        available.remove((t, kind, h))
        pairs.append([kind, clock.strftime("%H:%M"), t.strftime("%dT%H:%MZ"),
                      t.astimezone(MADRID).strftime("%H:%M%z"),
                      round((utc - t).total_seconds() / 60, 2),
                      height, h, round(height - h, 3)])
    return dict(pares=len(pairs), horas_DST_omitidas=omitted,
                media_abs_min=round(sum(abs(r[4]) for r in pairs) / len(pairs), 2) if pairs else None,
                filas=pairs)


def main():
    signal.signal(signal.SIGALRM, deadline)
    day, mg = galicia()
    counts = {}
    ihm = []
    for offset in (-1, 0, 1):
        current = day + timedelta(days=offset)
        try:
            rows = navy(current)
            counts[str(current)] = len(rows)
            ihm.extend((t.replace(tzinfo=UTC), k, h) for t, k, h in rows)
        except ERRORS as error:
            counts[str(current)] = type(error).__name__
    emit(mareas_vigo=str(day), consulta_utc=datetime.now(UTC).isoformat(timespec="seconds"),
         MeteoGalicia_3=len(mg), IHM_29_por_dia=counts,
         hipotesis="IHM en UTC. Contraste de dos interpretaciones de MeteoGalicia.",
         columnas=["P=pleamar/B=bajamar", "hora_MG", "día_hora_IHM_UTC", "IHM_Madrid",
                   "min_MG_menos_IHM", "altura_MG", "altura_IHM", "diferencia_bruta"],
         MG_Madrid=compare(mg, ihm, MADRID), MG_UTC=compare(mg, ihm, UTC),
         limites="Alturas originales sin transformar. Confirmar unidades, datum y husos antes de usar.")


if __name__ == "__main__":
    try:
        main()
    except ERRORS as exc:
        emit(mareas_vigo="sin comparación", error=type(exc).__name__)
        raise SystemExit(1)
