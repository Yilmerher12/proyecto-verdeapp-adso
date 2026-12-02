"""
Módulo: routers/admin.py
Descripción: Endpoints exclusivos para el panel de administración.
Cumple con los Criterios 6 (Vistas SQL) y 7 (Procedimientos Almacenados).
"""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import select, text
from app.dependencies import get_db, require_role
from app.models.usuario import Usuario
from app.models.rol import RolId
from app.schemas.admin import (
    CambiarHabilitadoRequest,
    HabilitadoCambiadoResponse,
    ListadoAdministradoresConjuntoResponse,
    ListadoRecicladoresResponse,
    ListadoResidentesResponse,
    PerfilUsuarioAdminResponse,
)
from app.services import admin_usuarios_service
from app.utils.audit_log import log_accion_admin, redactar_correo

router = APIRouter(
    prefix="/api/v1/admin",
    tags=["admin"],
)

# ¿Qué? Límite máximo de filas por página, sin importar lo que pida el
#       cliente.
# ¿Para qué? Evitar que alguien pida limit=999999 y se traiga la tabla
#           completa de un golpe — justo el problema de escala que se
#           quería resolver con la paginación.
MAX_LIMIT = 100


# Estos endpoints muestran datos de todos los usuarios (correo, teléfono,
# dirección), así que solo el Administrador del Sistema puede verlos.
# ¿Qué? Issue #216 — antes esto era una función local que cada endpoint
#       llamaba a mano como primera línea; ahora es una dependencia de
#       FastAPI (ver require_role en app/dependencies.py), compartida con
#       otros 4 routers que tenían la misma verificación copiada.
_requiere_admin_sistema = require_role(
    RolId.ADMIN_SISTEMA, "Solo un Administrador del Sistema puede acceder a este recurso."
)


def _resolver_orden(
    order_by: Optional[str],
    order_dir: Optional[str],
    columnas_permitidas: dict[str, str],
    columna_por_defecto: str,
) -> tuple[str, str]:
    """
    ¿Qué? Valida order_by/order_dir contra una lista blanca de columnas antes
          de interpolarlos en el SQL.
    ¿Para qué? Postgres no permite pasar el nombre de una columna como
              parámetro ligado (:col) — solo valores. Armar el ORDER BY con
              f-string exige entonces controlar de antemano qué puede llegar
              ahí; cualquier order_by que no esté en la lista blanca se
              ignora y cae al orden por defecto, en vez de dejarlo pasar tal
              cual al SQL.
    ¿Impacto? Reutilizado por los 3 listados del panel de Admin del Sistema
              (Residentes, Recicladores, Administradores de Conjunto).
    """
    columna_sql = columnas_permitidas.get(order_by or "", columnas_permitidas[columna_por_defecto])
    direccion_sql = "DESC" if order_dir == "desc" else "ASC"
    return columna_sql, direccion_sql


@router.patch(
    "/usuarios/{correo_electronico}/habilitado",
    response_model=HabilitadoCambiadoResponse,
    summary="Activar o desactivar la cuenta de un usuario",
)
def cambiar_habilitado(
    correo_electronico: str,
    body: CambiarHabilitadoRequest,
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
):
    """
    ¿Qué? El profesor pidió que la vista de usuarios del Admin del Sistema
          permita HACER algo, no solo consultar. Esta es esa primera
          acción: activar/desactivar una cuenta.
    ¿Para qué? Usa el correo (no el id_usuario) como identificador porque
              las 3 vistas de usuarios (vista-residentes, sp-recicladores,
              administradores-conjunto) muestran el correo a propósito y
              nunca el id — así no hace falta cambiar ese diseño.
    ¿Impacto? Una cuenta desactivada pierde acceso de inmediato en la
              siguiente petición (ver dependencies.get_current_user), y no
              puede volver a iniciar sesión ni renovar su token mientras
              siga desactivada.
    """
    if correo_electronico == current_user.correo_electronico:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No puedes desactivar tu propia cuenta.",
        )

    usuario_objetivo = db.execute(
        select(Usuario).where(Usuario.correo_electronico == correo_electronico)
    ).scalar_one_or_none()
    if not usuario_objetivo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")

    admin_usuarios_service.cambiar_habilitado(db, usuario_objetivo, body.habilitado, body.motivo)
    # ¿Qué? Issue #376: sin el motivo — es texto libre y puede traer datos personales.
    log_accion_admin(
        current_user.correo_electronico,
        "usuario_habilitado" if body.habilitado else "usuario_deshabilitado",
        usuario=redactar_correo(correo_electronico),
    )
    return {
        "correo_electronico": correo_electronico,
        "habilitado": body.habilitado,
        "fecha_desactivacion": usuario_objetivo.fecha_desactivacion,
        "motivo_desactivacion": usuario_objetivo.motivo_desactivacion,
    }


