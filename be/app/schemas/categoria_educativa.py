"""
Módulo: schemas/categoria_educativa.py
Descripción: Validación de las categorías del contenido educativo (issue #959).
"""
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.utils.enlaces import ImagenPropia

# ¿Impacto? Deben coincidir con CATEGORIA_* de fe/src/lib/validacion.ts.
NOMBRE_MAX_LENGTH = 255
FRASE_MAX_LENGTH = 255


class CategoriaEducativaEntrada(BaseModel):
    """¿Qué? Lo que el Administrador del Sistema escribe al crear o editar. El orden, si se audita y el nombre corto
    no se editan desde la pantalla: una categoría nueva queda al final, auditable y sin nombre corto."""

    nombre: str = Field(max_length=NOMBRE_MAX_LENGTH)
    frase: str = Field(max_length=FRASE_MAX_LENGTH)
    url_portada: ImagenPropia = None

    @field_validator("nombre", "frase")
    @classmethod
    def no_vacio(cls, v: str) -> str:
        v = " ".join(v.split())
        if not v:
            raise ValueError("Este campo no puede quedar vacío.")
        return v


class CategoriaEducativaResponse(BaseModel):
    id_categoria: UUID
    nombre: str
    frase: str
    url_portada: Optional[str] = None
    orden: int
    auditable: bool
    nombre_corto: Optional[str] = None
    total_modulos: int = 0
    # ¿Qué? False si tiene módulos o auditorías: la pantalla deshabilita «Eliminar».
    puede_eliminarse: bool = True

    model_config = ConfigDict(from_attributes=True)
