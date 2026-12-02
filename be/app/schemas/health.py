"""
Módulo: schemas/health.py
Descripción: Respuesta del endpoint de salud del servidor.
"""

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Respuesta de GET /api/v1/health: confirma que el servidor está en pie."""

    status: str
    message: str
