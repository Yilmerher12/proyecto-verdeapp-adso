"""
Módulo: models/busqueda_sin_resultado.py
Descripción: Palabras que se buscaron en «Aprende a reciclar» y no encontraron ninguna lección (issue #961).
¿Para qué? El Administrador del Sistema las ve y decide si las asigna a una lección o las descarta.
¿Impacto? No guarda quién buscó: solo la palabra, cuántas veces y cuándo fue la última.
"""

from sqlalchemy import Boolean, Column, DateTime, Integer, String, false, func, text
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base
from app.utils.ids import generar_uuid4


class BusquedaSinResultado(Base):
    __tablename__ = "busquedas_sin_resultado"

    id_busqueda = Column(UUID(as_uuid=True), primary_key=True, default=generar_uuid4)
    palabra = Column(String(60), nullable=False, unique=True)
    veces = Column(Integer, nullable=False, default=1, server_default=text("1"))
    # ¿Qué? Una descartada se queda en la tabla para que no vuelva a aparecer si la escriben otra vez.
    descartada = Column(Boolean, nullable=False, default=False, server_default=false())
    ultima_vez = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
