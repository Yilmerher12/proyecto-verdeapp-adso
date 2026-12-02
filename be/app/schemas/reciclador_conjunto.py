"""
Módulo: schemas/reciclador_conjunto.py
Descripción: Esquemas de validación para el flujo de invitación Reciclador-Conjunto.
¿Para qué? Validar los datos que entran y salen de los endpoints de este flujo.
"""

from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional
from uuid import UUID


class InvitarRecicladorRequest(BaseModel):
    """
    ¿Qué? Datos que envía el Admin de Conjunto para invitar a un Reciclador.
    ¿Para qué? Solo necesita el correo del reciclador (ya registrado) y a
              cuál de sus conjuntos administrados quiere invitarlo.
    """
    correo_reciclador: str
    id_conjunto_residencial: UUID


class InvitacionEnviadaResponse(BaseModel):
    """Respuesta de POST /api/v1/reciclador-conjunto/invitar: la invitación recién creada."""

    id: UUID
    estado: str
    message: str


class InvitacionRecicladorResponse(BaseModel):
    """¿Qué? Una invitación tal como se muestra en la lista del Admin de Conjunto."""
    id: UUID
    nombre_reciclador: str
    apellidos_reciclador: str
    correo_reciclador: str
    nombre_conjunto: str
    estado: str
    # ¿Qué cambió? created_at ahora es Optional[datetime] en vez de datetime
    #             obligatorio. Algunas invitaciones podían llegar con este
    #             campo en NULL (ej: insertadas directamente vía SQL en una
    #             semilla, sin pasar por el valor DEFAULT CURRENT_TIMESTAMP
    #             de forma explícita), lo cual rompía la respuesta entera
    #             con un ResponseValidationError. Con Optional, si llega
    #             None, simplemente se muestra como None en vez de fallar.
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class InvitacionPendienteRecicladorResponse(BaseModel):
    """¿Qué? Una invitación pendiente tal como la ve el propio Reciclador."""
    id: UUID
    nombre_conjunto: str
    direccion_conjunto: str
    invitado_por_nombre: str
    estado: str
    expires_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ResponderInvitacionRequest(BaseModel):
    """¿Qué? Lo que envía el Reciclador al aceptar o rechazar."""
    aceptar: bool


class ConjuntoAutorizadoResponse(BaseModel):
    """¿Qué? Un conjunto donde el Reciclador ya está autorizado a trabajar."""
    id_conjunto_residencial: UUID
    nombre_conjunto: str
    direccion: str
    nombre_localidad: str

    model_config = ConfigDict(from_attributes=True)


class RecicladorAutorizadoResponse(BaseModel):
    """¿Qué? Un reciclador ya autorizado en el conjunto, tal como lo ve el
    Admin de Conjunto — distinto de InvitacionRecicladorResponse, que
    muestra el HISTORIAL de invitaciones (pendiente/aceptada/rechazada),
    no necesariamente quién está autorizado de verdad ahora mismo."""
    id_reciclador: UUID
    nombre: str
    apellidos: str
    correo_electronico: str
    numero_telefonico: Optional[str] = None
    asociacion: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)