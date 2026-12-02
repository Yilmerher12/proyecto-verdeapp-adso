"""
Módulo: routers/geography.py
Descripción: Endpoints optimizados para el llenado dinámico de formularios geográficos.
"""


from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session
from sqlalchemy import select
from typing import List, Optional
from app.dependencies import get_current_user, get_db, require_role
from app.utils.limiter import limiter
from app.models.administrador_conjunto_asignacion import AdministradorConjuntoAsignacion
from app.models.localidad import Localidad
from app.models.conjunto_residencial import ConjuntoResidencial
from app.models.rol import RolId
from app.models.usuario import Usuario
from app.schemas.desvinculacion import ConjuntoSinAdministradorResponse
from app.schemas.geography import LocalidadResponse, ConjuntoResponse, ConjuntoVerificadoResponse

router = APIRouter(
    prefix="/api/v1/geography",
    tags=["geography"],
)

# ¿Qué? Tope máximo de resultados por consulta de conjuntos.
# ¿Para qué? Bogotá tiene localidades con miles de conjuntos reales
#           registrados — sin este límite, un combobox de búsqueda podría
#           recibir toda la lista de una sola vez.
MAX_LIMIT_CONJUNTOS = 50

# ¿Qué? Issue #403 (CN-063): largo máximo del texto de búsqueda de conjuntos.
# ¿Para qué? Es el largo de la columna nombre_conjunto: un texto más largo no puede
#           coincidir con ningún nombre, y sin tope alguien podía mandar un
#           `search` de un millón de caracteres para que la base de datos lo procese.
# ¿Impacto? Un texto más largo responde 422. Nadie escribe 255 caracteres en el buscador.
MAX_LENGTH_BUSQUEDA = 255


@router.get(
    "/localidades",
    response_model=List[LocalidadResponse],
    status_code=status.HTTP_200_OK,
    summary="Obtener todas las localidades de Bogotá"
)
def get_localidades(db: Session = Depends(get_db)):
    """Retorna las localidades ordenadas alfabéticamente para el primer Select."""
    stmt = select(Localidad).order_by(Localidad.nombre_localidad)
    return db.execute(stmt).scalars().all()


@router.get("/conjuntos/todos", response_model=List[ConjuntoVerificadoResponse])
def listar_todos_los_conjuntos_verificados(
    search: Optional[str] = Query(
        None, max_length=MAX_LENGTH_BUSQUEDA, description="Filtra por nombre de conjunto (contiene, sin distinguir mayúsculas)"
    ),
    id_localidad: Optional[int] = Query(None, description="Filtra por localidad, antes de buscar por nombre"),
    limit: int = Query(20, ge=1, le=MAX_LIMIT_CONJUNTOS),
    # ¿Qué? Issue #403 (CN-063): solo el Admin Sistema. Antes era público.
    # ¿Para qué? Lo llaman 4 pantallas del Admin Sistema (su panel, invitar administradores,
    #           novedades y contenido educativo); el registro usa /conjuntos/{id_localidad}.
    # ¿Impacto? Sin sesión responde 401 y con otro rol 403.
    _admin: Usuario = Depends(require_role(RolId.ADMIN_SISTEMA, "Solo el Administrador del Sistema puede ver todos los conjuntos.")),
    db: Session = Depends(get_db),
):
    """
    Devuelve conjuntos marcados como verificado=True, opcionalmente
    filtrados por localidad y/o por nombre, siempre acotados a `limit`
    resultados.

    ¿Qué cambió? Antes solo se podía buscar por nombre — con miles de
    conjuntos reales en localidades como Usaquén, el Admin del Sistema
    tenía que escribir el nombre exacto de memoria para encontrar el
    conjunto que quería invitar. Ahora el formulario
    (InvitarAdminConjuntoForm) puede acotar primero por localidad, igual
    que ya hace el formulario público de registro.
    """
    stmt = (
        select(
            ConjuntoResidencial.id_conjunto_residencial,
            ConjuntoResidencial.nombre_conjunto,
            Localidad.nombre_localidad,
        )
        .join(Localidad, ConjuntoResidencial.id_localidad == Localidad.id_localidad)
        .where(ConjuntoResidencial.verificado.is_(True))
    )
    if id_localidad:
        stmt = stmt.where(ConjuntoResidencial.id_localidad == id_localidad)
    if search:
        stmt = stmt.where(ConjuntoResidencial.nombre_conjunto.ilike(f"%{search}%"))
    stmt = stmt.order_by(Localidad.nombre_localidad, ConjuntoResidencial.nombre_conjunto).limit(limit)
    resultados = db.execute(stmt).all()

    return [
        {
            "id_conjunto_residencial": fila.id_conjunto_residencial,
            "nombre_conjunto": fila.nombre_conjunto,
            "nombre_localidad": fila.nombre_localidad,
        }
        for fila in resultados
    ]