@router.get(
    "/usuarios/{correo_electronico}",
    response_model=PerfilUsuarioAdminResponse,
    summary="Ver el perfil (solo lectura) de cualquier usuario",
)
def obtener_perfil_usuario(
    correo_electronico: str,
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
):
    """
    ¿Qué? Perfil de solo lectura de cualquier usuario, sin importar su rol.
    ¿Para qué? El Admin del Sistema abre el perfil desde una fila de su
              tabla de usuarios (panel lateral). Usa el correo como
              identificador por la misma razón que el PATCH de habilitado.
    ¿Impacto? No modifica nada. Nunca devuelve la contraseña ni tokens.
    """
    perfil = admin_usuarios_service.obtener_perfil_usuario(db, correo_electronico)
    if not perfil:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")
    return perfil


# ¿Qué? Columnas por las que se puede ordenar el listado de Residentes,
#       mapeadas al nombre real (entre comillas, tal como quedó definido en
#       la Vista SQL) — ver _resolver_orden.
COLUMNAS_ORDENABLES_RESIDENTES = {
    "correo": '"Correo"',
    "nombre": '"Nombre"',
    "conjunto": '"Conjunto"',
    "unidad": '"Bloque"',
    "estado": '"Habilitado"',
}


@router.get(
    "/vista-residentes",
    response_model=ListadoResidentesResponse,
    summary="Criterio 6: Listado mediante Vista SQL",
)
def obtener_vista_residentes(
    search: Optional[str] = Query(None, description="Busca por nombre, apellido o correo"),
    localidad_id: Optional[int] = Query(None),
    conjunto_id: Optional[UUID] = Query(None),
    habilitado: Optional[bool] = Query(None, description="true = solo activos, false = solo inactivos"),
    order_by: Optional[str] = Query(None, description="correo, nombre, conjunto, unidad o estado"),
    order_dir: Optional[str] = Query(None, description="asc o desc"),
    limit: int = Query(20, ge=1, le=MAX_LIMIT),
    offset: int = Query(0, ge=0),
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
):
    """Consulta la Vista SQL de Residentes (creada por Alembic, ver
    issue #217) sin mostrar IDs."""
    # ¿Qué? Armar el filtro dinámicamente.
    # ¿Para qué? Antes esto era un "SELECT * FROM vista" sin ningún WHERE — con
    #       miles de residentes, el Admin del Sistema no tenía forma de
    #       encontrar a alguien puntual sin scrollear todo.
    condiciones = []
    params: dict = {"limit": min(limit, MAX_LIMIT), "offset": offset}
    if search:
        condiciones.append('("Nombre" ILIKE :search OR "Apellido" ILIKE :search OR "Correo" ILIKE :search)')
        params["search"] = f"%{search}%"
    if localidad_id:
        condiciones.append('"id_localidad" = :localidad_id')
        params["localidad_id"] = localidad_id
    if conjunto_id:
        condiciones.append('"id_conjunto_residencial" = :conjunto_id')
        params["conjunto_id"] = str(conjunto_id)
    if habilitado is not None:
        condiciones.append('"Habilitado" = :habilitado')
        params["habilitado"] = habilitado
    where_sql = f"WHERE {' AND '.join(condiciones)}" if condiciones else ""

    total = db.execute(
        text(f'SELECT COUNT(*) FROM vista_directorio_residentes {where_sql}'), params
    ).scalar_one()

    columna_sql, direccion_sql = _resolver_orden(order_by, order_dir, COLUMNAS_ORDENABLES_RESIDENTES, "nombre")
    result = db.execute(
        text(
            f'SELECT * FROM vista_directorio_residentes {where_sql} '
            f'ORDER BY {columna_sql} {direccion_sql} LIMIT :limit OFFSET :offset'
        ),
        params,
    )
    return {"items": [dict(row._mapping) for row in result], "total": total}


# ¿Qué? A diferencia de las otras 2 listas (columnas_permitidas → columna
#       SQL real), aquí solo se valida que el valor esté en el conjunto —
#       el mapeo a la columna real vive DENTRO de la función (ver el CASE
#       del CREATE FUNCTION más abajo), porque el orden tiene que aplicarse
#       ahí, antes del LIMIT/OFFSET.
COLUMNAS_ORDENABLES_RECICLADORES = {"correo", "nombre", "asociacion", "estado"}


