"""Datos geográficos: proyección, relieve (AWS Terrain Tiles), costas (Natural Earth)
y fronteras históricas (Cliopatria). Todo se descarga una vez y queda en caché."""
import concurrent.futures as cf
import hashlib
import io
import json
import math
import pickle
import time
import urllib.request
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

TILE = 256
UA = {"User-Agent": "mapgen/1.0"}
TERRAIN_URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
NE_URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/{n}.geojson"
CLIO_URL = "https://raw.githubusercontent.com/Seshat-Global-History-Databank/cliopatria/main/cliopatria.geojson.zip"
FUENTES_URL = {
    "Cinzel.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/cinzel/Cinzel%5Bwght%5D.ttf",
    "Oswald.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/oswald/Oswald%5Bwght%5D.ttf",
}


# ---------- proyección Web Mercator en unidades de mundo [0, 1] ----------
def lon2x(lon):
    return (np.asarray(lon, dtype=float) + 180.0) / 360.0


def lat2y(lat):
    r = np.radians(np.clip(np.asarray(lat, dtype=float), -85.0, 85.0))
    return (1.0 - np.log(np.tan(r) + 1.0 / np.cos(r)) / math.pi) / 2.0


def y2lat(y):
    return np.degrees(np.arctan(np.sinh(math.pi * (1.0 - 2.0 * np.asarray(y, dtype=float)))))


# ---------- descargas ----------
def descargar(url, destino, intentos=4):
    destino = Path(destino)
    if destino.exists() and destino.stat().st_size > 0:
        return destino
    destino.parent.mkdir(parents=True, exist_ok=True)
    for i in range(intentos):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                datos = r.read()
            tmp = destino.with_suffix(destino.suffix + ".part")
            tmp.write_bytes(datos)
            tmp.replace(destino)
            return destino
        except Exception:
            if i == intentos - 1:
                raise
            time.sleep(2 ** i)


def fuentes(cache):
    return {n: descargar(u, Path(cache) / "fuentes" / n) for n, u in FUENTES_URL.items()}


# ---------- relieve ----------
def _rango_teselas(region, z):
    lon0, lat0, lon1, lat1 = region
    n = 2 ** z
    tx0, tx1 = int(lon2x(lon0) * n), int(lon2x(lon1) * n)
    ty0, ty1 = int(lat2y(lat1) * n), int(lat2y(lat0) * n)
    return tx0, tx1, ty0, ty1


def _anillos(geom):
    tipo = geom["type"]
    polys = [geom["coordinates"]] if tipo == "Polygon" else geom["coordinates"] if tipo == "MultiPolygon" else []
    for p in polys:
        yield p[0], p[1:]


def _rasterizar(features, z, ox, oy, size, ext=255, agujero=0, base=0):
    img = Image.new("L", size, base)
    d = ImageDraw.Draw(img)
    s = TILE * 2 ** z
    for f in features:
        for ext_ring, holes in _anillos(f["geometry"]):
            a = np.asarray(ext_ring)
            pts = np.column_stack([lon2x(a[:, 0]) * s - ox, lat2y(a[:, 1]) * s - oy])
            if len(pts) >= 3:
                d.polygon([tuple(p) for p in pts], fill=ext)
            for h in holes:
                a = np.asarray(h)
                pts = np.column_stack([lon2x(a[:, 0]) * s - ox, lat2y(a[:, 1]) * s - oy])
                if len(pts) >= 3:
                    d.polygon([tuple(p) for p in pts], fill=agujero)
    return img


def _rampa(valores, paradas):
    xs = [p[0] for p in paradas]
    out = np.empty(valores.shape + (3,), dtype=np.float32)
    for c in range(3):
        out[..., c] = np.interp(valores, xs, [p[1][c] for p in paradas])
    return out


