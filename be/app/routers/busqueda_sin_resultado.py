"""
Módulo: routers/busqueda_sin_resultado.py
Descripción: Endpoints de las búsquedas sin resultado de «Aprende a reciclar» (issue #961).
¿Impacto? Cualquier usuario autenticado reporta una; solo el Administrador del Sistema las ve y decide.
"""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db, require_role
from app.models.rol import RolId
from app.models.usuario import Usuario
from app.schemas.busqueda_sin_resultado import AsignarBusquedaEntrada, BusquedaEntrada, BusquedasResponse
from app.services import busqueda_sin_resultado_service as service
from app.utils.audit_log import log_accion_admin
from app.utils.limiter import limiter

router = APIRouter(prefix="/api/v1/busquedas-sin-resultado", tags=["contenido-educativo"])

_requiere_admin_sistema = require_role(
    RolId.ADMIN_SISTEMA, "Solo un Administrador del Sistema puede gestionar las búsquedas."
)


@router.post("", status_code=status.HTTP_204_NO_CONTENT, summary="Reportar una búsqueda sin resultado")
@limiter.limit("20/minute")
def registrar(
    request: Request,
    data: BusquedaEntrada,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    service.registrar(db, data.palabra)


@router.get("", response_model=BusquedasResponse, summary="Listar las búsquedas sin resultado")
def listar(
    limit: int = Query(10, ge=1, le=50),
    offset: int = Query(0, ge=0),
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
) -> BusquedasResponse:
    items, total = service.listar(db, limit, offset)
    return {"items": items, "total": total}


@router.post(
    "/{id_busqueda}/asignar", status_code=status.HTTP_204_NO_CONTENT, summary="Asignar la palabra a un módulo"
)
def asignar(
    id_busqueda: UUID,
    data: AsignarBusquedaEntrada,
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
) -> None:
    service.asignar(db, id_busqueda, data.id_contenido)
    log_accion_admin(current_user.correo_electronico, "busqueda_asignada", modulo=data.id_contenido)


@router.delete("/{id_busqueda}", status_code=status.HTTP_204_NO_CONTENT, summary="Descartar una búsqueda")
def descartar(
    id_busqueda: UUID,
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
) -> None:
    service.descartar(db, id_busqueda)
    log_accion_admin(current_user.correo_electronico, "busqueda_descartada", busqueda=id_busqueda)
