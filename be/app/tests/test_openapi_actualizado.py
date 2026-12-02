"""
Módulo: tests/test_openapi_actualizado.py
Descripción: Comprueba que be/openapi.json (el archivo del repositorio) coincide con la API de hoy.
¿Para qué? Issue #748: los tipos de TypeScript de la web y de la app móvil se generan de ese archivo.
          Si alguien cambia un endpoint o un esquema y no lo regenera, los tipos quedarían describiendo
          una API que ya no existe y nadie se enteraría.
¿Impacto? Si falla: corre `uv run python -m app.generar_openapi` desde be/, y en fe/ y mobile/
          `pnpm generate:api`, y sube los archivos que cambien en el mismo commit.
"""

import json

from app.generar_openapi import RUTA_OPENAPI, construir_openapi


def test_el_archivo_openapi_coincide_con_la_api_actual() -> None:
    assert RUTA_OPENAPI.exists(), "Falta be/openapi.json: corre `uv run python -m app.generar_openapi` desde be/."

    # ¿Qué? Se comparan los datos, no el texto: así no importa si el archivo tiene saltos de línea de
    #       Windows (CRLF) o de Linux (LF).
    del_archivo = json.loads(RUTA_OPENAPI.read_text(encoding="utf-8"))
    actual = json.loads(json.dumps(construir_openapi()))

    assert del_archivo == actual, (
        "be/openapi.json quedó desactualizado: corre `uv run python -m app.generar_openapi` desde be/ "
        "y sube el archivo."
    )
