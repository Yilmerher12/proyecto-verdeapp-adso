"""
Módulo: routers/auditoria_conjunto.py
Descripción: Endpoints de la auditoría del Reciclador al conjunto (RQF-009).
¿Para qué? Exponer, vía HTTP, que un Reciclador registre su evaluación de
           desempeño de separación de un conjunto donde está autorizado, y
           que pueda ver el historial de las que ya envió.
"""
from datetime import date
from typing import Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db, require_role
from app.models.auditoria_conjunto import AuditoriaConjunto
from app.models.rol import RolId
from app.models.usuario import Usuario
from app.schemas.auditoria_conjunto import (
    AuditoriaAdminResponse,
    AuditoriaConjuntoResponse,
    AuditoriasAdminListResponse,
    AuditoriasListResponse,
    ConteosNivelAdmin,
    ResumenSemanaAdminResponse,
    DESCRIPCION_MAX_LENGTH,
    DesempenoConjuntoResponse,
    NivelDesempeno,
    UltimaAuditoriaConjuntoResponse,
)
from app.services import auditoria_conjunto_service as service

router = APIRouter(prefix="/api/v1/auditorias-conjunto", tags=["Auditoría de Conjunto"])

# ¿Qué? Issue #216 — ver el mismo comentario en admin.py. listar_historial()
#       y obtener_auditoria() (abajo) NO usan esta dependencia a propósito:
#       tienen su propio chequeo de rol distinto (o ninguno).
_requiere_reciclador = require_role(RolId.RECICLADOR, "Solo un Reciclador puede auditar un conjunto.")
_requiere_admin_sistema = require_role(RolId.ADMIN_SISTEMA, "Solo un Administrador del Sistema puede ver esto.")


def _a_response(auditoria: AuditoriaConjunto) -> AuditoriaConjuntoResponse:
    return AuditoriaConjuntoResponse(
        id_auditoria=auditoria.id_auditoria,
        id_conjunto_residencial=auditoria.id_conjunto_residencial,
        nombre_conjunto=auditoria.conjunto.nombre_conjunto,
        nivel_desempeno=auditoria.nivel_desempeno,  # type: ignore[arg-type]
        id_categoria=auditoria.id_categoria,
        tema_educativo=auditoria.tema_educativo,
        descripcion=auditoria.descripcion,
        ruta_evidencia=auditoria.ruta_evidencia,
        ruta_evidencia_2=auditoria.ruta_evidencia_2,
        ruta_evidencia_3=auditoria.ruta_evidencia_3,
        created_at=auditoria.created_at,
        nombre_reciclador=f"{auditoria.reciclador.nombre} {auditoria.reciclador.apellidos}".strip(),
    )


@router.post(
    "",
    response_model=AuditoriaConjuntoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Reciclador audita el desempeño de separación de un conjunto",
)
async def crear_auditoria(
    id_conjunto_residencial: UUID = Form(...),
    nivel_desempeno: NivelDesempeno = Form(...),
    id_categoria: UUID = Form(...),
    descripcion: Optional[str] = Form(None, max_length=DESCRIPCION_MAX_LENGTH),
    evidencias: list[UploadFile] = File(...),
    ids_contenido: list[UUID] = Form(default=[], description="«¿Qué falló?»: lecciones del tema. Vacío: todo el tema."),
    current_user: Usuario = Depends(_requiere_reciclador),
    db: Session = Depends(get_db),
) -> AuditoriaConjuntoResponse:
    auditoria = await service.crear_auditoria(
        db=db,
        id_usuario_reciclador=current_user.id_usuario,
        id_conjunto_residencial=id_conjunto_residencial,
        nivel_desempeno=nivel_desempeno,
        id_categoria=id_categoria,
        descripcion=descripcion,
        evidencias=evidencias,
        ids_contenido=ids_contenido,
    )
    return _a_response(auditoria)


