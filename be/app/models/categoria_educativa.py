"""
Módulo: models/categoria_educativa.py
Descripción: Categoría del contenido educativo (issue #959).
¿Para qué? Antes la categoría era un texto repetido en cada módulo y en cada auditoría, y sus datos (frase, orden, si se
          audita) vivían en el código de la web y de la app, buscados por el nombre exacto.
¿Impacto? Módulos y auditorías apuntan a la categoría por su id: renombrarla cambia una sola fila.
"""
from sqlalchemy import Boolean, Column, Integer, String, true
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base
from app.utils.ids import generar_uuid4


class CategoriaEducativa(Base):
    __tablename__ = "categorias_educativas"

    id_categoria = Column(UUID(as_uuid=True), primary_key=True, default=generar_uuid4)
    nombre = Column(String(255), nullable=False, unique=True)
    frase = Column(String(255), nullable=False)
    # ¿Qué? Portada subida a /uploads/adjuntos/. Sin ella, las pantallas muestran una imagen genérica.
    url_portada = Column(String(500), nullable=True)
    # ¿Qué? Posición en "Aprende a reciclar" y en la lista de temas del Reciclador.
    orden = Column(Integer, nullable=False)
    # ¿Qué? Si el Reciclador puede elegirla como tema al auditar (hay temas que no se ven en una visita).
    auditable = Column(Boolean, nullable=False, default=True, server_default=true())
    # ¿Qué? Nombre más claro que ve el Reciclador al elegir el tema; sin él ve `nombre`.
    nombre_corto = Column(String(255), nullable=True)
