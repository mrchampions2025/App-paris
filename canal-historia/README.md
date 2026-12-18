# Canal de historia en el mapa

- `guiones/roma.md`: guion de "¿Cómo cayó Roma?" (36 escenas). Cada escena lleva la narración y un bloque `mapa` que lee el generador.
- `guiones/roma_publicacion.md`: títulos (también traducidos), miniatura, descripción con fuentes y la lista de imágenes que hay que generar.
- `mapgen/`: generador de vídeo. Relieve (AWS Terrain Tiles), costas y ríos (Natural Earth), fronteras históricas (Cliopatria, CC BY 4.0).

## Uso
```
pip install -r requirements.txt
python -m mapgen guiones/roma.md --fotos      # una imagen por escena para revisar
python -m mapgen guiones/roma.md --preview    # vídeo rápido a 960x540
python -m mapgen guiones/roma.md              # vídeo final 1080p + subtítulos .srt
python -m mapgen revisar-clip guiones/assets/clip.mp4   # hoja de fotogramas para aprobar o descartar un clip
```
- Audio: `guiones/audio/roma/<idioma>/escena_01.mp3`... Cada escena dura lo que dure su audio (+0,8 s).
- Retratos y clips: `guiones/assets/` con los nombres de `roma_publicacion.md`. Si falta uno, la escena va sin retrato.
- `"año_mapa"` en una escena: dibuja las fronteras de otro año sin cambiar el año que se muestra (Cliopatria no tiene la Italia de Odoacro en 476).
- `--idioma en` usa el audio de `audio/roma/en/` y los nombres del bloque `nombres_en` del guion, si existe.
