"""
Módulo: tests/test_puntos_acopio_restricciones_bd.py
Descripción: pruebas de integración de la tabla `puntos_acopios` contra PostgreSQL real.

¿Qué? Cada restricción de la tabla (longitud máxima, campos obligatorios, valor único y llave
      foránea) se documenta con una prueba que le pide a la base de datos real que la haga
      cumplir, y una prueba comprueba el orden de la consulta `listar_todos`.
¿Para qué? Semana 6 del bootcamp de testing (integración con BD real, capa BD). Un doble de la
          sesión no tiene longitudes máximas, ni restricciones, ni un ORDER BY de verdad: solo la
          base de datos real las tiene.
¿Impacto? Si alguien quita una restricción de la migración o el ORDER BY de la consulta, una de
          estas pruebas falla.

Limpieza entre pruebas: la fixture `db` (conftest.py) abre una transacción por prueba y la
deshace al terminar (rollback), así que ninguna prueba deja datos y ninguna usa ids de otra.
"""

import pytest
from sqlalchemy.exc import DataError, IntegrityError
from sqlalchemy.orm import Session

from app.models.localidad import Localidad
from app.models.punto_acopio import PuntoAcopio
from app.services.puntos_acopio_service import listar_todos


def _punto(localidad: Localidad, **columnas) -> PuntoAcopio:
    """Un punto válido con los datos mínimos; `columnas` sobrescribe lo que se quiera probar."""
    datos = {"id_localidad": localidad.id_localidad, "nombre": "ECA", "direccion": "Calle 1 # 1-1"}
    datos.update(columnas)
    return PuntoAcopio(**datos)


@pytest.mark.parametrize(
    ("columna", "maximo"),
    [("nombre", 200), ("direccion", 255), ("telefono_contacto", 15)],
)
def test_should_accept_the_maximum_length_and_reject_one_more_character(
    db: Session, localidad_test: Localidad, columna: str, maximo: int
):
    # Arrange: un texto justo en el máximo y otro con un carácter de más.
    justo = _punto(localidad_test, **{columna: "x" * maximo})
    de_mas = _punto(localidad_test, **{columna: "x" * (maximo + 1)})

    # Act + Assert: el máximo se guarda.
    db.add(justo)
    db.flush()
    assert db.get(PuntoAcopio, justo.id_punto_acopio) is not None

    # ¿Qué? Un carácter más lo rechaza PostgreSQL con un error (value too long).
    # ¿Para qué? Con una BD real el texto no se recorta en silencio: la operación falla.
    # ¿Impacto? MySQL en modo estricto también falla, pero en modo no estricto recorta el texto
    #           y guarda una versión cortada sin avisar.
    db.add(de_mas)
    with pytest.raises(DataError):
        db.flush()
    db.rollback()


@pytest.mark.parametrize("columna_obligatoria", ["nombre", "direccion"])
def test_should_reject_a_point_without_its_required_columns(
    db: Session, localidad_test: Localidad, columna_obligatoria: str
):
    # Arrange: un punto al que le falta una columna NOT NULL.
    punto = _punto(localidad_test, **{columna_obligatoria: None})

    # Act
    db.add(punto)

    # Assert
    with pytest.raises(IntegrityError):
        db.flush()
    db.rollback()


def test_should_reject_a_repeated_resolution_number_but_accept_several_empty_ones(
    db: Session, localidad_test: Localidad
):
    # Arrange: dos puntos sin número de resolución (NULL) conviven sin problema.
    db.add_all([_punto(localidad_test, nombre="Sin número 1"), _punto(localidad_test, nombre="Sin número 2")])
    db.flush()

    # Act: el primer número se guarda.
    db.add(_punto(localidad_test, nombre="Con número", numero_resolucion="RES-0001"))
    db.flush()

    # Assert: repetir el mismo número lo rechaza la restricción UNIQUE.
    db.add(_punto(localidad_test, nombre="Repetido", numero_resolucion="RES-0001"))
    with pytest.raises(IntegrityError):
        db.flush()
    db.rollback()


def test_should_reject_a_point_whose_locality_does_not_exist(db: Session):
    # Arrange: un id de localidad que ninguna fila tiene.
    punto = PuntoAcopio(id_localidad=999999, nombre="ECA huérfana", direccion="Calle 1 # 1-1")

    # Act
    db.add(punto)

    # Assert: la llave foránea impide guardar un punto sin localidad real.
    with pytest.raises(IntegrityError):
        db.flush()
    db.rollback()


def test_should_list_points_ordered_by_locality_name_then_point_name(db: Session, localidad_test: Localidad):
    # Arrange
    # ¿Qué? Se insertan en un orden distinto al esperado: Usaquén primero y Bosa al final.
    # ¿Para qué? Sin ORDER BY, PostgreSQL devuelve las filas en el orden en que las guardó, y
    #           el orden "bueno" solo saldría por casualidad.
    bosa = Localidad(nombre_localidad="Bosa")
    db.add(bosa)
    db.flush()
    db.add_all(
        [
            _punto(localidad_test, nombre="B punto"),
            _punto(localidad_test, nombre="A punto"),
            _punto(bosa, nombre="Z punto"),
        ]
    )
    db.flush()

    # Act
    items, total = listar_todos(db, limit=10, offset=0)

    # Assert: primero la localidad Bosa, luego Usaquén, y dentro de cada una por nombre.
    assert total == 3
    assert [(p["nombre_localidad"], p["nombre"]) for p in items] == [
        ("Bosa", "Z punto"),
        ("Usaquén", "A punto"),
        ("Usaquén", "B punto"),
    ]
