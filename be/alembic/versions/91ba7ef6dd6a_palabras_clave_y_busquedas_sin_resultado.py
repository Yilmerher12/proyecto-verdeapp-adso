"""palabras clave y busquedas sin resultado

¿Qué? Agrega `contenido_educativo.palabras_clave` y la tabla `busquedas_sin_resultado` (issue #961).
¿Para qué? Guardar lo que el Residente busca sin encontrar y las palabras que el administrador asigna a un módulo.
¿Impacto? No toca datos: los módulos existentes quedan sin palabras clave. Se puede revertir (se pierden ambas cosas).

Revision ID: 91ba7ef6dd6a
Revises: 74b2a6f794dd
Create Date: 2026-12-28 12:32:10.712202

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# ¿Qué? Identificadores que Alembic usa para construir el grafo de migraciones.
# ¿Para qué? down_revision apunta a la migración anterior; None indica que es la raíz.
# ¿Impacto? Alterar estos valores rompe el historial y puede causar errores al migrar.
revision: str = '91ba7ef6dd6a'
down_revision: Union[str, Sequence[str], None] = '74b2a6f794dd'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Crea la columna y la tabla nuevas."""
    op.create_table(
        "busquedas_sin_resultado",
        sa.Column("id_busqueda", sa.UUID(), nullable=False),
        sa.Column("palabra", sa.String(length=60), nullable=False),
        sa.Column("veces", sa.Integer(), server_default=sa.text("1"), nullable=False),
        sa.Column("descartada", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("ultima_vez", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id_busqueda"),
        sa.UniqueConstraint("palabra"),
    )
    op.add_column(
        "contenido_educativo",
        sa.Column("palabras_clave", postgresql.ARRAY(sa.String(length=60)), server_default=sa.text("'{}'"), nullable=False),
    )


def downgrade() -> None:
    """Elimina la columna y la tabla (se pierden las palabras guardadas)."""
    op.drop_column("contenido_educativo", "palabras_clave")
    op.drop_table("busquedas_sin_resultado")
