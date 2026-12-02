"""
Módulo: schemas/admin.py
Descripción: Schemas Pydantic para los endpoints exclusivos del panel del
             Administrador del Sistema.
"""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

MOTIVO_MAX_LENGTH = 200


class CambiarHabilitadoRequest(BaseModel):
    """
    ¿Qué? Cuerpo del PATCH que activa o desactiva la cuenta de un usuario.
    ¿Para qué? El correo del usuario objetivo va en la URL, no aquí. El
              motivo es opcional y solo tiene sentido al desactivar.
    ¿Impacto? Un motivo vacío o solo con espacios se guarda como "sin
              motivo" (NULL), no como un texto en blanco.
    """
    habilitado: bool
    motivo: Optional[str] = Field(default=None, max_length=MOTIVO_MAX_LENGTH)

    @field_validator("motivo")
    @classmethod
    def limpiar_motivo(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        texto = v.strip()
        return texto or None


class HabilitadoCambiadoResponse(BaseModel):
    """Respuesta de PATCH /api/v1/admin/usuarios/{correo}/habilitado: cómo quedó la cuenta."""

    correo_electronico: str
    habilitado: bool
    fecha_desactivacion: Optional[datetime]
    motivo_desactivacion: Optional[str]


# ¿Qué? Los tres listados del panel del Administrador del Sistema devuelven filas con claves que
#       NO son snake_case ("Correo", "Teléfono", "Nombre_Completo"...): son los nombres que ya
#       tienen la Vista SQL, el Procedimiento Almacenado y la consulta de cada listado, y la
#       interfaz (AdminDashboard.tsx) los lee tal cual.
# ¿Para qué? Declararlas con esos mismos nombres, y no renombrarlas, mantiene idéntica la
#           respuesta de hoy. Renombrarlas cambiaría la web, y eso no es parte de esta tarjeta.
# ¿Impacto? Cada clase refleja las columnas de su listado: si una columna cambia en la Vista o en
#           el Procedimiento, hay que cambiar también la clase (lo vigilan los tests del admin).


class ResidenteListadoItem(BaseModel):
    """Una fila de GET /api/v1/admin/vista-residentes (Vista SQL vista_directorio_residentes)."""

    Correo: str
    Nombre: str
    Apellido: str
    # ¿Qué? numero_telefonico es la única columna de la Vista que puede ser nula (el resto sale
    #       de uniones obligatorias: unidad, conjunto y localidad).
    Teléfono: Optional[str]
    Conjunto: str
    Bloque: str
    Apartamento: str
    id_localidad: int
    Localidad: str
    Habilitado: bool
    id_conjunto_residencial: UUID
    Fecha_Desactivacion: Optional[datetime]
    Motivo_Desactivacion: Optional[str]


class RecicladorListadoItem(BaseModel):
    """Una fila de GET /api/v1/admin/sp-recicladores (Procedimiento Almacenado sp_obtener_recicladores)."""

    Correo: str
    Nombre_Completo: str
    # ¿Qué? Asociacion, id_localidad y Localidad pueden ser nulas: la asociación es opcional y el
    #       Procedimiento une la localidad con LEFT JOIN (un Reciclador puede no tener localidad).
    Asociacion: Optional[str]
    id_localidad: Optional[int]
    Localidad: Optional[str]
    Habilitado: bool
    Fecha_Desactivacion: Optional[datetime]
    Motivo_Desactivacion: Optional[str]


class AdministradorConjuntoListadoItem(BaseModel):
    """Una fila de GET /api/v1/admin/administradores-conjunto."""

    Correo: str
    Nombre: str
    Apellido: str
    Teléfono: Optional[str]
    Habilitado: bool
    Fecha_Desactivacion: Optional[datetime]
    Motivo_Desactivacion: Optional[str]
    # ¿Qué? Los nombres de sus conjuntos separados por coma, o "—" si no tiene ninguno.
    Conjuntos: str


class ListadoResidentesResponse(BaseModel):
    items: list[ResidenteListadoItem]
    total: int


class ListadoRecicladoresResponse(BaseModel):
    items: list[RecicladorListadoItem]
    total: int


class ListadoAdministradoresConjuntoResponse(BaseModel):
    items: list[AdministradorConjuntoListadoItem]
    total: int


class PerfilUsuarioAdminResponse(BaseModel):
    """
    ¿Qué? Perfil de solo lectura de cualquier usuario, para el panel lateral
          del Admin del Sistema.
    ¿Para qué? Une lo común a los 4 roles (tabla usuarios) con los datos
              propios de cada rol. "detalle" cambia según el rol: solo trae
              las claves que aplican a ese rol.
    ¿Impacto? Nunca incluye la contraseña ni ningún token.
    """
    correo_electronico: str
    role_id: int
    rol: str
    habilitado: bool
    correo_verificado: bool
    idioma: str
    foto_perfil_url: Optional[str] = None
    bloqueado_hasta: Optional[datetime] = None
    fecha_desactivacion: Optional[datetime] = None
    motivo_desactivacion: Optional[str] = None
    nombre: Optional[str] = None
    apellidos: Optional[str] = None
    telefono: Optional[str] = None
    detalle: dict = Field(default_factory=dict)
