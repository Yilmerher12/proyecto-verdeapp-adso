"""
Módulo: schemas/upload.py
Descripción: Respuesta del endpoint genérico de subida de adjuntos.
"""

from pydantic import BaseModel


class AdjuntoSubidoResponse(BaseModel):
    """Respuesta de POST /api/v1/uploads/adjunto: la ruta pública del archivo ya guardado."""

    url: str
