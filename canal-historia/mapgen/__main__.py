"""Generador de vídeos de historia en el mapa.

Ejemplos (desde la carpeta canal-historia):
    python -m mapgen guiones/roma.md --fotos                 # una imagen por escena, para revisar
    python -m mapgen guiones/roma.md --preview               # vídeo rápido a 960x540
    python -m mapgen guiones/roma.md                         # vídeo final 1920x1080
    python -m mapgen guiones/roma.md --escenas 1-5 --preview
    python -m mapgen guiones/roma.md --idioma en             # usa audio/roma/en/ y el bloque nombres_en
    python -m mapgen revisar-clip guiones/assets/atila.mp4   # hoja de fotogramas para revisar un clip
"""
import argparse
import json
import multiprocessing as mp
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

from . import geo
from .guion import duracion_estimada, escribir_srt, leer_guion
from .render import Render

RAIZ = Path(__file__).resolve().parent.parent
_R = None  # renderizador compartido con los procesos hijos (fork)


def _duracion_audio(ruta):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ruta)],
                         capture_output=True, text=True, check=True)
    return float(out.stdout.strip())


def _audio_escena(carpeta, num):
    if not carpeta:
        return None
    for ext in ("wav", "mp3", "m4a", "flac", "ogg"):
        p = Path(carpeta) / f"escena_{num:02d}.{ext}"
        if p.exists():
            return p
    return None


def _rango(texto, n):
    if not texto:
        return set(range(1, n + 1))
    sel = set()
    for parte in texto.split(","):
        if "-" in parte:
            a, b = parte.split("-")
            sel.update(range(int(a), int(b) + 1))
        else:
            sel.add(int(parte))
    return sel


def _trozo(args):
    i, f0, f1, fps, salida, crf, preset = args
    R = _R
    cmd = ["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{R.W}x{R.H}",
           "-r", str(fps), "-i", "-", "-c:v", "libx264", "-preset", preset, "-crf", str(crf), "-pix_fmt",
           "yuv420p", str(salida)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(f0, f1):
        p.stdin.write(R.fotograma(f / fps).tobytes())
    p.stdin.close()
    if p.wait() != 0:
        raise RuntimeError(f"ffmpeg falló en el trozo {i}")
    return i


def _mezclar_audio(escenas, carpeta_tmp):
    """Un archivo de audio continuo: cada escena dura exactamente lo que dura en el vídeo."""
    partes = []
    for e in escenas:
        dest = carpeta_tmp / f"a_{e['num']:02d}.wav"
        if e.get("audio"):
            cmd = ["ffmpeg", "-loglevel", "error", "-y", "-i", str(e["audio"]), "-af",
                   f"adelay=250:all=1,apad=whole_dur={e['duracion']:.3f}", "-t", f"{e['duracion']:.3f}",
                   "-ar", "48000", "-ac", "2", str(dest)]
        else:
            cmd = ["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
                   "-t", f"{e['duracion']:.3f}", str(dest)]
        subprocess.run(cmd, check=True)
        partes.append(dest)
    lista = carpeta_tmp / "audio.txt"
    lista.write_text("".join(f"file '{p.name}'\n" for p in partes))
    total = carpeta_tmp / "audio.wav"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lista), "-c",
                    "copy", str(total)], check=True)
    return total


