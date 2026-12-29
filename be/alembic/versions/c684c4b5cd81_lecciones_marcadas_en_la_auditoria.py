"""lecciones marcadas en la auditoria

¿Qué? Crea auditoria_contenidos: las lecciones marcadas en «¿Qué falló?» (issue #962).
¿Para qué? Que el repaso del Residente apunte solo a lo que salió mal.
¿Impacto? Solo agrega una tabla vacía; se puede deshacer sin tocar datos existentes.

Revision ID: c684c4b5cd81
Revises: 54192da209b7
Create Date: 2026-12-28 21:06:23.881216

"""
from typing import Sequence, Union



# ¿Qué? Identificadores que Alembic usa para construir el grafo de migraciones.
# ¿Para qué? down_revision apunta a la migración anterior; None indica que es la raíz.
# ¿Impacto? Alterar estos valores rompe el historial y puede causar errores al migrar.
import sqlalchemy as sa
from alembic import op

revision: str = 'c684c4b5cd81'
down_revision: Union[str, Sequence[str], None] = '54192da209b7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Las lecciones que el Reciclador marcó en «¿Qué falló?». Sin filas: se repasa toda la categoría.
    op.create_table(
        "auditoria_contenidos",
        sa.Column("id_auditoria", sa.UUID(), sa.ForeignKey("auditorias_conjunto.id_auditoria", ondelete="CASCADE"), primary_key=True),
        sa.Column("id_contenido", sa.UUID(), sa.ForeignKey("contenido_educativo.id_contenido", ondelete="CASCADE"), primary_key=True),
    )


def downgrade() -> None:
    op.drop_table("auditoria_contenidos")
