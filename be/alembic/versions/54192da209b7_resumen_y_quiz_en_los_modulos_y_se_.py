"""resumen y quiz en los modulos y se quita la portada

¿Qué? Agrega contenido_educativo.resumen y .preguntas y elimina .url_imagen.
¿Para qué? Issue #960: «En resumen», quiz por módulo y sin imagen de portada.
¿Impacto? DESTRUCTIVA para url_imagen: las rutas de portada guardadas se pierden. El texto de las
          lecciones no se toca.

Revision ID: 54192da209b7
Revises: 91ba7ef6dd6a
Create Date: 2026-12-28 14:45:18.148060

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# ¿Qué? Identificadores que Alembic usa para construir el grafo de migraciones.
# ¿Para qué? down_revision apunta a la migración anterior; None indica que es la raíz.
# ¿Impacto? Alterar estos valores rompe el historial y puede causar errores al migrar.
revision: str = '54192da209b7'
down_revision: Union[str, Sequence[str], None] = '91ba7ef6dd6a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "contenido_educativo",
        sa.Column("resumen", postgresql.ARRAY(sa.String(length=200)), server_default=sa.text("'{}'"), nullable=False),
    )
    op.add_column(
        "contenido_educativo",
        sa.Column("preguntas", postgresql.JSONB(astext_type=sa.Text()), server_default=sa.text("'[]'"), nullable=False),
    )
    op.drop_column("contenido_educativo", "url_imagen")


def downgrade() -> None:
    op.add_column("contenido_educativo", sa.Column("url_imagen", sa.String(length=500), nullable=True))
    op.drop_column("contenido_educativo", "preguntas")
    op.drop_column("contenido_educativo", "resumen")
