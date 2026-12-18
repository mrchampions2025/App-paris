"""Dibuja cada fotograma: relieve + fronteras + flechas + puntos + textos + retratos."""
import colorsys
import hashlib
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

from .geo import TILE, lat2y, lon2x, y2lat

DORADO = (226, 196, 128)
CREMA = (246, 238, 220)
TINTA = (24, 20, 16)


def ease(t):
    t = min(1.0, max(0.0, t))
    return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


def clamp01(t):
    return min(1.0, max(0.0, t))


def hex2rgb(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def color_por_nombre(nombre):
    h = int(hashlib.md5(nombre.encode()).hexdigest()[:8], 16)
    r, g, b = colorsys.hsv_to_rgb((h % 360) / 360, 0.45 + (h >> 9) % 20 / 100, 0.62 + (h >> 13) % 20 / 100)
    return int(r * 255), int(g * 255), int(b * 255)


def oscurecer(c, f=0.55):
    return tuple(int(v * f) for v in c)


def año_texto(a):
    a = int(round(a))
    return f"{-a} a. C." if a < 0 else f"{a} d. C."


class Camara:
    """Centro en unidades de mundo (x, y) y ancho visible en grados de longitud."""

    def __init__(self, x, y, ancho):
        self.x, self.y, self.ancho = x, y, ancho

    @classmethod
    def desde_vista(cls, v):
        lon, lat, ancho = v
        return cls(float(lon2x(lon)), float(lat2y(lat)), float(ancho))

    def escalada(self, f):
        return Camara(self.x, self.y, self.ancho * f)


def interpolar_camara(a, b, t, vuelo=True):
    e = ease(t)
    x = a.x + (b.x - a.x) * e
    y = a.y + (b.y - a.y) * e
    log_w = math.log(a.ancho) + (math.log(b.ancho) - math.log(a.ancho)) * e
    w = math.exp(log_w)
    if vuelo:
        # si el salto es largo, se aleja un poco a mitad de camino (efecto "vuelo")
        dist = math.hypot(b.x - a.x, b.y - a.y) * 360
        k = min(1.2, dist / max(a.ancho, b.ancho) * 0.6)
        w *= 1 + k * math.sin(math.pi * e)
    return Camara(x, y, w)


class Render:
    def __init__(self, proyecto, escenas, base, tierra, ox, oy, z, fronteras, fuentes, assets, cache, ancho=1920,
                 alto=1080, ss=2):
        self.cache = cache
        self.p, self.esc = proyecto, escenas
        self.base, self.tierra, self.ox, self.oy, self.z = base, tierra, ox, oy, z
        self.S = TILE * 2 ** z
        self.fr = fronteras
        self.W, self.H, self.ss = ancho, alto, ss
        self.k = ancho / 1920  # escala de tamaños respecto a 1080p
        self.fuente_ruta = fuentes
        self._fuentes = {}
        self.assets = Path(assets) if assets else None
        self.colores = {n: hex2rgb(c) for n, c in proyecto.get("colores", {}).items()}
        self.nombres = proyecto.get("nombres", {})
        self._retratos = {}
        self.viñeta = self._viñeta()
        self._preparar_tiempos()

    # ---------- utilidades ----------
    def fuente(self, nombre, tam, peso=700):
        clave = (nombre, int(tam), peso)
        if clave not in self._fuentes:
            f = ImageFont.truetype(str(self.fuente_ruta[nombre]), max(8, int(tam)))
            try:
                f.set_variation_by_axes([peso])
            except Exception:
                pass
            self._fuentes[clave] = f
        return self._fuentes[clave]

    def _viñeta(self):
        y, x = np.mgrid[0:self.H, 0:self.W]
        r = np.hypot((x - self.W / 2) / (self.W / 2), (y - self.H / 2) / (self.H / 2))
        a = np.clip((r - 0.55) / 0.9, 0, 1) ** 1.6 * 170
        img = np.zeros((self.H, self.W, 4), np.uint8)
        img[..., 3] = a.astype(np.uint8)
        return Image.fromarray(img, "RGBA")

    # ---------- línea de tiempo ----------
    def _preparar_tiempos(self):
        t = 0.0
        prev_fin = None
        for i, e in enumerate(self.esc):
            e["inicio"] = t
            t += e["duracion"]
            e["cam_ini"] = Camara.desde_vista(e["vista"])
            e["cam_fin"] = (Camara.desde_vista(e["vista_final"]) if e.get("vista_final")
                            else e["cam_ini"].escalada(0.96))
            e["cam_prev"] = prev_fin or e["cam_ini"]
            e["año_prev"] = self.esc[i - 1]["año"] if i else e["año"]
            # "año_mapa": fronteras de otro año (si Cliopatria no tiene el estado justo ese año)
            e["mapa"] = e.get("año_mapa", e["año"])
            e["mapa_prev"] = self.esc[i - 1]["mapa"] if i else e["mapa"]
            mueve = prev_fin is not None and (abs(prev_fin.x - e["cam_ini"].x) + abs(prev_fin.y - e["cam_ini"].y)
                                              > 1e-6 or abs(prev_fin.ancho - e["cam_ini"].ancho) > 0.5)
            cambia_año = e["año_prev"] != e["año"] or e["mapa_prev"] != e["mapa"]
            e["T"] = min(2.6, 0.35 * e["duracion"]) if (mueve or cambia_año) else 0.0
            prev_fin = e["cam_fin"]
        self.total = t
        for e in self.esc:
            e["etiquetas_auto"] = self._etiquetas_auto(e)

    def escena_en(self, t):
        for e in self.esc:
            if t < e["inicio"] + e["duracion"]:
                return e
        return self.esc[-1]

    def camara(self, e, u):
        T = e["T"]
        if u < T:
            return interpolar_camara(e["cam_prev"], e["cam_ini"], u / T)
        resto = max(1e-6, e["duracion"] - T)
        f = (u - T) / resto
        if e.get("vista_final"):
            return interpolar_camara(e["cam_ini"], e["cam_fin"], f, vuelo=False)
        c = e["cam_ini"]
        return Camara(c.x, c.y, c.ancho * (1 - 0.04 * f))

    # ---------- proyección ----------
    def a_pantalla(self, cam, X, Y, ss=1):
        ww = cam.ancho / 360.0
        esc = self.W * ss / ww
        return (np.asarray(X) - cam.x) * esc + self.W * ss / 2, (np.asarray(Y) - cam.y) * esc + self.H * ss / 2

    def lonlat(self, cam, lon, lat, ss=1):
        return self.a_pantalla(cam, lon2x(lon), lat2y(lat), ss)

    def ventana_mundo(self, cam):
        ww = cam.ancho / 360.0
        hh = ww * self.H / self.W
        return cam.x - ww / 2, cam.y - hh / 2, cam.x + ww / 2, cam.y + hh / 2

    # ---------- capas ----------
    def _caja(self, cam):
        x0, y0, x1, y1 = self.ventana_mundo(cam)
        return (x0 * self.S - self.ox, y0 * self.S - self.oy, x1 * self.S - self.ox, y1 * self.S - self.oy)

    def fondo(self, cam):
        return self.base.transform((self.W, self.H), Image.Transform.EXTENT, self._caja(cam),
                                   Image.Resampling.BILINEAR, fillcolor=(30, 63, 102))

    def mascara_tierra(self, cam):
        return self.tierra.transform((self.W, self.H), Image.Transform.EXTENT, self._caja(cam),
                                     Image.Resampling.BILINEAR, fillcolor=0)

    def _estilo(self, nombre, resaltar):
        if not resaltar or nombre in resaltar:
            c = self.colores.get(nombre) or color_por_nombre(nombre)
            return c, 150, oscurecer(c), 235
        return (214, 204, 180), 70, (120, 110, 92), 150

    def dibujar_fronteras(self, capa, cam, año, resaltar, alfa=1.0):
        ss = self.ss
        d = ImageDraw.Draw(capa)
        wx0, wy0, wx1, wy1 = self.ventana_mundo(cam)
        grosor = max(1, int(round(2.2 * self.k * ss)))
        for pol in self.fr.get(año, []):
            bx0, by0, bx1, by1 = pol["bbox_xy"]
            if bx1 < wx0 or bx0 > wx1 or by1 < wy0 or by0 > wy1:
                continue
            relleno, a_rel, linea, a_lin = self._estilo(pol["nombre"], resaltar)
            a_rel, a_lin = int(a_rel * alfa), int(a_lin * alfa)
            for ext, huecos in pol["anillos"]:
                px, py = self.a_pantalla(cam, ext[:, 0], ext[:, 1], ss)
                pts = list(zip(px.tolist(), py.tolist()))
                if len(pts) < 3:
                    continue
                d.polygon(pts, fill=relleno + (a_rel,))
                for h in huecos:
                    hx, hy = self.a_pantalla(cam, h[:, 0], h[:, 1], ss)
                    if len(hx) >= 3:
                        d.polygon(list(zip(hx.tolist(), hy.tolist())), fill=(0, 0, 0, 0))
                d.line(pts + [pts[0]], fill=linea + (a_lin,), width=grosor, joint="curve")

    def _etiquetas_auto(self, e):
        """Nombre de cada estado resaltado, colocado dentro de su territorio visible en la cámara final."""
        from shapely.geometry import box
        from shapely.ops import polylabel

        res = e.get("resaltar") or []
        if not res:
            return []
        cam = e["cam_fin"]
        x0, y0, x1, y1 = self.ventana_mundo(cam)
        margen = (x1 - x0) * 0.06
        lon0, lon1 = x0 * 360 - 180 + margen * 360, x1 * 360 - 180 - margen * 360
        lat_n, lat_s = float(y2lat(y0 + margen)), float(y2lat(y1 - margen))
        vista = box(lon0, lat_s, lon1, lat_n)
        out = []
        for pol in self.fr.get(e["mapa"], []):
            if pol["nombre"] not in res:
                continue
            g = pol["geom"].intersection(vista)
            if g.is_empty:
                continue
            partes = [p for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon"]
            if not partes:
                continue
            mayor = max(partes, key=lambda p: p.area)
            try:
                pt = polylabel(mayor, tolerance=0.05)
            except Exception:
                pt = mayor.representative_point()
            # tamaño en pantalla de la parte visible
            bx0, by0, bx1, by1 = mayor.bounds
            px0, py0 = self.lonlat(cam, bx0, by1)
            px1, py1 = self.lonlat(cam, bx1, by0)
            ancho_px, alto_px = abs(px1 - px0), abs(py1 - py0)
            if ancho_px < 70 * self.k or alto_px < 28 * self.k:
                continue
            tam = float(np.clip(min(ancho_px * 0.075, alto_px * 0.22), 20 * self.k, 50 * self.k))
            out.append({"texto": self.nombres.get(pol["nombre"], pol["nombre"]).upper(), "lon": pt.x, "lat": pt.y,
                        "tam": tam, "max_ancho": ancho_px * 0.85})
        return out

    def dibujar_flechas(self, capa, cam, e, u):
        d = ImageDraw.Draw(capa)
        ss = self.ss
        for k, f in enumerate(e.get("flechas", [])):
            t0 = e["T"] + 0.6 + 1.3 * k
            p = ease((u - t0) / 1.8)
            if p <= 0:
                continue
            (lo0, la0), (lo1, la1) = f["de"], f["a"]
            ax, ay = self.lonlat(cam, lo0, la0, ss)
            bx, by = self.lonlat(cam, lo1, la1, ss)
            curva = f.get("curva", 0.18)
            mx, my = (ax + bx) / 2, (ay + by) / 2
            nx, ny = -(by - ay), (bx - ax)
            cx, cy = mx + nx * curva, my + ny * curva
            ts = np.linspace(0, p, max(8, int(60 * p)))
            xs = (1 - ts) ** 2 * ax + 2 * (1 - ts) * ts * cx + ts ** 2 * bx
            ys = (1 - ts) ** 2 * ay + 2 * (1 - ts) * ts * cy + ts ** 2 * by
            col = hex2rgb(f.get("color", "#b3262e"))
            g = 15 * self.k * ss
            largo = math.hypot(bx - ax, by - ay)
            if largo < 1:
                continue
            cabeza = min(44 * self.k * ss, largo * 0.4)
            # el cuerpo se acorta para dejar sitio a la punta
            dist = np.concatenate([[0], np.cumsum(np.hypot(np.diff(xs), np.diff(ys)))])
            corte = dist[-1] - cabeza * 0.8
            cuerpo = [(x, y) for x, y, dd in zip(xs, ys, dist) if dd <= corte] or [(xs[0], ys[0])]
            if len(cuerpo) > 1:
                d.line(cuerpo, fill=CREMA + (240,), width=int(g + 7 * self.k * ss), joint="curve")
                d.line(cuerpo, fill=col + (255,), width=int(g), joint="curve")
            dx, dy = xs[-1] - xs[-2], ys[-1] - ys[-2]
            n = math.hypot(dx, dy) or 1
            dx, dy = dx / n, dy / n
            tip = (xs[-1], ys[-1])
            base_x, base_y = tip[0] - dx * cabeza, tip[1] - dy * cabeza
            izq = (base_x - dy * cabeza * 0.62, base_y + dx * cabeza * 0.62)
            der = (base_x + dy * cabeza * 0.62, base_y - dx * cabeza * 0.62)
            d.polygon([tip, izq, der], fill=col + (255,), outline=CREMA + (255,), width=int(4 * self.k * ss))

    def dibujar_iconos(self, capa, cam, e, u):
        d = ImageDraw.Draw(capa)
        ss = self.ss
        for k, p in enumerate(e.get("puntos", [])):
            esc = ease((u - (e["T"] + 0.4 + 0.5 * k)) / 0.45)
            if esc <= 0:
                continue
            x, y = self.lonlat(cam, p["lon"], p["lat"], ss)
            r = 13 * self.k * ss * esc
            tipo = p.get("icono", "ciudad")
            if tipo == "batalla":
                d.ellipse((x - r, y - r, x + r, y + r), fill=(170, 28, 28, 245), outline=(255, 240, 220, 255),
                          width=int(3 * self.k * ss))
                q = r * 0.55
                w = max(1, int(3.2 * self.k * ss))
                d.line([(x - q, y - q), (x + q, y + q)], fill=(255, 245, 230, 255), width=w)
                d.line([(x - q, y + q), (x + q, y - q)], fill=(255, 245, 230, 255), width=w)
            elif tipo == "capital":
                d.ellipse((x - r, y - r, x + r, y + r), fill=TINTA + (235,), outline=DORADO + (255,),
                          width=int(3.5 * self.k * ss))
                q = r * 0.45
                d.ellipse((x - q, y - q, x + q, y + q), fill=DORADO + (255,))
            elif tipo == "fortaleza":
                q = r * 0.9
                d.rectangle((x - q, y - q, x + q, y + q), fill=(70, 62, 52, 245), outline=CREMA + (255,),
                            width=int(3 * self.k * ss))
                m = q * 0.5
                for dx in (-m, m):
                    d.rectangle((x + dx - m * 0.45, y - q - m * 0.7, x + dx + m * 0.45, y - q), fill=CREMA + (255,))
            else:
                q = r * 0.7
                d.ellipse((x - q, y - q, x + q, y + q), fill=CREMA + (255,), outline=TINTA + (255,),
                          width=int(3 * self.k * ss))

    # ---------- textos ----------
    def _texto(self, d, xy, txt, f, relleno, alfa, contorno=TINTA, borde=None, anchor="mm"):
        borde = borde if borde is not None else max(2, int(f.size * 0.11))
        d.text(xy, txt, font=f, fill=relleno + (int(255 * alfa),), anchor=anchor, stroke_width=borde,
               stroke_fill=contorno + (int(220 * alfa),))

    def _dentro(self, x, y, ancho, alto):
        m = 36 * self.k
        x = min(max(x, ancho / 2 + m), self.W - ancho / 2 - m)
        y = min(max(y, alto / 2 + m + 120 * self.k if x < 520 * self.k else alto / 2 + m), self.H - alto / 2 - m)
        return x, y

    def _ajustar(self, txt, nombre, tam, max_ancho, peso=700):
        f = self.fuente(nombre, tam, peso)
        while f.getlength(txt) > max_ancho and tam > 12:
            tam *= 0.92
            f = self.fuente(nombre, tam, peso)
        return f

    def dibujar_textos(self, img, cam, e, u):
        d = ImageDraw.Draw(img)
        a_aut = clamp01((u - e["T"] - 0.1) / 0.7)
        if a_aut > 0:
            for et in e["etiquetas_auto"]:
                x, y = self.lonlat(cam, et["lon"], et["lat"])
                f = self._ajustar(et["texto"], "Cinzel.ttf", et["tam"], min(et["max_ancho"], self.W * 0.6))
                x, y = self._dentro(float(x), float(y), f.getlength(et["texto"]), f.size)
                self._texto(d, (x, y), et["texto"], f, CREMA, a_aut)
        for k, et in enumerate(e.get("etiquetas", [])):
            a = clamp01((u - (e["T"] + 0.8 + 0.35 * k)) / 0.6)
            if a <= 0:
                continue
            x, y = self.lonlat(cam, et["lon"], et["lat"])
            f = self.fuente("Cinzel.ttf", 26 * self.k, 600)
            self._texto(d, (float(x), float(y)), et["texto"], f, (255, 250, 236), a)
        for k, p in enumerate(e.get("puntos", [])):
            a = clamp01((u - (e["T"] + 0.6 + 0.5 * k)) / 0.5)
            if a <= 0:
                continue
            x, y = self.lonlat(cam, p["lon"], p["lat"])
            f = self.fuente("Oswald.ttf", 27 * self.k, 600)
            self._texto(d, (float(x) + 20 * self.k, float(y)), p["texto"], f, (255, 255, 255), a, anchor="lm")

    def dibujar_contador(self, img, e, u):
        if e["T"] > 0 and u < e["T"]:
            año = e["año_prev"] + (e["año"] - e["año_prev"]) * ease(u / e["T"])
        else:
            año = e["año"]
        txt = año_texto(año)
        d = ImageDraw.Draw(img)
        f = self.fuente("Cinzel.ttf", 58 * self.k, 800)
        x, y = 70 * self.k, 58 * self.k
        ancho = f.getlength("0000 d. C.") + 56 * self.k
        d.rounded_rectangle((x - 26 * self.k, y - 14 * self.k, x + ancho - 26 * self.k, y + 82 * self.k),
                            radius=int(10 * self.k), fill=(16, 13, 10, 165), outline=DORADO + (200,),
                            width=max(1, int(2 * self.k)))
        d.text((x, y + 34 * self.k), txt, font=f, fill=DORADO + (255,), anchor="lm")

    def dibujar_rotulo(self, img, e, u):
        txt = e.get("rotulo")
        if not txt:
            return
        a = min(clamp01((u - 0.3) / 0.5), clamp01((4.2 - u) / 0.6))
        if a <= 0:
            return
        capa = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(capa)
        cy = self.H * 0.5
        alto = 150 * self.k
        grad = np.zeros((int(alto), self.W, 4), np.uint8)
        perfil = np.sin(np.linspace(0, math.pi, int(alto))) ** 0.7
        grad[..., 3] = (perfil[:, None] * 175 * a).astype(np.uint8)
        capa.paste(Image.fromarray(grad, "RGBA"), (0, int(cy - alto / 2)))
        f = self._ajustar(txt.upper(), "Cinzel.ttf", 70 * self.k, self.W * 0.82, 800)
        self._texto(d, (self.W / 2, cy), txt.upper(), f, DORADO, a, borde=max(2, int(3 * self.k)))
        img.alpha_composite(capa)

    def _enmarcar(self, im):
        alto = int(self.H * 0.58)
        im = im.convert("RGBA")
        if im.height != alto:
            im = im.resize((int(im.width * alto / im.height), alto), Image.Resampling.LANCZOS)
        b = max(3, int(6 * self.k))
        marco = Image.new("RGBA", (im.width + 2 * b, im.height + 2 * b), DORADO + (255,))
        marco.paste(im, (b, b))
        pad = int(30 * self.k)
        clave = marco.size
        if clave not in self._retratos:  # la sombra solo depende del tamaño
            s = Image.new("RGBA", (marco.width + 2 * pad, marco.height + 2 * pad), (0, 0, 0, 0))
            s.paste(Image.new("RGBA", marco.size, (0, 0, 0, 170)), (pad + int(8 * self.k), pad + int(10 * self.k)))
            self._retratos[clave] = s.filter(ImageFilter.GaussianBlur(12 * self.k))
        r = self._retratos[clave].copy()
        r.alpha_composite(marco, (pad, pad))
        return r

    def _retrato(self, archivo, segundos):
        """Imagen fija enmarcada, o el fotograma que toca si el archivo es un clip de vídeo."""
        ruta = self.assets / archivo if self.assets else None
        if not ruta or not ruta.exists():
            return None
        if ruta.suffix.lower() in (".mp4", ".mov", ".webm", ".mkv"):
            fotos = self._fotogramas_clip(ruta)
            if not fotos:
                return None
            i = min(len(fotos) - 1, int(segundos * 30))  # al acabar el clip se queda en el último fotograma
            return self._enmarcar(Image.open(fotos[i]))
        clave = ("img", archivo)
        if clave not in self._retratos:
            self._retratos[clave] = self._enmarcar(Image.open(ruta))
        return self._retratos[clave]

    def _fotogramas_clip(self, ruta):
        import subprocess
        clave = ("clip", str(ruta))
        if clave not in self._retratos:
            alto = int(self.H * 0.58)
            dest = Path(self.cache) / "clips" / f"{ruta.stem}_{alto}"
            if not any(dest.glob("*.png")):
                dest.mkdir(parents=True, exist_ok=True)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(ruta), "-vf",
                                f"fps=30,scale=-2:{alto}", str(dest / "%05d.png")], check=True)
            self._retratos[clave] = sorted(dest.glob("*.png"))
        return self._retratos[clave]

    def dibujar_retrato(self, img, e, u):
        info = e.get("imagen")
        if not info:
            return
        r = self._retrato(info["archivo"], max(0.0, u - e["T"] - 0.3))
        if r is None:
            return
        a = min(clamp01((u - e["T"] - 0.3) / 0.6), clamp01((e["duracion"] - u) / 0.5))
        if a <= 0:
            return
        desliz = (1 - ease(clamp01((u - e["T"] - 0.3) / 0.7))) * 60 * self.k
        y = int(self.H * 0.2)
        if info.get("lado", "derecha") == "derecha":
            x = int(self.W - r.width - 40 * self.k + desliz)
        else:
            x = int(40 * self.k - desliz)
        capa = r.copy()
        capa.putalpha(capa.getchannel("A").point(lambda v: int(v * a)))
        img.alpha_composite(capa, (x, y))

    # ---------- fotograma ----------
    def fotograma(self, t):
        e = self.escena_en(t)
        u = t - e["inicio"]
        cam = self.camara(e, u)
        img = self.fondo(cam).convert("RGBA")
        res = e.get("resaltar") or []

        tam = (self.W * self.ss, self.H * self.ss)
        estados = Image.new("RGBA", tam, (0, 0, 0, 0))
        idx = self.esc.index(e)
        res_prev = (self.esc[idx - 1].get("resaltar") or []) if idx else res
        if e["T"] > 0 and u < e["T"] and (e["mapa_prev"] != e["mapa"] or res_prev != res):
            m = ease(u / e["T"])
            vieja = Image.new("RGBA", tam, (0, 0, 0, 0))
            self.dibujar_fronteras(vieja, cam, e["mapa_prev"], res_prev)
            self.dibujar_fronteras(estados, cam, e["mapa"], res)
            estados = Image.blend(vieja, estados, m)
        else:
            self.dibujar_fronteras(estados, cam, e["mapa"], res)
        if self.ss > 1:
            estados = estados.resize((self.W, self.H), Image.Resampling.BOX)
        # los territorios solo se pintan sobre tierra: la costa real hace de borde
        a = ImageChops.multiply(estados.getchannel("A"), self.mascara_tierra(cam))
        estados.putalpha(a)
        img.alpha_composite(estados)

        capa = Image.new("RGBA", tam, (0, 0, 0, 0))
        self.dibujar_flechas(capa, cam, e, u)
        self.dibujar_iconos(capa, cam, e, u)
        if self.ss > 1:
            capa = capa.resize((self.W, self.H), Image.Resampling.BOX)
        img.alpha_composite(capa)

        self.dibujar_textos(img, cam, e, u)
        img.alpha_composite(self.viñeta)
        self.dibujar_retrato(img, e, u)
        self.dibujar_rotulo(img, e, u)
        self.dibujar_contador(img, e, u)
        return img.convert("RGB")
