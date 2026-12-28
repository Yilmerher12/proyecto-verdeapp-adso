"""categorias educativas enlazadas por id

Crea la tabla categorias_educativas y cambia el texto de la categoría en `contenido_educativo`
(modulo_categoria) y en `auditorias_conjunto` (tema_educativo) por un id_categoria (issue #959).
Los nombres que ya existen en la base se convierten en categorías: no se pierde ningún dato.

Revision ID: 74b2a6f794dd
Revises: d8b2d46438f6
"""
import uuid
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = '74b2a6f794dd'
down_revision: Union[str, Sequence[str], None] = "d8b2d46438f6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Foto de lo que hasta hoy estaba escrito en el código: (frase, orden, auditable, nombre corto).
CONOCIDAS = {
    "Separación en la fuente y código de colores": ("Qué va en cada bolsa y a qué hora sacarla", 1, True, "Separación por colores de bolsa"),
    "Tipos de residuos y su preparación": ("Cómo dejar el papel, el plástico y el vidrio para que se reciclen", 2, True, "Cómo preparar el material"),
    "Economía circular y aprovechamiento": ("Qué pasa con tu bolsa blanca y quién la recoge", 3, False, "Por qué es importante reciclar"),
    "Marco distrital y consumo responsable": ("Menos basura en casa y los 10 mandamientos de cero desechos", 4, True, "Cantidad de basura generada"),
    "Puntos limpios y Ecopuntos": ("Dónde llevar muebles, colchones y escombros", 5, True, "Objetos grandes (muebles, colchones)"),
    "Residuos de construcción y demolición": ("Qué hacer con los escombros de una obra o remodelación", 6, True, "Escombros de obra o remodelación"),
    "Residuos peligrosos del hogar": ("Pilas, bombillas, medicamentos, aceite y más", 7, True, "Peligrosos mezclados con las bolsas"),
    "Aparatos, llantas y baterías": ("Qué hacer con computadores, neveras, baterías y llantas", 8, False, None),
}

# (tabla, columna de texto que desaparece)
ENLAZADAS = [("contenido_educativo", "modulo_categoria"), ("auditorias_conjunto", "tema_educativo")]


def upgrade() -> None:
    categorias = op.create_table(
        "categorias_educativas",
        sa.Column("id_categoria", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nombre", sa.String(255), nullable=False, unique=True),
        sa.Column("frase", sa.String(255), nullable=False),
        sa.Column("url_portada", sa.String(500), nullable=True),
        sa.Column("orden", sa.Integer(), nullable=False),
        sa.Column("auditable", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("nombre_corto", sa.String(255), nullable=True),
    )

    nombres = sorted(
        op.get_bind()
        .execute(sa.text("SELECT modulo_categoria FROM contenido_educativo UNION SELECT tema_educativo FROM auditorias_conjunto"))
        .scalars()
        .all()
    )
    filas = []
    otras = len(CONOCIDAS)
    for nombre in nombres:
        if nombre in CONOCIDAS:
            frase, orden, auditable, nombre_corto = CONOCIDAS[nombre]
        else:
            otras += 1
            frase, orden, auditable, nombre_corto = nombre, otras, True, None
        filas.append(
            {
                "id_categoria": uuid.uuid4(),
                "nombre": nombre,
                "frase": frase,
                "orden": orden,
                "auditable": auditable,
                "nombre_corto": nombre_corto,
            }
        )
    if filas:
        op.bulk_insert(categorias, filas)

    for tabla, columna in ENLAZADAS:
        op.add_column(tabla, sa.Column("id_categoria", postgresql.UUID(as_uuid=True), nullable=True))
        op.execute(
            f"UPDATE {tabla} t SET id_categoria = c.id_categoria FROM categorias_educativas c WHERE c.nombre = t.{columna}"
        )
        op.alter_column(tabla, "id_categoria", nullable=False)
        op.create_foreign_key(
            f"fk_{tabla}_categoria", tabla, "categorias_educativas", ["id_categoria"], ["id_categoria"], ondelete="RESTRICT"
        )
        op.create_index(f"ix_{tabla}_id_categoria", tabla, ["id_categoria"])
        op.drop_column(tabla, columna)


def downgrade() -> None:
    for tabla, columna in ENLAZADAS:
        op.add_column(tabla, sa.Column(columna, sa.String(255), nullable=True))
        op.execute(
            f"UPDATE {tabla} t SET {columna} = c.nombre FROM categorias_educativas c WHERE c.id_categoria = t.id_categoria"
        )
        op.alter_column(tabla, columna, nullable=False)
        op.drop_column(tabla, "id_categoria")  # se lleva la llave foránea y el índice
    op.drop_table("categorias_educativas")
