"""
Módulo: routers/conjunto_panel.py
Descripción: Endpoints del panel propio del Administrador de Conjunto.
¿Para qué? Permitir que vea y edite SOLO los conjuntos que administra —
          nunca los de otro administrador, ni los de todo el sistema.
"""

from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload
from typing import List, Literal

from app.config import settings
from app.dependencies import get_db, require_admin_conjunto
from app.models.administrador_conjunto import AdministradorConjunto
from app.models.administrador_conjunto_asignacion import AdministradorConjuntoAsignacion
from app.models.conjunto_residencial import ConjuntoResidencial
from app.models.residente import Residente
from app.models.unidad import Unidad
from app.models.usuario import Usuario
from app.models.solicitud_desvinculacion import EstadoSolicitudDesvinculacion, SolicitudDesvinculacion
from app.schemas.conjunto_panel import CodigoAccesoResponse, ConjuntoAdministradoResponse, EditarConjuntoRequest
from app.schemas.desvinculacion import SolicitarDesvinculacionRequest
from app.schemas.agenda_conjunto import (
    AgendaItemResponse,
    CambiarEstadoAgendaRequest,
    ConteoDescargaResponse,
    CrearAgendaItemRequest,
    PaginaDeAgendaResponse,
)
from app.schemas.user import MessageResponse
from app.services import agenda_conjunto_service, desvinculacion_service
from app.utils.audit_log import log_accion_admin
from app.utils.codigo_acceso import generar_codigo_acceso

router = APIRouter(prefix="/api/v1/conjunto-panel", tags=["conjunto-panel"])

# ¿Qué? Issue #216 — ver el mismo comentario en comunicados.py.
_requiere_admin_conjunto = require_admin_conjunto("Solo un Administrador de Conjunto puede acceder a este panel.")


def _obtener_conjunto_propio_o_rechazar(
    db: Session, administrador: AdministradorConjunto, id_conjunto_residencial: UUID
) -> ConjuntoResidencial:
    """
    ¿Qué? Confirma que `id_conjunto_residencial` es uno de los que
          administra `administrador` y devuelve la fila del conjunto.
    ¿Para qué? Mismo chequeo de propiedad que ya hacía editar_mi_conjunto
              a mano — se extrae aquí porque el nuevo endpoint de
              regenerar código de acceso lo necesita igual.
    """
    ids_propios = {c.id_conjunto_residencial for c in administrador.conjuntos}
    if id_conjunto_residencial not in ids_propios:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No tienes permiso para modificar este conjunto.",
        )

    stmt = select(ConjuntoResidencial).where(
        ConjuntoResidencial.id_conjunto_residencial == id_conjunto_residencial
    )
    conjunto = db.execute(stmt).scalar_one_or_none()

    if not conjunto:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="El conjunto no existe.",
        )

    return conjunto