def revisar_clip(ruta, salida=None, cada=0.5, columnas=6):
    """Hoja de fotogramas de un clip (uno cada `cada` segundos) para revisar la calidad antes de usarlo."""
    from PIL import Image, ImageDraw
    ruta = Path(ruta)
    dur = _duracion_audio(ruta)
    tmp = Path(RAIZ / "cache" / "revisar" / ruta.stem)
    shutil.rmtree(tmp, ignore_errors=True)
    tmp.mkdir(parents=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(ruta), "-vf", f"fps=1/{cada},scale=480:-2",
                    str(tmp / "%04d.png")], check=True)
    fotos = sorted(tmp.glob("*.png"))
    if not fotos:
        raise SystemExit("No se pudo leer ningún fotograma del clip")
    w, h = Image.open(fotos[0]).size
    filas = (len(fotos) + columnas - 1) // columnas
    hoja = Image.new("RGB", (columnas * w, filas * (h + 24)), (20, 20, 20))
    d = ImageDraw.Draw(hoja)
    for k, f in enumerate(fotos):
        x, y = (k % columnas) * w, (k // columnas) * (h + 24)
        hoja.paste(Image.open(f), (x, y + 24))
        d.text((x + 6, y + 5), f"{k * cada:.1f}s", fill=(255, 220, 120))
    salida = Path(salida or ruta.with_name(ruta.stem + "_revision.jpg"))
    hoja.save(salida, quality=88)
    print(f"{len(fotos)} fotogramas de {dur:.1f}s -> {salida}")
    return salida


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    if argv and argv[0] == "revisar-clip":
        ap = argparse.ArgumentParser(prog="mapgen revisar-clip")
        ap.add_argument("clip")
        ap.add_argument("--cada", type=float, default=0.5, help="segundos entre fotogramas")
        a = ap.parse_args(argv[1:])
        revisar_clip(a.clip, cada=a.cada)
        return

    ap = argparse.ArgumentParser(prog="mapgen", description="Vídeos de historia en el mapa a partir de un guion.")
    ap.add_argument("guion")
    ap.add_argument("--salida", help="archivo .mp4 (por defecto salida/<guion>[_<idioma>].mp4)")
    ap.add_argument("--preview", action="store_true", help="960x540, 15 fps, sin suavizado: para revisar rápido")
    ap.add_argument("--fotos", action="store_true", help="solo una imagen PNG por escena, sin vídeo")
    ap.add_argument("--escenas", help="por ejemplo 1-5 o 3,7,9")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--idioma", default="es", help="carpeta de audio y nombres del mapa (es, en, pt...)")
    ap.add_argument("--audio", help="carpeta con escena_01.mp3... (por defecto guiones/audio/<guion>/<idioma>)")
    ap.add_argument("--assets", help="carpeta de retratos y clips (por defecto guiones/assets)")
    ap.add_argument("--zoom-relieve", type=int, default=7, help="detalle del relieve: 6 rápido, 7 normal, 8 fino")
    ap.add_argument("--procesos", type=int, default=max(1, (os.cpu_count() or 2)))
    ap.add_argument("--cache", default=str(RAIZ / "cache"))
    ap.add_argument("--cliopatria", help="ruta a cliopatria.geojson(.zip); si no, se descarga")
    a = ap.parse_args(argv)

    t0 = time.time()
    guion = Path(a.guion)
    proyecto, escenas = leer_guion(guion)
    if a.idioma != "es":
        nombres_idioma = proyecto.get(f"nombres_{a.idioma}")
        if nombres_idioma:
            proyecto["nombres"] = {**proyecto["nombres"], **nombres_idioma}
    carpeta_audio = Path(a.audio) if a.audio else guion.parent / "audio" / guion.stem / a.idioma
    if not carpeta_audio.exists():
        carpeta_audio = None
    sel = _rango(a.escenas, len(escenas))
    escenas = [e for e in escenas if e["num"] in sel]
    con_audio = 0
    for e in escenas:
        e["audio"] = _audio_escena(carpeta_audio, e["num"])
        if e["audio"]:
            e["duracion"] = _duracion_audio(e["audio"]) + 0.8
            con_audio += 1
        else:
            e["duracion"] = duracion_estimada(e, proyecto["palabras_por_segundo"])

    W, H, ss, fps = (960, 540, 1, 15) if a.preview else (1920, 1080, 2, a.fps)
    z = min(a.zoom_relieve, 6) if a.preview else a.zoom_relieve
    print(f"Guion: {proyecto['titulo']} · {len(escenas)} escenas · audio en {con_audio}", flush=True)
    base, tierra, ox, oy, z = geo.relieve(proyecto["region"], z, a.cache)
    fronteras = geo.fronteras([e.get("año_mapa", e["año"]) for e in escenas], proyecto["region"], a.cache, a.cliopatria)
    fuentes = geo.fuentes(a.cache)
    assets = Path(a.assets) if a.assets else guion.parent / "assets"

    global _R
    _R = Render(proyecto, escenas, base, tierra, ox, oy, z, fronteras, fuentes, assets, a.cache, W, H, ss)
    total = _R.total
    sufijo = "" if a.idioma == "es" else f"_{a.idioma}"
    salida_dir = RAIZ / "salida"
    salida_dir.mkdir(exist_ok=True)

    if a.fotos:
        carpeta = salida_dir / f"{guion.stem}{sufijo}_fotos"
        carpeta.mkdir(exist_ok=True)
        for e in escenas:
            t = e["inicio"] + min(e["duracion"] - 0.1, max(e["T"] + 4.2, e["duracion"] * 0.6))
            _R.fotograma(t).save(carpeta / f"escena_{e['num']:02d}.png")
        print(f"{len(escenas)} imágenes en {carpeta} ({time.time() - t0:.0f}s)")
        return

    salida = Path(a.salida) if a.salida else salida_dir / f"{guion.stem}{sufijo}{'_preview' if a.preview else ''}.mp4"
    escribir_srt(escenas, salida.with_suffix(".srt"))
    n = int(round(total * fps))
    print(f"Duración {total / 60:.1f} min · {n} fotogramas · {a.procesos} procesos", flush=True)
    tmp = salida_dir / f".tmp_{salida.stem}"
    shutil.rmtree(tmp, ignore_errors=True)
    tmp.mkdir()
    trozos = max(a.procesos * 3, 1)
    paso = (n + trozos - 1) // trozos
    tareas = [(i, i * paso, min(n, (i + 1) * paso), fps, tmp / f"t{i:03d}.mp4", 22 if a.preview else 18,
               "veryfast" if a.preview else "medium") for i in range(trozos) if i * paso < n]
    ctx = mp.get_context("fork")
    hechos = 0
    with ctx.Pool(a.procesos) as pool:
        for _ in pool.imap_unordered(_trozo, tareas):
            hechos += 1
            print(f"  {hechos}/{len(tareas)} trozos ({time.time() - t0:.0f}s)", flush=True)
    lista = tmp / "lista.txt"
    lista.write_text("".join(f"file '{t[4].name}'\n" for t in tareas))
    video = tmp / "video.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lista), "-c",
                    "copy", str(video)], check=True)
    if con_audio:
        audio = _mezclar_audio(escenas, tmp)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(video), "-i", str(audio), "-c:v", "copy",
                        "-c:a", "aac", "-b:a", "192k", "-shortest", str(salida)], check=True)
    else:
        shutil.move(str(video), salida)
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"Listo: {salida} ({total / 60:.1f} min) en {(time.time() - t0) / 60:.1f} min")
    print(f"Subtítulos: {salida.with_suffix('.srt')}")


if __name__ == "__main__":
    main()