@router.get(
    "/mias",
    response_model=AuditoriasListResponse,
    summary="Reciclador ve, de a páginas, las auditorías que ya envió",
)
def listar_mias(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    id_conjunto: Optional[UUID] = Query(None, description="Opcional: solo las auditorías de este conjunto"),
    current_user: Usuario = Depends(_requiere_reciclador),
    db: Session = Depends(get_db),
) -> AuditoriasListResponse:
    auditorias, total = service.listar_mias(db, current_user.id_usuario, limit, offset, id_conjunto)
    return AuditoriasListResponse(items=[_a_response(a) for a in auditorias], total=total)


@router.get(
    "/mias/ultimas",
    response_model=list[UltimaAuditoriaConjuntoResponse],
    summary="Reciclador ve la fecha de su última auditoría en cada conjunto que ya auditó",
)
def ultimas_mias(
    current_user: Usuario = Depends(_requiere_reciclador),
    db: Session = Depends(get_db),
) -> list[UltimaAuditoriaConjuntoResponse]:
    return [
        UltimaAuditoriaConjuntoResponse(id_conjunto_residencial=id_conjunto, ultima_auditoria=ultima)
        for id_conjunto, ultima in service.ultimas_por_conjunto(db, current_user.id_usuario)
    ]


@router.get(
    "/historial",
    response_model=AuditoriasListResponse,
    summary="Residente o Admin de Conjunto ve, de a páginas, el historial de auditorías de su(s) conjunto(s)",
)
def listar_historial(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    id_conjunto: Optional[UUID] = Query(None, description="Solo las de este conjunto; debe ser uno del usuario"),
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AuditoriasListResponse:
    if current_user.id_rol not in (RolId.RESIDENTE, RolId.ADMIN_CONJUNTO):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo un Residente o Admin de Conjunto puede ver este historial.",
        )
    auditorias, total = service.listar_historial(db, current_user, limit, offset, id_conjunto)
    return AuditoriasListResponse(items=[_a_response(a) for a in auditorias], total=total)


@router.get(
    "/admin",
    response_model=AuditoriasAdminListResponse,
    summary="Admin Sistema ve las auditorías del reciclador, con filtros, orden y páginas (RQF-009, issue #618)",
)
def listar_admin(
    lunes: Optional[date] = Query(
        None, description="Lunes de la semana a consultar (atajo de desde=lunes y hasta=lunes+6)"
    ),
    desde: Optional[date] = Query(None, description="Primer día del periodo, en hora de Bogotá (incluido)"),
    hasta: Optional[date] = Query(None, description="Último día del periodo, en hora de Bogotá (incluido)"),
    id_localidad: Optional[int] = Query(None, description="Solo conjuntos de esta localidad"),
    id_conjunto: Optional[UUID] = Query(None, description="Solo este conjunto"),
    buscar: Optional[str] = Query(None, max_length=100, description="Texto en el conjunto, el tema o la descripción"),
    nivel: Optional[NivelDesempeno] = Query(None, description="Solo este nivel (los conteos no lo aplican)"),
    orden: Literal["criticas", "recientes", "conjunto"] = Query("recientes"),
    limit: int = Query(100, ge=1, le=200),
    offset: int = Query(0, ge=0),
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
) -> AuditoriasAdminListResponse:
    if desde is not None and hasta is not None and hasta < desde:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="hasta no puede ser anterior a desde.",
        )
    auditorias, total, avisados_por_auditoria, conteos = service.listar_admin(
        db,
        lunes=lunes,
        desde=desde,
        hasta=hasta,
        id_localidad=id_localidad,
        id_conjunto=id_conjunto,
        buscar=buscar,
        nivel=nivel,
        orden=orden,
        limit=limit,
        offset=offset,
    )
    items = [
        AuditoriaAdminResponse(
            **_a_response(a).model_dump(),
            avisados=avisados_por_auditoria.get(a.id_auditoria, 0),
            id_localidad=a.conjunto.id_localidad,
            nombre_localidad=a.conjunto.localidad.nombre_localidad,
        )
        for a in auditorias
    ]
    return AuditoriasAdminListResponse(items=items, total=total, conteos=ConteosNivelAdmin(**conteos))


