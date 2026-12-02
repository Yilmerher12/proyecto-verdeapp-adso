"""
Módulo: routers/notificaciones.py
Descripción: Endpoints de notificaciones (RQF-003, RQF-006, RQF-007).
¿Para qué? Issue #218 — este router solo recibe la petición HTTP y responde;
           las reglas de negocio reales viven en services/notificaciones_service.py.
"""
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session

from app.dependencies import get_db, get_current_user
from app.models.usuario import Usuario
from app.schemas.notificacion import (
    ContadorNoLeidasResponse,
    EstadoRecicladorConjuntoResponse,
    EstadoShutResponse,
    NotificacionEnviadaResponse,
    NotificacionEnviarBody,
    NotificacionesEliminadasResponse,
    NotificacionesMarcadasResponse,
    NoLeidasDeConjuntoResponse,
    NotificacionResponse,
    PaginaDeNotificacionesResponse,
)
# ¿Qué? OkResponse ({"ok": true}) ya existe para PUT /users/me; se reutiliza, no se copia.
from app.schemas.user import OkResponse
from app.services import notificaciones_service as service
from app.utils.limiter import limiter

router = APIRouter(prefix="/api/v1/notificaciones", tags=["notificaciones"])

# ¿Qué? Tope de avisos por página en la pestaña "Avisos" de un conjunto (issue #595).
MAX_LIMIT_AVISOS = 50


@router.post("/enviar", response_model=NotificacionEnviadaResponse, status_code=status.HTTP_201_CREATED)
# ¿Qué? Issue #398 (CN-055): máximo 10 avisos por minuto desde una misma IP.
# ¿Para qué? Cada llamada crea una notificación más una fila por cada residente
#           y administrador del conjunto; sin límite, un reciclador podía
#           alternar SHUT_LLENO y SHUT_LIBRE sin freno y llenar todas las
#           bandejas. Además hay un enfriamiento de 5 minutos por tipo de
#           aviso (notificaciones_service.py).
@limiter.limit("10/minute")
def enviar_notificacion(
    request: Request,
    body: NotificacionEnviarBody,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return service.enviar_notificacion(db, current_user, body)


@router.get("/mis-notificaciones", response_model=List[NotificacionResponse])
def mis_notificaciones(
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return service.listar_mis_notificaciones(db, current_user)


@router.get("/por-conjunto/{id_conjunto_residencial}", response_model=PaginaDeNotificacionesResponse)
def avisos_de_un_conjunto(
    id_conjunto_residencial: UUID,
    limit: int = Query(10, ge=1, le=MAX_LIMIT_AVISOS),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    """Avisos de UN conjunto del usuario en sesión (los que ve el Admin de Conjunto en su panel). Paginado."""
    items, total = service.listar_avisos_de_conjunto(db, current_user, id_conjunto_residencial, limit, offset)
    return {"items": items, "total": total}


@router.get("/no-leidas-por-conjunto", response_model=List[NoLeidasDeConjuntoResponse])
def no_leidas_por_conjunto(
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    """Cuántos avisos sin leer tiene cada conjunto del usuario en sesión, para las pastillas de su panel."""
    return service.contar_no_leidas_por_conjunto(db, current_user)


@router.get("/no-leidas-count", response_model=ContadorNoLeidasResponse)
def no_leidas_count(
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return {"count": service.contar_no_leidas(db, current_user)}


@router.post("/{id_notificacion}/leer", response_model=OkResponse, status_code=status.HTTP_200_OK)
def marcar_leida(
    id_notificacion: UUID,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    service.marcar_leida(db, current_user, id_notificacion)
    return {"ok": True}


@router.post("/marcar-todas-leidas", response_model=NotificacionesMarcadasResponse, status_code=status.HTTP_200_OK)
def marcar_todas_leidas(
    # ¿Qué? Issue #436: si llega, solo se marcan las de ese conjunto.
    id_conjunto_residencial: Optional[UUID] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    marcadas = service.marcar_todas_leidas(db, current_user, id_conjunto_residencial)
    return {"ok": True, "marcadas": marcadas}


@router.delete("/limpiar-leidas", response_model=NotificacionesEliminadasResponse, status_code=status.HTTP_200_OK)
def limpiar_leidas(
    id_conjunto_residencial: Optional[UUID] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    """Elimina del feed del usuario las notificaciones que ya leyó (solo las
    de un conjunto, si se indica `id_conjunto_residencial`)."""
    eliminadas = service.limpiar_leidas(db, current_user, id_conjunto_residencial)
    return {"ok": True, "eliminadas": eliminadas}


@router.get("/estado-shut", response_model=EstadoShutResponse)
def estado_shut(
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return service.obtener_estado_shut(db, current_user)


@router.get("/mi-estado-reciclador", response_model=List[EstadoRecicladorConjuntoResponse])
def mi_estado_reciclador(
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    """
    ¿Qué? Para cada conjunto donde el reciclador en sesión está
          autorizado, indica si está presente ahí y si el SHUT de ese
          conjunto está lleno.
    ¿Para qué? El frontend usa esto para deshabilitar el botón de
              confirmar dentro del modal de "enviar notificación" ANTES
              de que el reciclador intente usarlo, con una explicación
              clara, en vez de que se entere del rechazo recién después
              de hacer clic (ver notificaciones_service.enviar_notificacion
              para las reglas reales que esto refleja).
    """
    return service.obtener_mi_estado_reciclador(db, current_user)