@router.get(
    "/sp-recicladores",
    response_model=ListadoRecicladoresResponse,
    summary="Criterio 7: Listado mediante Procedimiento Almacenado",
)
def obtener_sp_recicladores(
    search: Optional[str] = Query(None, description="Busca por nombre, apellido o correo"),
    localidad_id: Optional[int] = Query(None),
    conjunto_id: Optional[UUID] = Query(None, description="Filtra por conjunto autorizado activo"),
    habilitado: Optional[bool] = Query(None, description="true = solo activos, false = solo inactivos"),
    order_by: Optional[str] = Query(None, description="correo, nombre, asociacion o estado"),
    order_dir: Optional[str] = Query(None, description="asc o desc"),
    limit: int = Query(20, ge=1, le=MAX_LIMIT),
    offset: int = Query(0, ge=0),
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
):
    """Ejecuta el Procedimiento Almacenado (Función) de Recicladores
    (creado por Alembic, ver issue #217) sin mostrar IDs."""
    order_by_validado = order_by if order_by in COLUMNAS_ORDENABLES_RECICLADORES else "nombre"
    order_dir_validado = "desc" if order_dir == "desc" else "asc"

    params = {
        "search": search,
        "localidad_id": localidad_id,
        "conjunto_id": str(conjunto_id) if conjunto_id else None,
        "habilitado": habilitado,
        "order_by": order_by_validado,
        "order_dir": order_dir_validado,
        "limit": min(limit, MAX_LIMIT),
        "offset": offset,
    }

    # ¿Qué? El total no puede salir del mismo SELECT que ya trae LIMIT/OFFSET
    #       aplicados — se cuenta aparte, con el mismo filtro.
    total = db.execute(
        text("""
            SELECT COUNT(*) FROM recicladores rec
            JOIN usuarios u ON rec.id_usuario = u.id_usuario
            WHERE (:search IS NULL OR rec.nombre ILIKE '%' || :search || '%'
                   OR rec.apellidos ILIKE '%' || :search || '%'
                   OR u.correo_electronico ILIKE '%' || :search || '%')
              AND (:localidad_id IS NULL OR rec.localidad_id = :localidad_id)
              AND (CAST(:habilitado AS BOOLEAN) IS NULL OR u.habilitado = CAST(:habilitado AS BOOLEAN))
              AND (:conjunto_id IS NULL OR EXISTS (
                    SELECT 1 FROM recicladores_conjuntos rc2
                    WHERE rc2.id_reciclador = rec.id_reciclador
                      AND rc2.id_conjunto_residencial = CAST(:conjunto_id AS UUID)
                      AND rc2.fecha_revocacion IS NULL
                  ))
        """),
        params,
    ).scalar_one()

    # ¿Qué? Llamada con parámetros nombrados (p_x => :x) en vez de
    #       posicionales — con 8 parámetros ahora, uno posicional mal
    #       ordenado pasaría desapercibido (todos son TEXT/INT/UUID).
    result = db.execute(
        text(
            "SELECT * FROM sp_obtener_recicladores("
            "p_search => :search, p_localidad_id => :localidad_id, "
            "p_conjunto_id => CAST(:conjunto_id AS UUID), "
            "p_order_by => :order_by, p_order_dir => :order_dir, "
            "p_limit => :limit, p_offset => :offset, "
            "p_habilitado => CAST(:habilitado AS BOOLEAN))"
        ),
        params,
    )
    return {"items": [dict(row._mapping) for row in result], "total": total}


# ¿Qué? "Conjuntos" apunta al alias del SELECT (columna agregada con
#       STRING_AGG), no a una columna de tabla — Postgres permite usar el
#       alias en el ORDER BY porque este se resuelve después del SELECT.
COLUMNAS_ORDENABLES_ADMINS = {
    "correo": "u.correo_electronico",
    "nombre": "ac.nombre",
    "telefono": "ac.numero_telefonico",
    "conjuntos": '"Conjuntos"',
    "estado": "u.habilitado",
}


