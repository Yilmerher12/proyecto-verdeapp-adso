"""
Módulo: schemas/geography.py
Descripción: Modelos de validación Pydantic para datos geográficos.
"""

from pydantic import BaseModel, ConfigDict
from typing import Optional
from uuid import UUID

class LocalidadResponse(BaseModel):
    id_localidad: int
    nombre_localidad: str

    model_config = ConfigDict(from_attributes=True)

class ConjuntoResponse(BaseModel):
    id_conjunto_residencial: UUID
    id_localidad: int
    nombre_conjunto: str
    nit: Optional[str] = None
    direccion: str

    model_config = ConfigDict(from_attributes=True)


class ConjuntoVerificadoResponse(BaseModel):
    """Un conjunto verificado con el nombre de su localidad (GET /api/v1/geography/conjuntos/todos)."""

    id_conjunto_residencial: UUID
    nombre_conjunto: str
    nombre_localidad: str