@router.get(
    "/admin/resumen-semana",
    response_model=ResumenSemanaAdminResponse,
    summary="Admin Sistema: conteos por nivel y temas con recomendación de una semana (issue #618)",
)
def resumen_semana_admin(
    lunes: date = Query(..., description="Lunes de la semana a resumir"),
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
) -> ResumenSemanaAdminResponse:
    return ResumenSemanaAdminResponse(**service.resumen_semana_admin(db, lunes))


# ¿Qué? Se valida a mano porque Literal[4, 8, 12] en un Query no convierte
#       el texto "4" a número y rechazaba hasta los valores válidos.
def _validar_semanas(semanas: int) -> None:
    if semanas not in service.SEMANAS_PERMITIDAS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="semanas debe ser 4, 8 o 12.",
        )


# ¿Qué? Las dos rutas de desempeño NO usan _requiere_*: aceptan cualquier
#       sesión y el servicio responde 403 a quien no pertenece al conjunto
#       (Reciclador y Admin del Sistema nunca pertenecen a uno).
# ¿Impacto? Deben declararse ANTES de /{id_auditoria}; si no, FastAPI
#           interpretaría "desempeno" como un id de auditoría.
@router.get(
    "/desempeno",
    response_model=DesempenoConjuntoResponse,
    summary="Residente o Admin de Conjunto ve el desempeño semanal de un conjunto (conteos por semana y tema)",
)
def desempeno_semanal(
    id_conjunto: Optional[UUID] = Query(None, description="Opcional si el usuario tiene un solo conjunto"),
    semanas: int = Query(service.SEMANAS_POR_DEFECTO, description="4, 8 o 12"),
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DesempenoConjuntoResponse:
    _validar_semanas(semanas)
    return service.desempeno_semanal(db, current_user, id_conjunto, semanas)


@router.get(
    "/desempeno/semana",
    response_model=list[AuditoriaConjuntoResponse],
    summary="Residente o Admin de Conjunto ve las auditorías de una semana (lunes a domingo, hora de Bogotá)",
)
def auditorias_de_semana(
    lunes: date = Query(..., description="Lunes de la semana a consultar (AAAA-MM-DD)"),
    id_conjunto: Optional[UUID] = Query(None, description="Opcional si el usuario tiene un solo conjunto"),
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AuditoriaConjuntoResponse]:
    auditorias = service.auditorias_de_semana(db, current_user, id_conjunto, lunes)
    return [_a_response(a) for a in auditorias]


# ¿Qué? Descarga un archivo PDF, no JSON: no lleva response_model; declara su tipo de archivo en `responses`
#       y `response_class=Response` evita el "application/json" vacío que FastAPI agrega por defecto.
# ¿Para qué? Que los tipos generados para la web y la app no la tomen como un objeto (ver conjunto_panel.py).
@router.get(
    "/desempeno/pdf",
    response_class=Response,
    responses={
        200: {
            "description": "Archivo PDF",
            "content": {"application/pdf": {"schema": {"type": "string", "format": "binary"}}},
        }
    },
    summary="Admin de Conjunto descarga el desempeño semanal de su conjunto en PDF (gráfica, tabla por semana y temas)",
)
def desempeno_pdf(
    id_conjunto: Optional[UUID] = Query(None, description="Opcional si el usuario tiene un solo conjunto"),
    semanas: int = Query(service.SEMANAS_POR_DEFECTO, description="4, 8 o 12"),
    current_user: Usuario = Depends(
        require_role(RolId.ADMIN_CONJUNTO, "Solo el Administrador de Conjunto puede descargar el desempeño en PDF.")
    ),
    db: Session = Depends(get_db),
) -> Response:
    _validar_semanas(semanas)
    contenido, nombre = service.exportar_pdf_desempeno(db, current_user, id_conjunto, semanas)
    return Response(
        content=contenido,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{nombre}"'},
    )


@router.get(
    "/{id_auditoria}",
    response_model=AuditoriaConjuntoResponse,
    summary="Residente/Admin de Conjunto ve el detalle de una auditoría de su conjunto, o Reciclador ve una que él mismo envió",
)
def obtener_auditoria(
    id_auditoria: UUID,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AuditoriaConjuntoResponse:
    auditoria = service.obtener_por_id(db, current_user, id_auditoria)
    return _a_response(auditoria)
