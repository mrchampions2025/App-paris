"""Lee un guion en Markdown y lo convierte en proyecto + lista de escenas.

Formato:
    ```proyecto  {json con titulo, region, nombres, colores...}  ```
    ## Escena 01 · Título
    ```mapa  {json con año, vista, resaltar, flechas...}  ```
    Texto de la narración (uno o varios párrafos).
"""
import json
import re
from pathlib import Path

_BLOQUE = re.compile(r"```(proyecto|mapa)\s*\n(.*?)\n```", re.S)
_ESCENA = re.compile(r"^##\s+Escena\s+(\d+)\s*[·\-—:]?\s*(.*)$", re.M)


def _json(texto, donde):
    try:
        return json.loads(texto)
    except json.JSONDecodeError as e:
        raise SystemExit(f"JSON mal escrito en {donde}: {e}") from None


def leer_guion(ruta):
    ruta = Path(ruta)
    md = ruta.read_text(encoding="utf-8")

    m = re.search(r"```proyecto\s*\n(.*?)\n```", md, re.S)
    if not m:
        raise SystemExit("El guion no tiene bloque ```proyecto```")
    proyecto = _json(m.group(1), "bloque proyecto")
    proyecto.setdefault("palabras_por_segundo", 2.1)
    proyecto.setdefault("nombres", {})
    proyecto.setdefault("colores", {})
    proyecto["slug"] = ruta.stem

    cabeceras = list(_ESCENA.finditer(md))
    if not cabeceras:
        raise SystemExit("El guion no tiene escenas (## Escena 01 · ...)")

    escenas = []
    for i, cab in enumerate(cabeceras):
        fin = cabeceras[i + 1].start() if i + 1 < len(cabeceras) else len(md)
        cuerpo = md[cab.end():fin]
        bm = re.search(r"```mapa\s*\n(.*?)\n```", cuerpo, re.S)
        if not bm:
            raise SystemExit(f"La escena {cab.group(1)} no tiene bloque ```mapa```")
        mapa = _json(bm.group(1), f"escena {cab.group(1)}")
        texto = _BLOQUE.sub("", cuerpo)
        texto = re.sub(r"^---+\s*$", "", texto, flags=re.M)
        texto = " ".join(texto.split())
        if "año" not in mapa or "vista" not in mapa:
            raise SystemExit(f"La escena {cab.group(1)} necesita 'año' y 'vista'")
        escenas.append({
            "num": int(cab.group(1)),
            "titulo": cab.group(2).strip(),
            "texto": texto,
            "palabras": len(texto.split()),
            **mapa,
        })
    return proyecto, escenas


def duracion_estimada(escena, wps):
    return max(4.0, escena["palabras"] / wps + 0.6)


def _srt_tiempo(s):
    ms = int(round(s * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    seg, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{seg:02},{ms:03}"


def escribir_srt(escenas, ruta):
    """Subtítulos: reparte el tiempo de cada escena entre sus frases según su longitud."""
    lineas, n = [], 1
    for e in escenas:
        frases = [f for f in re.split(r"(?<=[.!?])\s+", e["texto"]) if f]
        if not frases:
            continue
        util = e["duracion"] - 0.5
        total = sum(len(f) for f in frases)
        t = e["inicio"] + 0.25
        for f in frases:
            d = util * len(f) / total
            lineas += [str(n), f"{_srt_tiempo(t)} --> {_srt_tiempo(t + d)}", f, ""]
            n += 1
            t += d
    Path(ruta).write_text("\n".join(lineas), encoding="utf-8")
