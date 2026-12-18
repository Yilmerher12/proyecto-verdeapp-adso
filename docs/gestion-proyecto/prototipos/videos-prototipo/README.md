# Prototipo de video educativo (módulo «Bolsa blanca»)

Código del prototipo descrito en [`investigacion-videos-educativos.md`](../../investigaciones/investigacion-videos-educativos.md). Es una **referencia para no empezar de cero**, no una parte de la aplicación: nada de `be/`, `fe/` ni `mobile/` lo usa.

## Qué hay aquí

| Archivo | Para qué sirve |
| --- | --- |
| `guion.json` | El texto que se dice en cada escena (9 líneas). Es el guion del prototipo, que el equipo consideró **flojo**: sirve para probar el proceso, no para publicar. |
| `gen_voz.py` | Genera la voz de cada escena con `edge-tts` (voz `es-CO-SalomeNeural`, un 20 % más rápida) y guarda el instante en que se dice cada palabra. |
| `video.html` | La animación escrita como código. Recibe un instante `t` y dibuja exactamente ese cuadro; los objetos aparecen cuando la voz los nombra. |
| `audio_mix.py` | Crea los sonidos (no hay archivos de terceros) y los junta con la voz en una sola pista. |
| `render.cjs` | Saca un cuadro por cada 1/30 de segundo con Playwright y une cuadros y audio con ffmpeg. |
| `requirements.txt` | Versiones exactas de las dos librerías de Python. |

Todo lo que se genera va a `trabajo/`, que no se sube al repositorio (`.gitignore`).

## Qué necesitas

- `uv` (el mismo gestor de paquetes que usa `be/`) y `ffmpeg` instalados.
- Las dependencias de `e2e/` instaladas (`pnpm install` dentro de `e2e/`), porque `render.cjs` usa su Playwright y su Chromium.

## Cómo generar el video

Desde esta carpeta, un comando por vez:

```powershell
uv venv trabajo\.venv
```

```powershell
uv pip install --python trabajo\.venv\Scripts\python.exe -r requirements.txt
```

```powershell
trabajo\.venv\Scripts\python.exe gen_voz.py
```

```powershell
$env:PYTHON = "trabajo\.venv\Scripts\python.exe"
```

```powershell
node render.cjs
```

El resultado queda en `trabajo/video.mp4` (unos 8 minutos de render para 1:17 de video).

Para probar cómo se ve un instante sin renderizar todo: `node render.cjs 12 40` guarda `trabajo/prueba_12.png` y `trabajo/prueba_40.png`. Para ajustar solo los sonidos: `node render.cjs --solo-audio` arma `trabajo/mezcla.wav` sin generar el video.

## Para hacer otro módulo

1. Cambia `guion.json` (una línea por escena).
2. En `video.html`, ajusta las escenas y la tabla `CUE`, que dice en qué palabra aparece cada objeto. Hoy está hecha a mano para este guion.
3. Corre los pasos de arriba.

La voz de `edge-tts` usa un servicio de Microsoft que **no es oficial**: puede dejar de funcionar sin aviso (ver la sección de riesgos de la investigación).
