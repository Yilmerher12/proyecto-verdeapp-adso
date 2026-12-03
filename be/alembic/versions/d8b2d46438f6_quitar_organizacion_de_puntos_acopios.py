"""quitar organizacion de puntos_acopios

¿Qué? Borra la columna organizacion de puntos_acopios.
¿Para qué? La UAESP aclaró (oficio 20265000367901, 1 de diciembre de 2026) que esa columna no es
          un dato oficial del Inventario 698: la agregó por error al cruzar correos. El Excel
          corregido ya no la trae y el nombre oficial de cada ECA ya incluye la organización.
          Issue #757.
¿Impacto? Destructiva para el dato de esa columna, que no era oficial y no se usa en ninguna
          pantalla. El downgrade la vuelve a crear vacía (NULL); los datos viejos no se recuperan.
          Una base sembrada con el inventario anterior (799 filas) sigue necesitando reiniciarse
          para quedar igual al inventario nuevo (798 filas): esta migración solo cambia la estructura.

Revision ID: d8b2d46438f6
Revises: 7cd0f55e4060
Create Date: 2026-12-03 11:14:08.383145

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# ¿Qué? Identificadores que Alembic usa para construir el grafo de migraciones.
# ¿Para qué? down_revision apunta a la migración anterior; None indica que es la raíz.
# ¿Impacto? Alterar estos valores rompe el historial y puede causar errores al migrar.
revision: str = 'd8b2d46438f6'
down_revision: Union[str, Sequence[str], None] = '7cd0f55e4060'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_column('puntos_acopios', 'organizacion')


def downgrade() -> None:
    op.add_column('puntos_acopios', sa.Column('organizacion', sa.String(length=300), nullable=True))
