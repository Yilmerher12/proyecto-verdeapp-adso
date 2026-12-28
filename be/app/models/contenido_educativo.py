from sqlalchemy import Column, Date, ForeignKey, Integer, String, Text, text
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import relationship
from app.database import Base
from app.utils.ids import generar_uuid4

class ContenidoEducativo(Base):
    __tablename__ = "contenido_educativo"

    id_contenido = Column(UUID(as_uuid=True), primary_key=True, index=True, default=generar_uuid4)
    id_categoria = Column(
        UUID(as_uuid=True), ForeignKey("categorias_educativas.id_categoria", ondelete="RESTRICT"), nullable=False, index=True
    )
    titulo_tema = Column(String(255), nullable=False)
    cuerpo_texto = Column(Text, nullable=False)
    fecha_publicacion = Column(Date, nullable=False)
    # ¿Qué? Posición del módulo dentro de su categoría: 1, 2, 3... en el orden en que se lee.
    # ¿Para qué? Antes el orden salía de fecha_publicacion, que significa "cuándo se publicó". Con
    #           esta columna, "Anterior / Siguiente" y "la primera lección sin ver" de "Aprende a
    #           reciclar" (issue #705) no dependen de una fecha.
    # ¿Impacto? Al crear un módulo el servicio le pone el siguiente número de su categoría (queda al
    #           final); no hay todavía una pantalla para reordenar. No es única: dos módulos con el
    #           mismo número se desempatan por fecha, así que reordenar a futuro no choca con nada.
    orden = Column(Integer, nullable=False, default=0, server_default=text("0"))
    # ¿Qué? Link al video (YouTube) y a la guía de apoyo (PDF u otro documento).
    # ¿Para qué? Separados de cuerpo_texto para que el frontend pueda incrustar
    #           el reproductor de video y mostrar un botón de guía, en vez de
    #           tener que extraer un link de un bloque de texto libre.
    # ¿Impacto? Ambos son opcionales — un módulo puede tener solo texto, solo
    #           video, solo guía, o cualquier combinación.
    url_video = Column(String(500), nullable=True)
    url_guia = Column(String(500), nullable=True)
    # ¿Qué? Imagen de portada del módulo (opcional), subida por el Administrador
    #       del Sistema a /uploads/adjuntos/.
    # ¿Para qué? Se ve en la tarjeta de su categoría y arriba de la lección.
    # ¿Impacto? Sin imagen, el frontend usa la imagen fija de la categoría. Hay
    #           que listarla en COLUMNAS_CON_ADJUNTOS (limpiar_adjuntos.py), o la
    #           limpieza borraría imágenes que sí se usan.
    url_imagen = Column(String(500), nullable=True)
    # ¿Qué? Otras formas de pedir la lección («icopor», «tarro»). Se llenan al asignar una búsqueda sin resultado.
    palabras_clave = Column(ARRAY(String(60)), nullable=False, default=list, server_default=text("'{}'"))

    categoria = relationship("CategoriaEducativa", lazy="joined", innerjoin=True)

    @property
    def modulo_categoria(self) -> str:
        """El nombre actual de su categoría: es lo que muestran las pantallas."""
        return self.categoria.nombre
