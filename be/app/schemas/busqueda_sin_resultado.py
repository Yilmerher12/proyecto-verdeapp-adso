"""
Módulo: schemas/busqueda_sin_resultado.py
Descripción: Entrada y salida de las búsquedas sin resultado (issue #961).
"""

import unicodedata
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, field_validator

PALABRA_MIN = 3
PALABRA_MAX = 60


def normalizar_palabra(v: str) -> str:
    """Minúsculas, sin tildes ni espacios de más. «Icopor», «icopor » e «ícopor» son la misma palabra."""
    sin_tildes = "".join(c for c in unicodedata.normalize("NFD", v) if not unicodedata.combining(c))
    v = " ".join(sin_tildes.lower().split())
    if not PALABRA_MIN <= len(v) <= PALABRA_MAX:
        raise ValueError(f"La búsqueda debe tener entre {PALABRA_MIN} y {PALABRA_MAX} caracteres.")
    return v


class BusquedaEntrada(BaseModel):
    palabra: str

    @field_validator("palabra")
    @classmethod
    def normalizar(cls, v: str) -> str:
        return normalizar_palabra(v)


class AsignarBusquedaEntrada(BaseModel):
    id_contenido: UUID


class BusquedaResponse(BaseModel):
    id_busqueda: UUID
    palabra: str
    veces: int
    ultima_vez: datetime

    model_config = {"from_attributes": True}


class BusquedasResponse(BaseModel):
    items: list[BusquedaResponse]
    total: int
