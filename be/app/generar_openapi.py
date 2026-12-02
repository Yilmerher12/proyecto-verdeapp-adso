"""
Módulo: generar_openapi.py
Descripción: Escribe en be/openapi.json la descripción completa de la API (cada endpoint, lo que
             recibe y la forma exacta de lo que responde), sin levantar el servidor.
¿Para qué? Issue #748: los tipos de TypeScript de la web (fe/) y de la app móvil (mobile/) se generan
          de ese archivo con openapi-typescript. Así un campo que cambia en el backend hace fallar el
          chequeo de tipos del frontend, en vez de romper una pantalla en silencio.
¿Impacto? El archivo va en el repositorio. Si cambias un endpoint o un esquema y no lo regeneras,
          test_openapi_actualizado.py falla y te dice qué comando correr. No toca la base de datos ni
          levanta el servidor: FastAPI arma la descripción leyendo el código.

Uso, desde be/:
    uv run python -m app.generar_openapi
"""

import json
from pathlib import Path

from app.main import app

# ¿Qué? be/openapi.json, al lado de pyproject.toml (este archivo está en be/app/).
RUTA_OPENAPI = Path(__file__).resolve().parent.parent / "openapi.json"


def construir_openapi() -> dict:
    """¿Qué? La descripción de la API tal como FastAPI la arma hoy.
    ¿Para qué? Se usa app.openapi() y no pedir /openapi.json por HTTP: con ENVIRONMENT=production esa
              dirección está apagada (main.py), pero el método sigue funcionando igual."""
    return app.openapi()


def escribir_openapi(ruta: Path = RUTA_OPENAPI) -> None:
    # ¿Qué? Sangría de 2 espacios y un salto de línea final, con "\n" fijo (newline="\n").
    # ¿Para qué? Un archivo legible y con diferencias cortas en cada PR, igual en Windows y en Linux.
    # ¿Impacto? ensure_ascii=False deja las tildes como son ("Teléfono") en vez de "Teléfono".
    texto = json.dumps(construir_openapi(), indent=2, ensure_ascii=False) + "\n"
    with open(ruta, "w", encoding="utf-8", newline="\n") as archivo:
        archivo.write(texto)


if __name__ == "__main__":
    escribir_openapi()
    print(f"Escrito {RUTA_OPENAPI}")