@router.get(
    "/administradores-conjunto",
    response_model=ListadoAdministradoresConjuntoResponse,
    summary="Listado de Administradores de Conjunto",
)
def obtener_administradores_conjunto(
    search: Optional[str] = Query(None, description="Busca por nombre, apellido o correo"),
    localidad_id: Optional[int] = Query(None, description="Filtra por localidad de alguno de sus conjuntos"),
    conjunto_id: Optional[UUID] = Query(None, description="Filtra por uno de sus conjuntos asignados"),
    habilitado: Optional[bool] = Query(None, description="true = solo activos, false = solo inactivos"),
    order_by: Optional[str] = Query(None, description="correo, nombre, telefono, conjuntos o estado"),
    order_dir: Optional[str] = Query(None, description="asc o desc"),
    limit: int = Query(20, ge=1, le=MAX_LIMIT),
    offset: int = Query(0, ge=0),
    current_user: Usuario = Depends(_requiere_admin_sistema),
    db: Session = Depends(get_db),
):
    """
    ¿Qué? Tercer listado del panel del Admin del Sistema — antes no existía
          ninguna forma de ver los Administradores de Conjunto ya creados.
    ¿Para qué? A diferencia de Residente/Reciclador, un Admin de Conjunto no
              tiene una única localidad propia — administra uno o varios
              conjuntos, cada uno en su propia localidad. Por eso el filtro
              de localidad aquí busca "administra AL MENOS un conjunto en
              esa localidad", no una columna directa.
    ¿Impacto? No usa Vista ni Procedimiento Almacenado a propósito — esos
              dos ya demuestran los Criterios 6 y 7 con Residente/Reciclador;
              repetir la misma técnica aquí no agrega nada nuevo.
    """
    params = {
        "search": f"%{search}%" if search else None,
        "localidad_id": localidad_id,
        "conjunto_id": str(conjunto_id) if conjunto_id else None,
        "habilitado": habilitado,
        "limit": min(limit, MAX_LIMIT),
        "offset": offset,
    }

    filtro_habilitado = """
        AND (CAST(:habilitado AS BOOLEAN) IS NULL OR u.habilitado = CAST(:habilitado AS BOOLEAN))
    """
    filtro_localidad = """
        AND (:localidad_id IS NULL OR EXISTS (
            SELECT 1 FROM administradores_conjuntos aca2
            JOIN conjuntos_residenciales cr2 ON cr2.id_conjunto_residencial = aca2.id_conjunto_residencial
            WHERE aca2.id_administrador = ac.id_administrador
              AND aca2.fecha_desvinculacion IS NULL
              AND cr2.id_localidad = :localidad_id
        ))
    """
    # ¿Qué? A diferencia de filtro_localidad (que necesita el JOIN a
    #       conjuntos_residenciales para llegar a la localidad), aquí
    #       :conjunto_id ya es el id del conjunto — compara directo contra
    #       administradores_conjuntos, sin unir nada más.
    filtro_conjunto = """
        AND (:conjunto_id IS NULL OR EXISTS (
            SELECT 1 FROM administradores_conjuntos aca3
            WHERE aca3.id_administrador = ac.id_administrador
              AND aca3.fecha_desvinculacion IS NULL
              AND aca3.id_conjunto_residencial = CAST(:conjunto_id AS UUID)
        ))
    """
    filtro_search = """
        AND (:search IS NULL OR ac.nombre ILIKE :search OR ac.apellidos ILIKE :search
             OR u.correo_electronico ILIKE :search)
    """

    columna_sql, direccion_sql = _resolver_orden(order_by, order_dir, COLUMNAS_ORDENABLES_ADMINS, "nombre")

    total = db.execute(
        text(f"""
            SELECT COUNT(*) FROM administradores_conjunto ac
            JOIN usuarios u ON u.id_usuario = ac.id_usuario
            WHERE 1=1 {filtro_search} {filtro_habilitado} {filtro_localidad} {filtro_conjunto}
        """),
        params,
    ).scalar_one()

    result = db.execute(
        text(f"""
            SELECT
                u.correo_electronico AS "Correo",
                ac.nombre AS "Nombre",
                ac.apellidos AS "Apellido",
                ac.numero_telefonico AS "Teléfono",
                u.habilitado AS "Habilitado",
                u.fecha_desactivacion AS "Fecha_Desactivacion",
                u.motivo_desactivacion AS "Motivo_Desactivacion",
                COALESCE(STRING_AGG(DISTINCT cr.nombre_conjunto, ', '), '—') AS "Conjuntos"
            FROM administradores_conjunto ac
            JOIN usuarios u ON u.id_usuario = ac.id_usuario
            LEFT JOIN administradores_conjuntos aca
                ON aca.id_administrador = ac.id_administrador AND aca.fecha_desvinculacion IS NULL
            LEFT JOIN conjuntos_residenciales cr
                ON cr.id_conjunto_residencial = aca.id_conjunto_residencial
            WHERE 1=1 {filtro_search} {filtro_habilitado} {filtro_localidad} {filtro_conjunto}
            GROUP BY u.correo_electronico, ac.nombre, ac.apellidos, ac.numero_telefonico, u.habilitado,
                     u.fecha_desactivacion, u.motivo_desactivacion
            ORDER BY {columna_sql} {direccion_sql}
            LIMIT :limit OFFSET :offset
        """),
        params,
    )
    return {"items": [dict(row._mapping) for row in result], "total": total}