@router.get(
    "/conjuntos/sin-administrador",
    response_model=List[ConjuntoSinAdministradorResponse],
    summary="Conjuntos verificados que hoy no tienen ningún administrador activo",
)
def listar_conjuntos_sin_administrador(
    search: Optional[str] = Query(
        None, max_length=MAX_LENGTH_BUSQUEDA, description="Filtra por nombre de conjunto (contiene, sin distinguir mayúsculas)"
    ),
    id_localidad: Optional[int] = Query(None, description="Filtra por localidad, antes de buscar por nombre"),
    limit: int = Query(20, ge=1, le=MAX_LIMIT_CONJUNTOS),
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    ¿Qué? RQF-016 / HU-024 (CA-024.2): de uso exclusivo del Administrador
          del Sistema, para elegir a qué conjunto asignar un Administrador
          de Conjunto adicional.
    ¿Para qué? Solo debe poder elegir conjuntos que no tengan ya un
              administrador activo (RN-003). `search` + `limit` acotan el
              resultado para que el combobox de AsignarConjuntoAdicionalForm
              no reciba miles de conjuntos de una sola vez. `id_localidad`
              es el mismo filtro que ya tiene /conjuntos/todos — antes este
              endpoint no lo tenía, así que había que buscar a mano entre
              miles de conjuntos reales sin poder acotar por localidad.
    """
    if current_user.id_rol != RolId.ADMIN_SISTEMA:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo un Administrador del Sistema puede ver esta lista.",
        )

    ids_con_administrador_activo = select(AdministradorConjuntoAsignacion.id_conjunto_residencial).where(
        AdministradorConjuntoAsignacion.fecha_desvinculacion.is_(None)
    )

    stmt = (
        select(
            ConjuntoResidencial.id_conjunto_residencial,
            ConjuntoResidencial.nombre_conjunto,
            Localidad.nombre_localidad,
        )
        .join(Localidad, ConjuntoResidencial.id_localidad == Localidad.id_localidad)
        .where(
            ConjuntoResidencial.verificado.is_(True),
            ConjuntoResidencial.id_conjunto_residencial.not_in(ids_con_administrador_activo),
        )
    )
    if id_localidad:
        stmt = stmt.where(ConjuntoResidencial.id_localidad == id_localidad)
    if search:
        stmt = stmt.where(ConjuntoResidencial.nombre_conjunto.ilike(f"%{search}%"))
    stmt = stmt.order_by(Localidad.nombre_localidad, ConjuntoResidencial.nombre_conjunto).limit(limit)
    resultados = db.execute(stmt).all()

    return [
        {
            "id_conjunto_residencial": fila.id_conjunto_residencial,
            "nombre_conjunto": fila.nombre_conjunto,
            "nombre_localidad": fila.nombre_localidad,
        }
        for fila in resultados
    ]


@router.get(
    "/conjuntos/{id_localidad}",
    response_model=List[ConjuntoResponse],
    status_code=status.HTTP_200_OK,
    summary="Obtener conjuntos residenciales VERIFICADOS, filtrados por localidad"
)
# ¿Qué? Issue #403 (CN-063): máximo 120 peticiones por minuto por IP.
# ¿Para qué? Es público (el registro lo necesita antes de que la persona tenga cuenta): sin
#           tope, un programa podía llamarlo miles de veces y saturar la base de datos.
# ¿Impacto? El buscador del registro espera unos instantes entre teclas, así que una persona
#           nunca llega a 120. Cuenta por IP: 120 deja que varias personas del mismo salón o
#           red se registren a la vez. `request` lo exige slowapi.
@limiter.limit("120/minute")
def get_conjuntos_por_localidad(
    request: Request,
    id_localidad: int,
    search: Optional[str] = Query(
        None, max_length=MAX_LENGTH_BUSQUEDA, description="Filtra por nombre de conjunto (contiene, sin distinguir mayúsculas)"
    ),
    limit: int = Query(20, ge=1, le=MAX_LIMIT_CONJUNTOS),
    db: Session = Depends(get_db),
):
    """
    Retorna los conjuntos cuyo id_localidad coincida con el número enviado en
    la ruta, PERO solo los que ya fueron verificados por un Administrador
    del Sistema.

    ¿Qué cambió? Antes este endpoint devolvía TODOS los conjuntos de la
    localidad, sin importar si estaban verificados. Como este es el
    endpoint que usa el formulario de registro público (Residentes y
    Recicladores eligiendo su conjunto), eso permitía que alguien se
    registrara en un conjunto que un Administrador del Sistema todavía
    no había confirmado — contradiciendo la decisión de seguridad de que
    solo conjuntos verificados deben ser seleccionables públicamente.

    Ahora también acepta `search` + `limit`: localidades como Usaquén
    tienen miles de conjuntos reales registrados, así que el combobox de
    registro busca por nombre en vez de recibir el catálogo completo.

    ¿Impacto? Si un conjunto recién creado (verificado=False) no aparece
    en el selector de registro, es el comportamiento esperado: debe
    esperar a que un Administrador del Sistema lo verifique primero.
    """
    stmt = select(ConjuntoResidencial).where(
        ConjuntoResidencial.id_localidad == id_localidad,
        ConjuntoResidencial.verificado.is_(True),
    )
    if search:
        stmt = stmt.where(ConjuntoResidencial.nombre_conjunto.ilike(f"%{search}%"))
    stmt = stmt.order_by(ConjuntoResidencial.nombre_conjunto).limit(limit)
    return db.execute(stmt).scalars().all()
