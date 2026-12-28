"""
Módulo: routers/categoria_educativa.py
Descripción: Endpoints de las categorías del contenido educativo (issue #959).
¿Impacto? Cualquier usuario autenticado las lee (el Residente en el catálogo, el Reciclador al elegir el tema);
          solo el Administrador del Sistema las crea, edita o elimina.
"""
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db, require_role
from app.models.rol import RolId
from app.models.usuario import Usuario
from app.schemas.categoria_educativa import CategoriaEducativaEntrada, CategoriaEducativaResponse
from app.services import categoria_educativa_service as service
from app.utils.audit_log import log_accion_admin

router = APIRouter(prefix="/api/v1/categorias-educativas", tags=["contenido-educativo"])

_requiere_admin_sistema = require_role(
    RolId.ADMIN_SISTEMA, "Solo un Administrador del Sistema puede gestionar las categorías."
)


@router.get("", response_model=list[CategoriaEducativaResponse], summary="Listar las categorías, en su orden")
def listar(
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CategoriaEducativaResponse]:
    return service.listar(db)


@router.post(
    "", response_model=CategoriaEducativaResponse, status_code=status.HTTP_201_CREATED, summary="Crear una categoría"
)
def crear(
    data: CategoriaEducativaEntrada,
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
) -> CategoriaEducativaResponse:
    categoria = service.crear(db, data)
    log_accion_admin(current_user.correo_electronico, "categoria_educativa_creada", categoria=categoria.id_categoria)
    return service.respuesta_de(db, categoria)


@router.put("/{id_categoria}", response_model=CategoriaEducativaResponse, summary="Editar una categoría")
def editar(
    id_categoria: UUID,
    data: CategoriaEducativaEntrada,
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
) -> CategoriaEducativaResponse:
    categoria = service.editar(db, id_categoria, data)
    log_accion_admin(current_user.correo_electronico, "categoria_educativa_editada", categoria=id_categoria)
    return service.respuesta_de(db, categoria)


@router.delete("/{id_categoria}", status_code=status.HTTP_204_NO_CONTENT, summary="Eliminar una categoría vacía")
def eliminar(
    id_categoria: UUID,
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
) -> None:
    service.eliminar(db, id_categoria)
    log_accion_admin(current_user.correo_electronico, "categoria_educativa_eliminada", categoria=id_categoria)
