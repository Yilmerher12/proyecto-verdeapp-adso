"""¿Qué? Arma la pista de audio: voz de cada escena + sonidos de animación generados por código.
¿Para qué? Los sonidos no traen derechos de autor (los crea este script) y caen en el instante de cada animación.
¿Impacto? Lee trabajo/timeline.json y trabajo/sonidos.json; escribe trabajo/mezcla.wav."""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np

AQUI = Path(__file__).parent
TRAB = AQUI / "trabajo"
SR = 44100
tl = json.loads((TRAB / "timeline.json").read_text())
sonidos = json.loads((TRAB / "sonidos.json").read_text())
n = int((tl["total"] + 1) * SR)

def decodificar(ruta):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ruta), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def poner(pista, x, t):
    i = int(t * SR); x = x[: max(0, n - i)]
    pista[i:i + len(x)] += x

voz = np.zeros(n, dtype=np.float32)
for k, ini in enumerate(tl["inicios"]):
    poner(voz, decodificar(TRAB / "audio" / f"escena_{k + 1}.mp3"), ini + tl["antes"])

def tono(f0, f1, dur, caida, amp=1.0):
    t = np.arange(int(dur * SR)) / SR
    f = f0 * (f1 / f0) ** (t / dur)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * caida) * amp).astype(np.float32)

rng = np.random.default_rng(1)
def whoosh():
    dur = 0.42; m = int(dur * SR); t = np.arange(m) / SR
    ruido = rng.standard_normal(m); y = np.zeros(m); a = 0.0
    for i in range(m):
        k = 0.02 + 0.45 * (i / m)                    # filtro que se abre: el sonido "barre" de grave a agudo
        a += k * (ruido[i] - a); y[i] = a
    return (y * np.sin(np.pi * t / dur) ** 2 * 2.2).astype(np.float32)

def error():
    # "bu-bup" de error: dos zumbidos graves cuadrados y bajando, con un golpe grave debajo
    def zumbido(f, dur):
        t = np.arange(int(dur * SR)) / SR
        return (np.sign(np.sin(2 * np.pi * f * t)) * np.exp(-t * 10) * 0.45).astype(np.float32)
    out = np.zeros(int(0.45 * SR), dtype=np.float32)
    a, b = zumbido(190, 0.16), zumbido(140, 0.25)
    out[: len(a)] += a; i = int(0.14 * SR); out[i:i + len(b)] += b
    g = tono(170, 55, 0.25, 14, 0.7); out[: len(g)] += g
    return out

SON = {
    "pop": lambda: tono(950, 320, 0.14, 30, 0.9),
    "ding": lambda: tono(1320, 1320, 0.4, 9, 0.5) + tono(1980, 1980, 0.4, 12, 0.25),
    "error": lambda: error(),
}
def chime():
    out = np.zeros(int(1.6 * SR), dtype=np.float32)
    for k, f in enumerate([523, 659, 784, 1047]):
        x = tono(f, f, 0.9, 5, 0.45); i = int(k * 0.11 * SR); out[i:i + len(x)] += x
    return out
SON["chime"] = chime
SON["whoosh"] = whoosh
cache = {k: v() for k, v in SON.items()}

sfx = np.zeros(n, dtype=np.float32)
for s in sonidos:
    poner(sfx, cache[s["tipo"]], max(0, s["t"]))

# volumen: los efectos quedan a la mitad del pico de la voz; después todo se normaliza
sfx *= 0.5 * np.abs(voz).max() / max(1e-6, np.abs(sfx).max())
mezcla = voz + sfx
mezcla *= 0.89 / np.abs(mezcla).max()
with wave.open(str(TRAB / "mezcla.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
    f.writeframes((mezcla * 32767).astype(np.int16).tobytes())
print("mezcla.wav", round(len(mezcla) / SR, 1), "s; sonidos:", len(sonidos))
