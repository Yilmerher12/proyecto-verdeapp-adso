"""
Módulo: models/auditoria_contenido.py
Descripción: Las lecciones que el Reciclador marcó en «¿Qué falló?» (issue #962).
¿Impacto? Una auditoría sin filas aquí pide repasar toda su categoría.
"""
from sqlalchemy import Column, ForeignKey, Table
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base

auditoria_contenidos = Table(
    "auditoria_contenidos",
    Base.metadata,
    Column(
        "id_auditoria",
        UUID(as_uuid=True),
        ForeignKey("auditorias_conjunto.id_auditoria", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "id_contenido",
        UUID(as_uuid=True),
        ForeignKey("contenido_educativo.id_contenido", ondelete="CASCADE"),
        primary_key=True,
    ),
)