@router.get("/mis-conjuntos", response_model=List[ConjuntoAdministradoResponse])
def listar_mis_conjuntos(
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """Devuelve todos los conjuntos que administra la persona en sesión."""
    ids_con_solicitud_pendiente = set(
        db.execute(
            select(SolicitudDesvinculacion.id_conjunto_residencial).where(
                SolicitudDesvinculacion.id_administrador == administrador.id_administrador,
                SolicitudDesvinculacion.estado == EstadoSolicitudDesvinculacion.PENDIENTE,
            )
        ).scalars().all()
    )

    # ¿Qué? Issue #219 (b7 del diagnóstico) — antes se recorría
    #       administrador.conjuntos y se accedía a c.localidad por cada
    #       uno, disparando una consulta aparte por conjunto (carga
    #       perezosa de SQLAlchemy). selectinload trae TODAS las
    #       localidades de estos conjuntos en una segunda consulta única,
    #       sin importar cuántos conjuntos administre esta persona.
    conjuntos = db.execute(
        select(ConjuntoResidencial)
        .join(
            AdministradorConjuntoAsignacion,
            AdministradorConjuntoAsignacion.id_conjunto_residencial == ConjuntoResidencial.id_conjunto_residencial,
        )
        .where(
            AdministradorConjuntoAsignacion.id_administrador == administrador.id_administrador,
            AdministradorConjuntoAsignacion.fecha_desvinculacion.is_(None),
        )
        .options(selectinload(ConjuntoResidencial.localidad))
        # ¿Qué? Orden alfabético por nombre (el id desempata dos conjuntos con el mismo nombre).
        # ¿Para qué? Issue #595: sin orden, la base de datos los devolvía como quisiera y el conjunto que viene
        #           abierto al entrar al panel (el primero) podía cambiar de un inicio de sesión a otro.
        # ¿Impacto? El panel los muestra en este mismo orden; Agenda, Desempeño y Comunicados lo heredan.
        .order_by(ConjuntoResidencial.nombre_conjunto, ConjuntoResidencial.id_conjunto_residencial)
    ).scalars().all()

    # ¿Qué? Cuántos apartamentos y residentes ya están registrados, por
    #       conjunto, en UNA sola consulta agrupada (no una por conjunto).
    # ¿Para qué? Solo cuentan cuentas activas: una cuenta sin verificar o
    #           desactivada no cuenta como "ya usa VerdeApp".
    # ¿Impacto? Se cuenta con count(distinct id_unidad): el join con
    #          Residente deja solo apartamentos con al menos un residente.
    ids_conjuntos = [c.id_conjunto_residencial for c in conjuntos]
    cobertura = {
        fila.id_conjunto_residencial: (fila.apartamentos, fila.residentes)
        for fila in db.execute(
            select(
                Unidad.id_conjunto_residencial,
                func.count(func.distinct(Unidad.id_unidad)).label("apartamentos"),
                func.count(Residente.id_residente).label("residentes"),
            )
            .join(Residente, Residente.id_unidad == Unidad.id_unidad)
            .join(Usuario, Usuario.id_usuario == Residente.id_usuario)
            .where(Unidad.id_conjunto_residencial.in_(ids_conjuntos), Usuario.is_active.is_(True))
            .group_by(Unidad.id_conjunto_residencial)
        ).all()
    }

    return [
        ConjuntoAdministradoResponse(
            id_conjunto_residencial=c.id_conjunto_residencial,
            nombre_conjunto=c.nombre_conjunto,
            nit=c.nit,
            direccion=c.direccion,
            nombre_localidad=c.localidad.nombre_localidad,
            tiene_solicitud_pendiente=c.id_conjunto_residencial in ids_con_solicitud_pendiente,
            codigo_acceso=c.codigo_acceso,
            total_apartamentos=c.total_apartamentos,
            apartamentos_registrados=cobertura.get(c.id_conjunto_residencial, (0, 0))[0],
            residentes_registrados=cobertura.get(c.id_conjunto_residencial, (0, 0))[1],
        )
        for c in conjuntos
    ]


@router.patch("/mis-conjuntos/{id_conjunto_residencial}", response_model=MessageResponse)
def editar_mi_conjunto(
    id_conjunto_residencial: UUID,
    datos: EditarConjuntoRequest,
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """
    ¿Qué? Edita el NIT y la cantidad de apartamentos de UN conjunto, solo si el usuario en sesión es uno
          de sus administradores asignados.
    ¿Para qué? Issue #180: nombre y dirección se quitaron de este endpoint
              porque vienen ya verificados desde el dataset oficial de
              Bogotá (ver seed.py) — dejarlos editables permitía que un
              Admin de Conjunto sobreescribiera ese dato institucional sin
              ningún control ni rastro. El NIT sigue editable porque el
              dataset oficial no lo trae.
    ¿Impacto? Si el conjunto solicitado no está entre los suyos, se rechaza
              con 403 — esto evita que un administrador edite conjuntos
              que no le pertenecen, aunque conozca su id.
    """
    conjunto = _obtener_conjunto_propio_o_rechazar(db, administrador, id_conjunto_residencial)

    # ¿Qué? Issue #220 (b14 del diagnóstico) — antes, "datos.nit.strip() if
    #       datos.nit else None" solo revisaba que datos.nit no fuera
    #       vacío/None ANTES de recortarlo — un NIT de puros espacios
    #       ("   ") pasaba esa condición igual (no está vacío como string),
    #       así que se guardaba como "" en vez de None.
    # ¿Para qué? Mismo patrón que ya usa asociacion en user_service.py:
    #           recortar primero, y que el vacío resultante sea "sin
    #           valor" (None), no una cadena vacía.
    #
    # ¿Qué? Issue #402 (CN-062) — el NIT, igual que la cantidad de
    #       apartamentos, solo se toca si la petición lo trae.
    # ¿Para qué? Antes, una petición que solo traía total_apartamentos dejaba
    #           datos.nit en None, y eso se guardaba como "sin valor": el NIT
    #           ya guardado se borraba sin que nadie lo pidiera.
    # ¿Impacto? "nit" ausente = se conserva; "nit": null (o vacío) explícito
    #           = se borra a propósito. La pantalla siempre manda los dos
    #           campos, así que su comportamiento no cambia.
    if "nit" in datos.model_fields_set:
        nit_recortado = (datos.nit or "").strip()
        conjunto.nit = nit_recortado or None
    # ¿Qué? La cantidad de apartamentos solo se toca si la petición la trae
    #       (así editar solo el NIT no la borra).
    if "total_apartamentos" in datos.model_fields_set:
        conjunto.total_apartamentos = datos.total_apartamentos
    db.commit()
    # ¿Qué? Issue #401: se anota EN QUÉ conjunto se editó, no el NIT (dato del conjunto).
    log_accion_admin(
        administrador.usuario.correo_electronico, "conjunto_editado", conjunto=id_conjunto_residencial
    )

    return MessageResponse(message="Conjunto actualizado correctamente.")


@router.post(
    "/mis-conjuntos/{id_conjunto_residencial}/solicitar-desvinculacion",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
def solicitar_desvinculacion(
    id_conjunto_residencial: UUID,
    datos: SolicitarDesvinculacionRequest,
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """RQF-016 / HU-022: pide dejar de administrar uno de mis conjuntos. Queda pendiente hasta que el Admin Sistema la resuelva."""
    desvinculacion_service.solicitar_desvinculacion(
        db=db,
        administrador=administrador,
        id_conjunto=id_conjunto_residencial,
        motivo=datos.motivo,
    )
    # ¿Qué? Issue #401: sin el motivo — es texto libre (ver log_accion_admin).
    log_accion_admin(
        administrador.usuario.correo_electronico, "desvinculacion_solicitada", conjunto=id_conjunto_residencial
    )
    return MessageResponse(message="Solicitud de desvinculación enviada. Un Administrador del Sistema la revisará.")


@router.post(
    "/mis-conjuntos/{id_conjunto_residencial}/regenerar-codigo-acceso",
    response_model=CodigoAccesoResponse,
)
def regenerar_codigo_acceso(
    id_conjunto_residencial: UUID,
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """
    ¿Qué? Issue #168: genera un código de acceso NUEVO para uno de mis
          conjuntos, reemplazando el anterior.
    ¿Para qué? Si el código se filtró (por ejemplo, a alguien que no vive
              en el conjunto), el Admin de Conjunto puede rotarlo sin
              depender del Administrador del Sistema.
    ¿Impacto? No es "silencioso": cualquier residente que todavía no se
              haya registrado con el código viejo deberá pedir el nuevo.
              Se revisa contra TODOS los códigos existentes (no solo los
              de este lote) antes de guardar, para no depender solo de la
              probabilidad de choque de ~0.01%.
    """
    conjunto = _obtener_conjunto_propio_o_rechazar(db, administrador, id_conjunto_residencial)

    nuevo_codigo = generar_codigo_acceso()
    while db.execute(
        select(ConjuntoResidencial.id_conjunto_residencial).where(
            ConjuntoResidencial.codigo_acceso == nuevo_codigo
        )
    ).scalar_one_or_none():
        nuevo_codigo = generar_codigo_acceso()

    conjunto.codigo_acceso = nuevo_codigo
    db.commit()
    # ¿Qué? Issue #376: se anota EN QUÉ conjunto se cambió, nunca el código
    #       nuevo — con él cualquiera que lea el log podría registrarse ahí.
    log_accion_admin(
        administrador.usuario.correo_electronico, "codigo_acceso_regenerado", conjunto=id_conjunto_residencial
    )

    return CodigoAccesoResponse(codigo_acceso=nuevo_codigo)

# ¿Qué? Tope de filas por página de la agenda (por tratar y archivadas), igual que "Historial de novedades".
MAX_LIMIT_AGENDA = 100


@router.get(
    "/mis-conjuntos/{id_conjunto_residencial}/agenda",
    response_model=PaginaDeAgendaResponse,
)
def listar_agenda(
    id_conjunto_residencial: UUID,
    limit: int = Query(10, ge=1, le=MAX_LIMIT_AGENDA),
    offset: int = Query(0, ge=0),
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """Agenda interna de uno de mis conjuntos — los temas por tratar, de a páginas; nunca sale de mi panel."""
    items, total = agenda_conjunto_service.listar(
        db, administrador, id_conjunto_residencial, limit=limit, offset=offset
    )
    return {"items": items, "total": total}


@router.get(
    "/mis-conjuntos/{id_conjunto_residencial}/agenda/archivadas",
    response_model=PaginaDeAgendaResponse,
)
def listar_agenda_archivada(
    id_conjunto_residencial: UUID,
    limit: int = Query(10, ge=1, le=MAX_LIMIT_AGENDA),
    offset: int = Query(0, ge=0),
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """Historial de la agenda de uno de mis conjuntos: los temas archivados. Paginado."""
    items, total = agenda_conjunto_service.listar_archivadas(
        db, administrador, id_conjunto_residencial, limit=limit, offset=offset
    )
    return {"items": items, "total": total}


def _url_publica(request: Request) -> str:
    """¿Qué? La dirección con la que se completan los enlaces de las fotos de las descargas.
    ¿Para qué? Detrás de un proxy, request.base_url es la dirección interna y el enlace queda roto
              fuera del servidor; API_PUBLIC_URL (opcional) da la dirección pública real.
    ¿Impacto? Con la variable vacía todo queda como antes (la dirección de la petición)."""
    return settings.API_PUBLIC_URL or str(request.base_url)


@router.get(
    "/mis-conjuntos/{id_conjunto_residencial}/agenda/historial/conteo",
    response_model=ConteoDescargaResponse,
)
def contar_historial_agenda(
    id_conjunto_residencial: UUID,
    estado: Literal["PENDIENTE", "ARCHIVADA", "TODOS"] = "TODOS",
    desde: date | None = None,
    hasta: date | None = None,
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """Cuántos temas traería la descarga con estos filtros (HU-049), para avisarlo antes de descargar."""
    total = agenda_conjunto_service.contar_descarga(db, administrador, id_conjunto_residencial, estado, desde, hasta)
    return {"total": total, "maximo": agenda_conjunto_service.MAX_FILAS_DESCARGA}


# ¿Qué? Las dos descargas (CSV y PDF) devuelven un archivo, no JSON: no llevan response_model, pero
#       sí declaran en `responses` qué tipo de archivo entregan. `response_class=Response` evita que
#       FastAPI agregue además un "application/json" vacío por defecto.
# ¿Para qué? Sin eso, /openapi.json las describe como JSON vacío y los tipos generados para la web y
#           la app las tomarían como un objeto, cuando en realidad es texto o bytes.
# ¿Impacto? Solo cambia la documentación (/docs y /openapi.json); la respuesta real no cambia.
@router.get(
    "/mis-conjuntos/{id_conjunto_residencial}/agenda/historial/csv",
    response_class=Response,
    responses={200: {"description": "Archivo CSV", "content": {"text/csv": {"schema": {"type": "string"}}}}},
)
def descargar_historial_agenda_csv(
    id_conjunto_residencial: UUID,
    request: Request,
    estado: Literal["PENDIENTE", "ARCHIVADA", "TODOS"] = "TODOS",
    desde: date | None = None,
    hasta: date | None = None,
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """Descarga los temas de la agenda de uno de mis conjuntos en CSV (HU-049). Máximo 500 temas."""
    contenido, nombre = agenda_conjunto_service.exportar_csv(
        db, administrador, id_conjunto_residencial, estado, desde, hasta, base_url=_url_publica(request)
    )
    return Response(
        content=contenido,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{nombre}"'},
    )


@router.get(
    "/mis-conjuntos/{id_conjunto_residencial}/agenda/historial/pdf",
    response_class=Response,
    responses={
        200: {
            "description": "Archivo PDF",
            "content": {"application/pdf": {"schema": {"type": "string", "format": "binary"}}},
        }
    },
)
def descargar_historial_agenda_pdf(
    id_conjunto_residencial: UUID,
    request: Request,
    estado: Literal["PENDIENTE", "ARCHIVADA", "TODOS"] = "TODOS",
    desde: date | None = None,
    hasta: date | None = None,
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """Descarga los temas de la agenda de uno de mis conjuntos en PDF (HU-049): los mismos que el CSV. Máximo 500 temas."""
    contenido, nombre = agenda_conjunto_service.exportar_pdf(
        db, administrador, id_conjunto_residencial, estado, desde, hasta, base_url=_url_publica(request)
    )
    return Response(
        content=contenido,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{nombre}"'},
    )


@router.post(
    "/mis-conjuntos/{id_conjunto_residencial}/agenda",
    response_model=AgendaItemResponse,
    status_code=status.HTTP_201_CREATED,
)
def crear_item_agenda(
    id_conjunto_residencial: UUID,
    datos: CrearAgendaItemRequest,
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """Agrega un tema (texto + foto opcional) a la agenda de uno de mis conjuntos."""
    return agenda_conjunto_service.crear(db, administrador, id_conjunto_residencial, datos)


@router.patch(
    "/mis-conjuntos/{id_conjunto_residencial}/agenda/{id_item}",
    response_model=AgendaItemResponse,
)
def cambiar_estado_item_agenda(
    id_conjunto_residencial: UUID,
    id_item: UUID,
    datos: CambiarEstadoAgendaRequest,
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """Archiva un tema (ya se resolvió) o lo vuelve a pendiente."""
    return agenda_conjunto_service.cambiar_estado(db, administrador, id_conjunto_residencial, id_item, datos)


@router.delete(
    "/mis-conjuntos/{id_conjunto_residencial}/agenda/{id_item}",
    response_model=MessageResponse,
)
def eliminar_item_agenda(
    id_conjunto_residencial: UUID,
    id_item: UUID,
    administrador: AdministradorConjunto = Depends(_requiere_admin_conjunto),
    db: Session = Depends(get_db),
):
    """Borra un tema para siempre (pendiente o archivado)."""
    agenda_conjunto_service.eliminar(db, administrador, id_conjunto_residencial, id_item)
    return MessageResponse(message="Tema eliminado de la agenda.")