def _hex(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


TIERRA = [(-50, "#a8b98a"), (0, "#a8b98a"), (200, "#b8c08f"), (600, "#cdc69d"), (1200, "#c9b48f"),
          (2000, "#b39d80"), (3000, "#a08d7c"), (4200, "#e9e6e0")]
AGUA = [(0, "#6f9cc4"), (-150, "#5a8bb8"), (-1000, "#3f6f9e"), (-3000, "#2c5684"), (-6000, "#1e3f66")]


def relieve(region, z, cache):
    """Devuelve (imagen RGB, máscara de tierra L, origen_x, origen_y, z) en píxeles globales del zoom z."""
    cache = Path(cache)
    clave = hashlib.md5(json.dumps([region, z, 3]).encode()).hexdigest()[:10]
    png, meta = cache / f"relieve_{clave}.png", cache / f"relieve_{clave}.json"
    png_m = cache / f"tierra_{clave}.png"
    if png.exists() and meta.exists() and png_m.exists():
        m = json.loads(meta.read_text())
        return Image.open(png).convert("RGB"), Image.open(png_m).convert("L"), m["ox"], m["oy"], z

    tx0, tx1, ty0, ty1 = _rango_teselas(region, z)
    w, h = (tx1 - tx0 + 1) * TILE, (ty1 - ty0 + 1) * TILE
    print(f"  relieve: {(tx1 - tx0 + 1) * (ty1 - ty0 + 1)} teselas (zoom {z}) -> {w}x{h}px", flush=True)
    elev = np.zeros((h, w), dtype=np.float32)

    def bajar(xy):
        x, y = xy
        p = descargar(TERRAIN_URL.format(z=z, x=x, y=y), cache / "teselas" / str(z) / f"{x}_{y}.png")
        a = np.asarray(Image.open(p).convert("RGB"), dtype=np.float32)
        return x, y, a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

    trabajos = [(x, y) for x in range(tx0, tx1 + 1) for y in range(ty0, ty1 + 1)]
    with cf.ThreadPoolExecutor(16) as ex:
        for x, y, a in ex.map(bajar, trabajos):
            elev[(y - ty0) * TILE:(y - ty0 + 1) * TILE, (x - tx0) * TILE:(x - tx0 + 1) * TILE] = a

    ox, oy = tx0 * TILE, ty0 * TILE
    tierra = json.loads(descargar(NE_URL.format(n="ne_50m_land"), cache / "ne" / "land.geojson").read_text())
    lagos = json.loads(descargar(NE_URL.format(n="ne_50m_lakes"), cache / "ne" / "lakes.geojson").read_text())
    rios = json.loads(descargar(NE_URL.format(n="ne_50m_rivers_lake_centerlines"),
                                cache / "ne" / "rivers.geojson").read_text())
    mascara = _rasterizar(tierra["features"], z, ox, oy, (w, h))
    lag = _rasterizar(lagos["features"], z, ox, oy, (w, h))
    es_tierra = (np.asarray(mascara) > 127) & (np.asarray(lag) < 128)

    # sombreado: luz desde el noroeste, exageración vertical para que se lea el relieve
    filas = oy + np.arange(h) + 0.5
    lat_filas = y2lat(filas / (TILE * 2 ** z))
    mpp = 156543.03392 * np.cos(np.radians(lat_filas)) / 2 ** z
    p = np.pad(elev, 1, mode="edge")  # suavizado 3x3 para quitar el ruido de las teselas
    suave = sum(p[1 + dy:p.shape[0] - 1 + dy, 1 + dx:p.shape[1] - 1 + dx]
                for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9.0
    gy, gx = np.gradient(suave)
    exag = 4.0
    dzde = exag * gx / mpp[:, None]
    dzdn = -exag * gy / mpp[:, None]
    alt, az = math.radians(42), math.radians(315)
    lx, ly, lz = math.cos(alt) * math.sin(az), math.cos(alt) * math.cos(az), math.sin(alt)
    norma = np.sqrt(dzde ** 2 + dzdn ** 2 + 1)
    sombra = np.clip((-dzde * lx - dzdn * ly + lz) / norma, 0, 1)

    col_t = _rampa(np.maximum(elev, 0), [(v, _hex(c)) for v, c in TIERRA])
    col_t *= (0.30 + 0.95 * sombra)[..., None]
    col_a = _rampa(np.minimum(elev, 0), [(v, _hex(c)) for v, c in sorted(AGUA)])
    col_a *= (0.92 + 0.12 * (sombra - lz))[..., None]
    rgb = np.where(es_tierra[..., None], col_t, col_a)
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB")

    # costa: línea fina más oscura; ríos y lagos
    borde = Image.fromarray((es_tierra * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES)
    img.paste(Image.new("RGB", img.size, (40, 62, 86)), mask=borde.point(lambda v: 120 if v > 0 else 0))
    d = ImageDraw.Draw(img)
    s = TILE * 2 ** z
    for f in lagos["features"]:
        for ring, _ in _anillos(f["geometry"]):
            a = np.asarray(ring)
            pts = np.column_stack([lon2x(a[:, 0]) * s - ox, lat2y(a[:, 1]) * s - oy])
            if len(pts) >= 3:
                d.polygon([tuple(p) for p in pts], fill=(95, 140, 182))
    ancho = max(1, z - 5)
    for f in rios["features"]:
        g = f["geometry"]
        lineas = [g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]
        for ln in lineas:
            a = np.asarray(ln)
            pts = np.column_stack([lon2x(a[:, 0]) * s - ox, lat2y(a[:, 1]) * s - oy])
            d.line([tuple(p) for p in pts], fill=(88, 132, 176), width=ancho, joint="curve")

    png.parent.mkdir(parents=True, exist_ok=True)
    img.save(png)
    m_tierra = Image.fromarray((es_tierra * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(0.7))
    m_tierra.save(png_m)
    meta.write_text(json.dumps({"ox": ox, "oy": oy}))
    return img, m_tierra, ox, oy, z


# ---------- fronteras históricas ----------
def _abrir_cliopatria(ruta, cache):
    if ruta is None:
        ruta = descargar(CLIO_URL, Path(cache) / "cliopatria.geojson.zip")
    ruta = Path(ruta)
    if ruta.suffix == ".zip":
        with zipfile.ZipFile(ruta) as z:
            nombre = next(n for n in z.namelist() if n.endswith(".geojson"))
            return json.load(io.TextIOWrapper(z.open(nombre), encoding="utf-8"))
    return json.loads(ruta.read_text(encoding="utf-8"))


def fronteras(años, region, cache, cliopatria=None, tolerancia=0.02):
    """{año: [polity]} con geometrías simplificadas y recortadas a la región.
    polity = {nombre, area, geom (shapely, lon/lat), anillos [(ext_xy, [huecos_xy])], bbox_xy}"""
    from shapely.geometry import box, shape
    from shapely.validation import make_valid

    años = sorted(set(int(a) for a in años))
    clave = hashlib.md5(json.dumps([años, region, tolerancia, 2]).encode()).hexdigest()[:10]
    pkl = Path(cache) / f"fronteras_{clave}.pkl"
    if pkl.exists():
        return pickle.loads(pkl.read_bytes())

    print("  fronteras: leyendo Cliopatria (tarda unos segundos)...", flush=True)
    datos = _abrir_cliopatria(cliopatria, cache)
    lon0, lat0, lon1, lat1 = region
    caja = box(lon0 - 3, lat0 - 3, lon1 + 3, lat1 + 3)
    por_año = {a: [] for a in años}
    geoms = {}
    for i, f in enumerate(datos["features"]):
        p = f["properties"]
        if p.get("Type") != "POLITY" or p["Name"].startswith("("):
            continue
        activos = [a for a in años if p["FromYear"] <= a <= p["ToYear"]]
        if not activos:
            continue
        g = shape(f["geometry"])
        if not g.intersects(caja):
            continue
        if i not in geoms:
            g = make_valid(g).intersection(caja).simplify(tolerancia, preserve_topology=True)
            if g.is_empty:
                continue
            anillos = []
            polys = getattr(g, "geoms", [g])
            for pg in polys:
                if pg.geom_type != "Polygon" or pg.area < tolerancia ** 2:
                    continue
                ext = np.asarray(pg.exterior.coords)
                ext_xy = np.column_stack([lon2x(ext[:, 0]), lat2y(ext[:, 1])])
                huecos = [np.column_stack([lon2x(np.asarray(h.coords)[:, 0]), lat2y(np.asarray(h.coords)[:, 1])])
                          for h in pg.interiors]
                anillos.append((ext_xy, huecos))
            if not anillos:
                continue
            todos = np.vstack([a[0] for a in anillos])
            geoms[i] = {"nombre": p["Name"], "area": p["Area"], "geom": g, "anillos": anillos,
                        "bbox_xy": (todos[:, 0].min(), todos[:, 1].min(), todos[:, 0].max(), todos[:, 1].max())}
        for a in activos:
            por_año[a].append(geoms[i])
    for a in años:
        por_año[a].sort(key=lambda q: -q["area"])
    pkl.parent.mkdir(parents=True, exist_ok=True)
    pkl.write_bytes(pickle.dumps(por_año))
    return por_año
