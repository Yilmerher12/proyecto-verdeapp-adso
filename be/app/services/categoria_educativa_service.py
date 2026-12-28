"""
Módulo: services/categoria_educativa_service.py
Descripción: Lógica de las categorías del contenido educativo (issue #959).
"""
import unicodedata
from urllib.parse import quote
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.auditoria_conjunto import AuditoriaConjunto
from app.models.categoria_educativa import CategoriaEducativa
from app.models.contenido_educativo import ContenidoEducativo
from app.schemas.categoria_educativa import CategoriaEducativaEntrada, CategoriaEducativaResponse

NOMBRE_REPETIDO = "Ya existe una categoría con ese nombre."


def _normalizar(nombre: str) -> str:
    """Sin mayúsculas, tildes ni espacios de más: «Pilas» y «pílas » son la misma categoría."""
    sin_tildes = "".join(c for c in unicodedata.normalize("NFD", nombre) if not unicodedata.combining(c))
    return " ".join(sin_tildes.lower().split())


def _verificar_nombre_libre(db: Session, nombre: str, excepto: UUID | None = None) -> None:
    buscado = _normalizar(nombre)
    for id_categoria, otro in db.execute(select(CategoriaEducativa.id_categoria, CategoriaEducativa.nombre)):
        if id_categoria != excepto and _normalizar(otro) == buscado:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=NOMBRE_REPETIDO)


def _siguiente_orden(db: Session) -> int:
    return (db.scalar(select(func.max(CategoriaEducativa.orden))) or 0) + 1


def obtener_o_404(db: Session, id_categoria: UUID) -> CategoriaEducativa:
    categoria = db.get(CategoriaEducativa, id_categoria)
    if not categoria:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No se encontró esa categoría.")
    return categoria


def obtener_o_crear_por_nombre(db: Session, nombre: str) -> CategoriaEducativa:
    """Para las cargas de datos (seed_demo): la categoría con ese nombre exacto, o una nueva al final."""
    categoria = db.scalar(select(CategoriaEducativa).where(CategoriaEducativa.nombre == nombre))
    if categoria is None:
        categoria = CategoriaEducativa(nombre=nombre, frase=nombre, orden=_siguiente_orden(db))
        db.add(categoria)
        db.flush()
    return categoria


def _a_response(categoria: CategoriaEducativa, total_modulos: int, total_auditorias: int) -> CategoriaEducativaResponse:
    respuesta = CategoriaEducativaResponse.model_validate(categoria)
    respuesta.total_modulos = total_modulos
    respuesta.puede_eliminarse = not (total_modulos or total_auditorias)
    return respuesta


def _contar(db: Session, modelo, id_categoria: UUID) -> int:
    return db.scalar(select(func.count()).select_from(modelo).where(modelo.id_categoria == id_categoria)) or 0


def respuesta_de(db: Session, categoria: CategoriaEducativa) -> CategoriaEducativaResponse:
    return _a_response(
        categoria,
        _contar(db, ContenidoEducativo, categoria.id_categoria),
        _contar(db, AuditoriaConjunto, categoria.id_categoria),
    )


def listar(db: Session) -> list[CategoriaEducativaResponse]:
    def por_categoria(modelo) -> dict:
        return dict(db.execute(select(modelo.id_categoria, func.count()).group_by(modelo.id_categoria)).all())

    modulos, auditorias = por_categoria(ContenidoEducativo), por_categoria(AuditoriaConjunto)
    categorias = db.scalars(select(CategoriaEducativa).order_by(CategoriaEducativa.orden, CategoriaEducativa.nombre))
    return [_a_response(c, modulos.get(c.id_categoria, 0), auditorias.get(c.id_categoria, 0)) for c in categorias]


def _guardar(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError:  # dos administradores guardando el mismo nombre a la vez
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=NOMBRE_REPETIDO) from None


def crear(db: Session, data: CategoriaEducativaEntrada) -> CategoriaEducativa:
    _verificar_nombre_libre(db, data.nombre)
    categoria = CategoriaEducativa(**data.model_dump(), orden=_siguiente_orden(db))
    db.add(categoria)
    _guardar(db)
    return categoria


def editar(db: Session, id_categoria: UUID, data: CategoriaEducativaEntrada) -> CategoriaEducativa:
    categoria = obtener_o_404(db, id_categoria)
    _verificar_nombre_libre(db, data.nombre, excepto=id_categoria)
    if data.nombre != categoria.nombre:
        _actualizar_enlaces_en_las_lecciones(db, categoria.nombre, data.nombre)
    categoria.nombre, categoria.frase, categoria.url_portada = data.nombre, data.frase, data.url_portada
    _guardar(db)
    return categoria


def _actualizar_enlaces_en_las_lecciones(db: Session, anterior: str, nuevo: str) -> None:
    """¿Qué? El texto de una lección puede enlazar a otra categoría: (/catalogo-educativo/Nombre%20codificado).
    ¿Para qué? Es el único lugar que todavía guarda el nombre; sin esto el enlace llevaría a una página vacía."""

    def enlace(nombre: str) -> str:
        return f"(/catalogo-educativo/{quote(nombre)})"

    db.execute(
        update(ContenidoEducativo)
        .where(ContenidoEducativo.cuerpo_texto.contains(enlace(anterior), autoescape=True))
        .values(cuerpo_texto=func.replace(ContenidoEducativo.cuerpo_texto, enlace(anterior), enlace(nuevo)))
    )


def eliminar(db: Session, id_categoria: UUID) -> None:
    categoria = obtener_o_404(db, id_categoria)
    if not respuesta_de(db, categoria).puede_eliminarse:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Solo se puede eliminar una categoría sin módulos ni auditorías.",
        )
    db.delete(categoria)
    db.commit()
