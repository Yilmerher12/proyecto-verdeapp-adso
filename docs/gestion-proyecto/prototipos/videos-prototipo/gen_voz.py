"""¿Qué? Genera la voz de Microsoft (es-CO) un 20 % más rápida y guarda el instante de cada palabra.
¿Para qué? La animación hace aparecer cada objeto justo cuando la voz lo nombra.
¿Impacto? Escribe trabajo/audio/escena_N.mp3, trabajo/tiempos.json y trabajo/palabras.json."""
import asyncio, json, subprocess
from pathlib import Path
import edge_tts

AQUI = Path(__file__).parent
TRAB = AQUI / "trabajo"  # carpeta de salida: no se sube al repositorio (.gitignore)
GUION = json.loads((AQUI / "guion.json").read_text(encoding="utf-8"))

def duracion(r):
    return float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(r)],capture_output=True,text=True,check=True).stdout.strip())

async def main():
    carpeta = TRAB / "audio"; carpeta.mkdir(parents=True, exist_ok=True)
    tiempos, palabras = [], []
    for i, texto in enumerate(GUION, 1):
        ruta = carpeta / f"escena_{i}.mp3"; ps = []
        com = edge_tts.Communicate(texto, "es-CO-SalomeNeural", rate="+20%", boundary="WordBoundary")
        with open(ruta, "wb") as f:
            async for ch in com.stream():
                if ch["type"] == "audio": f.write(ch["data"])
                elif ch["type"] == "WordBoundary": ps.append({"s": ch["offset"] / 1e7, "w": ch["text"]})
        tiempos.append(duracion(ruta)); palabras.append(ps)
    (TRAB / "tiempos.json").write_text(json.dumps(tiempos), encoding="utf-8")
    (TRAB / "palabras.json").write_text(json.dumps(palabras, ensure_ascii=False), encoding="utf-8")
    print([round(t, 1) for t in tiempos], sum(tiempos), [len(p) for p in palabras])

asyncio.run(main())
