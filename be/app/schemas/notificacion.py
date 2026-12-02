from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from uuid import UUID


class NotificacionEnviarBody(BaseModel):
    tipo: str  # LLEGADA_RECICLADOR | SHUT_LLENO | SHUT_LIBRE | FINALIZACION_RECICLADOR
    id_conjunto_residencial: Optional[UUID] = None  # required for reciclador, inferred for residente


class NotificacionEnviadaResponse(BaseModel):
    """Respuesta de POST /api/v1/notificaciones/enviar: a cuántas personas les llegó el aviso."""

    ok: bool
    destinatarios: int


class NotificacionesMarcadasResponse(BaseModel):
    """Respuesta de POST /api/v1/notificaciones/marcar-todas-leidas: cuántas se marcaron como leídas."""

    ok: bool
    marcadas: int


class NotificacionesEliminadasResponse(BaseModel):
    """Respuesta de DELETE /api/v1/notificaciones/limpiar-leidas: cuántas se quitaron del feed."""

    ok: bool
    eliminadas: int


class NotificacionResponse(BaseModel):
    id: UUID
    tipo: str
    mensaje: str
    # ¿Qué? Puntero opcional al registro relacionado (ej. id_auditoria para
    #       AUDITORIA_PUBLICADA) — la mayoría de tipos no lo usan.
    id_referencia: Optional[UUID] = None
    # ¿Qué? Opcional porque RQF-015 (novedades del Admin del Sistema) son
    #       de toda la plataforma, no de un conjunto — esas notificaciones
    #       no tienen id_conjunto_residencial.
    nombre_conjunto: Optional[str] = None
    # ¿Qué? Issue #436 — el id del conjunto de la notificación, además de su nombre.
    # ¿Para qué? El panel del Admin de Conjunto repartía los avisos entre sus
    #           conjuntos comparando nombres: dos conjuntos con el mismo
    #           nombre mezclaban sus avisos y sus contadores. Con el id se
    #           comparan por identificador.
    # ¿Impacto? Cambio aditivo (campo nuevo, sin migración): quien no lo lea
    #           no se entera. NULL en las novedades de plataforma (RQF-015).
    id_conjunto_residencial: Optional[UUID] = None
    leida: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class PaginaDeNotificacionesResponse(BaseModel):
    """¿Qué? Una página de los avisos de UN conjunto + cuántos hay en total, para pintar la paginación.
    ¿Para qué? Issue #595: el panel del Admin de Conjunto pide sus avisos conjunto por conjunto, de 10 en 10, en vez
              de repartir entre sus conjuntos las últimas 30 notificaciones de todos juntos."""
    items: List[NotificacionResponse]
    total: int


class NoLeidasDeConjuntoResponse(BaseModel):
    """¿Qué? Cuántos avisos sin leer tiene UN conjunto (solo aparecen los conjuntos que tienen al menos uno)."""
    id_conjunto_residencial: UUID
    count: int


class EstadoShutResponse(BaseModel):
    lleno: bool
    created_at: Optional[datetime] = None


class ContadorNoLeidasResponse(BaseModel):
    count: int


class EstadoRecicladorConjuntoResponse(BaseModel):
    """
    ¿Qué? El estado de UN conjunto autorizado, desde el punto de vista del
          reciclador en sesión — para que el frontend sepa, ANTES de que
          intente enviar una notificación, cuáles botones tienen sentido
          usar en ese conjunto puntual.
    """
    id_conjunto_residencial: UUID
    # ¿Qué? True si el reciclador ya avisó su llegada a este conjunto y
    #       todavía no ha avisado que se fue.
    presente: bool
    # ¿Qué? True si el último aviso de SHUT_LLENO/SHUT_LIBRE de este
    #       conjunto (de cualquier reciclador o residente) fue un lleno.
    shut_lleno: bool
    # ¿Qué? True si el reciclador SÍ podría enviar LLEGADA_RECICLADOR ahora
    #       mismo — es decir, no está presente Y no avisó llegada a este
    #       conjunto hace menos de 2 horas.
    # ¿Para qué? El candado de 2 horas ya existía antes del control de
    #           presencia, pero el frontend no tenía forma de saber si
    #           estaba activo — solo se enteraba al recibir el 400.
    puede_avisar_llegada: bool
