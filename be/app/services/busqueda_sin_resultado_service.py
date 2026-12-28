"""
Módulo: services/busqueda_sin_resultado_service.py
Descripción: Registrar, listar, asignar y descartar las búsquedas sin resultado (issue #961).
"""

from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import false, func
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models.busqueda_sin_resultado import BusquedaSinResultado
from app.models.contenido_educativo import ContenidoEducativo


def registrar(db: Session, palabra: str) -> None:
    # ¿Para qué? Una sola instrucción: dos residentes buscando lo mismo a la vez no chocan.
    db.execute(
        insert(BusquedaSinResultado)
        .values(palabra=palabra)
        .on_conflict_do_update(
            index_elements=[BusquedaSinResultado.palabra],
            set_={"veces": BusquedaSinResultado.veces + 1, "ultima_vez": func.now()},
        )
    )
    db.commit()


def listar(db: Session, limit: int, offset: int) -> tuple[list[BusquedaSinResultado], int]:
    consulta = db.query(BusquedaSinResultado).filter(BusquedaSinResultado.descartada == false())
    orden = (BusquedaSinResultado.veces.desc(), BusquedaSinResultado.ultima_vez.desc())
    return consulta.order_by(*orden).offset(offset).limit(limit).all(), consulta.count()


def _buscar(db: Session, id_busqueda: UUID) -> BusquedaSinResultado:
    busqueda = db.get(BusquedaSinResultado, id_busqueda)
    if busqueda is None or busqueda.descartada:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Esa búsqueda ya no está en la lista.")
    return busqueda


def asignar(db: Session, id_busqueda: UUID, id_contenido: UUID) -> None:
    busqueda = _buscar(db, id_busqueda)
    modulo = db.get(ContenidoEducativo, id_contenido)
    if modulo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ese módulo ya no existe.")
    if busqueda.palabra not in modulo.palabras_clave:
        modulo.palabras_clave = [*modulo.palabras_clave, busqueda.palabra]
    db.delete(busqueda)
    db.commit()


def descartar(db: Session, id_busqueda: UUID) -> None:
    _buscar(db, id_busqueda).descartada = True
    db.commit()
