"""
Módulo: schemas/comunicado.py
Descripción: Schemas de comunicados del conjunto (RQF-014).
¿Para qué? Validar los 3 flujos del Admin de Conjunto (crear, editar,
          eliminar) y la respuesta que ven tanto el admin (su panel de
          gestión) como residentes/recicladores (su feed).
"""

from datetime import date, datetime
from enum import Enum
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.utils.enlaces import EnlaceAdjunto
from app.utils.fechas import FechaEvento, FechaExpiracion

from app.models.comunicado import DestinatariosComunicado, TipoComunicado

# ¿Qué? Issue #352 — la columna es Text (sin límite), pero sin un máximo en
#       la app se podía publicar un texto enorme en el feed de todos.
# ¿Impacto? Debe coincidir con COMUNICADO_TEXTO_MAX_LENGTH de fe/src/lib/validacion.ts.
TEXTO_MAX_LENGTH = 2000


class VigenciaComunicado(str, Enum):
    """¿Qué? Filtro de la lista de "mis comunicados" (issue #632): los que siguen activos o los que ya vencieron.
    ¿Para qué? El Admin de Conjunto ve los vigentes por defecto y los vencidos como historial, en otra pestaña."""
    VIGENTES = "VIGENTES"
    VENCIDOS = "VENCIDOS"


class CrearComunicadoRequest(BaseModel):
    """¿Qué? Lo que envía el Admin Conjunto al publicar un comunicado nuevo (HU-027)."""
    id_conjunto_residencial: UUID
    destinatarios: DestinatariosComunicado
    tipo: TipoComunicado
    texto: str = Field(max_length=TEXTO_MAX_LENGTH)
    url_adjunto: EnlaceAdjunto = None
    # ¿Qué? Obligatoria solo cuando tipo=CONVOCATORIA (RF: "expira al día
    #       siguiente del evento") — se valida en el service, no aquí,
    #       porque depende del valor de otro campo.
    fecha_evento: FechaEvento = None
    # ¿Qué? Si no se manda, el service calcula la expiración sugerida según
    #       el tipo (CA-027.3). Si se manda, se respeta tal cual — el RF
    #       permite que el admin la cambie — siempre que no esté vencida ni
    #       supere un año (issue #367, ver utils/fechas.py).
    fecha_expiracion: FechaExpiracion = None

    @field_validator("texto")
    @classmethod
    def validar_texto_no_vacio(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("El texto del comunicado es obligatorio.")
        return v.strip()


class EditarComunicadoRequest(BaseModel):
    """
    ¿Qué? Lo que envía el Admin Conjunto al editar un comunicado (HU-029).
    ¿Para qué? A propósito NO incluye id_conjunto_residencial ni
              destinatarios — el RF (CA-029.2) dice explícitamente que
              esos dos no se pueden cambiar después de publicar.
    """
    tipo: TipoComunicado
    texto: str = Field(max_length=TEXTO_MAX_LENGTH)
    url_adjunto: EnlaceAdjunto = None
    fecha_evento: FechaEvento = None
    fecha_expiracion: FechaExpiracion = None

    @field_validator("texto")
    @classmethod
    def validar_texto_no_vacio(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("El texto del comunicado es obligatorio.")
        return v.strip()


class ComunicadoResponse(BaseModel):
    """¿Qué? Un comunicado, tal como lo ve el Admin Conjunto en su panel o un destinatario en su feed."""
    id_comunicado: UUID
    id_conjunto_residencial: UUID
    nombre_conjunto: str
    destinatarios: str
    tipo: str
    texto: str
    url_adjunto: Optional[str] = None
    fecha_evento: Optional[date] = None
    fecha_expiracion: datetime
    created_at: datetime
    editado: bool


class PaginaDeComunicadosResponse(BaseModel):
    """Respuesta de GET /api/v1/comunicados/mis-comunicados: una página de comunicados + cuántos hay en total."""

    items: list[ComunicadoResponse]
    total: int
