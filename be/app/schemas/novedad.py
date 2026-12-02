"""
Módulo: schemas/novedad.py
Descripción: Schemas de novedades generales de la plataforma (RQF-015).
¿Para qué? Cubrir los 4 flujos del Admin Sistema (publicar, ver todas
          incl. archivadas, editar, archivar) y el feed que ven
          Residente/Reciclador/Admin Conjunto según su rol.
"""

from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.utils.enlaces import EnlaceAdjunto, EnlaceVideo
from app.utils.fechas import FechaExpiracion

from app.models.novedad import AlcanceNovedad

# ¿Qué? Issue #352 — la columna es Text (sin límite), pero sin un máximo en
#       la app se podía publicar un texto enorme en el feed de todos.
# ¿Impacto? Debe coincidir con NOVEDAD_TEXTO_MAX_LENGTH de fe/src/lib/validacion.ts.
TEXTO_MAX_LENGTH = 2000

# ¿Qué? Issue #358 — máximo de conjuntos elegidos a mano para una novedad.
# ¿Para qué? Igual que en el envío de contenido educativo: frena una
#            petición armada con miles de ids. "Todos los conjuntos" se
#            manda como lista vacía, así que el tope no lo afecta.
# ¿Impacto? Mismo valor que CONJUNTOS_MAX_LENGTH de schemas/contenido_educativo.py.
CONJUNTOS_MAX_LENGTH = 100


class CrearNovedadRequest(BaseModel):
    """¿Qué? Lo que envía el Admin Sistema al publicar una novedad nueva (HU-032)."""
    alcance: AlcanceNovedad
    texto: str = Field(max_length=TEXTO_MAX_LENGTH)
    url_adjunto: EnlaceAdjunto = None
    url_video: EnlaceVideo = None
    # ¿Qué? Lista vacía (o sin mandar) = la novedad llega a todos los
    #       conjuntos del alcance elegido, igual que siempre. Con uno o
    #       varios ids, solo a esos conjuntos.
    conjuntos: List[UUID] = Field(default=[], max_length=CONJUNTOS_MAX_LENGTH)
    # ¿Qué? Si no se manda, el service usa una expiración sugerida por
    #       defecto (CA-032.3) — el RF no define tipos con plazos
    #       distintos como en Comunicados, solo "el sistema sugiere una
    #       fecha, editable". Si se manda, no puede estar vencida ni
    #       superar un año (issue #367, ver utils/fechas.py).
    fecha_expiracion: FechaExpiracion = None

    @field_validator("texto")
    @classmethod
    def validar_texto_no_vacio(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("El texto de la novedad es obligatorio.")
        return v.strip()


class EditarNovedadRequest(BaseModel):
    """
    ¿Qué? Lo que envía el Admin Sistema al editar una novedad (HU-034).
    ¿Para qué? A propósito NO incluye alcance ni conjuntos — igual que el
              RF (CA-034.2) dice para alcance, a quién llega una novedad se
              decide al publicarla, no después.
    """
    texto: str = Field(max_length=TEXTO_MAX_LENGTH)
    url_adjunto: EnlaceAdjunto = None
    url_video: EnlaceVideo = None
    fecha_expiracion: FechaExpiracion = None

    @field_validator("texto")
    @classmethod
    def validar_texto_no_vacio(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("El texto de la novedad es obligatorio.")
        return v.strip()


class ConjuntoDestino(BaseModel):
    """¿Qué? Un conjunto al que va dirigida una novedad, con su nombre ya resuelto."""
    id_conjunto_residencial: UUID
    nombre_conjunto: str


class NovedadResponse(BaseModel):
    """¿Qué? Una novedad, tal como la ve el Admin Sistema en su panel o un destinatario en su feed."""
    id_novedad: UUID
    alcance: str
    texto: str
    url_adjunto: Optional[str] = None
    url_video: Optional[str] = None
    # ¿Qué? Vacía = llega a todos los conjuntos del alcance. Trae el nombre
    #       para no obligar al frontend a pedirlo aparte.
    conjuntos: List[ConjuntoDestino] = []
    fecha_expiracion: datetime
    created_at: datetime
    editado: bool
    archivada: bool


class PaginaDeNovedadesResponse(BaseModel):
    """Respuesta de GET /api/v1/novedades/todas y /feed: una página de novedades + cuántas hay en total."""

    items: list[NovedadResponse]
    total: int
