"""
Módulo: models/__init__.py
Descripción: Paquete de modelos ORM — exporta todos los modelos para facilitar imports.
¿Para qué? Permitir importar todos los modelos desde un solo lugar (from app.models import Usuario)
           y asegurar que Alembic los detecte al generar migraciones.
¿Impacto? Sin este archivo, Alembic no detectaría los modelos automáticamente y las migraciones
          generadas estarían vacías (uno de los errores más comunes al configurar Alembic).
"""

# Tablas Base
from app.models.rol import Role
from app.models.localidad import Localidad
from app.models.busqueda_sin_resultado import BusquedaSinResultado
from app.models.categoria_educativa import CategoriaEducativa
from app.models.contenido_educativo import ContenidoEducativo

# Tablas Nivel 1
from app.models.usuario import Usuario
from app.models.conjunto_residencial import ConjuntoResidencial
from app.models.punto_acopio import PuntoAcopio
from app.models.punto_acopio_comentario import PuntoAcopioComentario

# Tablas Nivel 2 y 3
from app.models.unidad import Unidad
from app.models.residente import Residente
from app.models.reciclador import Reciclador
from app.models.reciclador_conjunto import RecicladorConjunto
from app.models.administrador_conjunto import AdministradorConjunto
from app.models.administrador_conjunto_asignacion import AdministradorConjuntoAsignacion
from app.models.invitacion_admin_conjunto import InvitacionAdminConjunto
from app.models.invitacion_reciclador_conjunto import InvitacionRecicladorConjunto
from app.models.solicitud_desvinculacion import SolicitudDesvinculacion, EstadoSolicitudDesvinculacion
from app.models.novedad_enviada import NovedadEnviada, EstadoNovedadEnviada
from app.models.agenda_conjunto import AgendaConjunto, EstadoAgenda
from app.models.archivo_subido import ArchivoSubido
from app.models.comunicado import Comunicado, TipoComunicado, DestinatariosComunicado
from app.models.novedad import Novedad, AlcanceNovedad
from app.models.novedad_conjunto import NovedadConjunto

# 🔐 Tokens de Seguridad (¡Esenciales para que Alembic no falle!)
from app.models.password_reset_token import PasswordResetToken
from app.models.email_verification_token import EmailVerificationToken

# Notificaciones
from app.models.notificacion import Notificacion, NotificacionDestinatario

# Auditoría del reciclador al conjunto (RQF-009)
from app.models.auditoria_conjunto import AuditoriaConjunto
from app.models.auditoria_contenido import auditoria_contenidos

# Envío manual de un módulo del catálogo a un conjunto (RQF-013, Flujo C)
from app.models.contenido_educativo_envio import ContenidoEducativoEnvio

# Módulos del catálogo que cada Residente ya abrió (lecciones vistas)
from app.models.contenido_educativo_visto import ContenidoEducativoVisto

# Lista negra de tokens JWT invalidados por logout (RQF-007)
from app.models.token_revocado import TokenRevocado

# ¿Qué? Declara explícitamente qué exporta este paquete.
# ¿Para qué? Todos los imports de arriba son a propósito (ver docstring del
#           archivo) aunque este módulo no los use directamente — sin __all__,
#           herramientas de lint como ruff los marca como "no usados" y podría
#           llevar a alguien a borrarlos por error, rompiendo Alembic.
__all__ = [
    "Role",
    "Localidad",
    "BusquedaSinResultado",
    "CategoriaEducativa",
    "ContenidoEducativo",
    "Usuario",
    "ConjuntoResidencial",
    "PuntoAcopio",
    "PuntoAcopioComentario",
    "Unidad",
    "Residente",
    "Reciclador",
    "RecicladorConjunto",
    "AdministradorConjunto",
    "AdministradorConjuntoAsignacion",
    "InvitacionAdminConjunto",
    "InvitacionRecicladorConjunto",
    "SolicitudDesvinculacion",
    "EstadoSolicitudDesvinculacion",
    "NovedadEnviada",
    "EstadoNovedadEnviada",
    "AgendaConjunto",
    "EstadoAgenda",
    "ArchivoSubido",
    "Comunicado",
    "TipoComunicado",
    "DestinatariosComunicado",
    "Novedad",
    "AlcanceNovedad",
    "NovedadConjunto",
    "PasswordResetToken",
    "EmailVerificationToken",
    "Notificacion",
    "NotificacionDestinatario",
    "AuditoriaConjunto",
    "auditoria_contenidos",
    "TokenRevocado",
    "ContenidoEducativoEnvio",
    "ContenidoEducativoVisto",
]