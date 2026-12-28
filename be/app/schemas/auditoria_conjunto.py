"""
Módulo: schemas/auditoria_conjunto.py
Descripción: Esquemas de validación para la auditoría del Reciclador al
             conjunto (RQF-009).
"""
from datetime import date, datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict

# ¿Qué? Los 3 niveles de desempeño (en pantalla: Bueno / Regular / Malo) —
#       escala simple, cada uno con su propio color/ícono en el frontend,
#       pero siempre respaldado por una foto de evidencia (ver
#       AuditoriaConjunto.ruta_evidencia).
# ¿Para qué? Antes había un cuarto nivel, EXCELENTE, que se unificó con BUENA
#           (2026-08-27) pero siguió aceptado en el código. Se retiró y la
#           migración que lo acompaña convierte las filas viejas a BUENA.
# ¿Impacto? Una fila con otro valor haría fallar la respuesta de la API.
NivelDesempeno = Literal["BUENA", "REGULAR", "DEFICIENTE"]

# ¿Qué? Issue #352 — la descripción es Text, con el máximo de 255 que pide HU-010.
#       Lo aplica el router (llega como Form).
# ¿Impacto? Deben coincidir con AUDITORIA_* de fe/src/lib/validacion.ts.
DESCRIPCION_MAX_LENGTH = 255


class AuditoriaConjuntoResponse(BaseModel):
    id_auditoria: UUID
    id_conjunto_residencial: UUID
    nombre_conjunto: str
    nivel_desempeno: NivelDesempeno
    id_categoria: UUID
    # ¿Qué? El nombre actual de la categoría calificada.
    tema_educativo: str
    descripcion: Optional[str] = None
    # ¿Qué? None cuando la foto ya se borró por el plazo de retención (issue #587): la pantalla
    #       muestra "La foto ya no está disponible" en vez de fallar.
    ruta_evidencia: Optional[str] = None
    ruta_evidencia_2: Optional[str] = None
    ruta_evidencia_3: Optional[str] = None
    created_at: datetime
    # ¿Qué? Nombre del reciclador que hizo la auditoría.
    # ¿Para qué? Se muestra a los residentes — se decidió explícitamente
    #           (a diferencia del teléfono en el Directorio) que SÍ es
    #           público: es una evaluación hecha en su rol formal, no un
    #           dato de contacto personal.
    nombre_reciclador: str

    model_config = ConfigDict(from_attributes=True)


# ¿Qué? Una página de auditorías con el total que hay en la base de datos.
# ¿Para qué? Las listas que pueden crecer (historial del Residente, "mis
#           auditorías" del Reciclador) se piden de a pocas con limit/offset; el
#           total permite mostrar "de la X a la Y de Z" y cuántas páginas hay.
class AuditoriasListResponse(BaseModel):
    items: list[AuditoriaConjuntoResponse]
    total: int


# ¿Qué? La fecha de la última auditoría que este reciclador hizo en un conjunto.
# ¿Para qué? El aviso "este conjunto necesita auditoría" del panel del Reciclador.
class UltimaAuditoriaConjuntoResponse(BaseModel):
    id_conjunto_residencial: UUID
    ultima_auditoria: datetime


# ¿Qué? Vista del Admin del Sistema sobre las auditorías (RQF-009) — igual a
#       la de arriba, más cuántos residentes fueron avisados con
#       "contenido recomendado" a raíz de esta auditoría.
# ¿Para qué? avisados es 0 para nivel BUENA (RQF-013: una calificación buena
#           nunca dispara esa notificación) — nunca es un error de datos.
class AuditoriaAdminResponse(AuditoriaConjuntoResponse):
    avisados: int = 0
    # ¿Qué? Localidad de Bogotá a la que pertenece el conjunto auditado.
    # ¿Para qué? La tabla "Calificaciones por conjunto" del Admin Sistema filtra primero por
    #           localidad y después por conjunto, para no buscar entre todos los conjuntos de Bogotá.
    # ¿Impacto? Solo lo usa esta vista; el Residente, el Admin de Conjunto y el Reciclador
    #           siguen recibiendo AuditoriaConjuntoResponse sin estos dos campos.
    id_localidad: int
    nombre_localidad: str


# ¿Qué? Issue #618 — cuántas calificaciones hay de cada nivel con todos los filtros puestos MENOS el de nivel.
# ¿Para qué? Son los números de los botones de nivel de la pantalla ("Malo 4", "Regular 2").
class ConteosNivelAdmin(BaseModel):
    BUENA: int = 0
    REGULAR: int = 0
    DEFICIENTE: int = 0


class AuditoriasAdminListResponse(BaseModel):
    items: list[AuditoriaAdminResponse]
    total: int
    conteos: ConteosNivelAdmin = ConteosNivelAdmin()


# ¿Qué? Issue #618 — resumen de una semana para las dos tarjetas de arriba de Calificaciones.
class ResumenSemanaAdminResponse(BaseModel):
    lunes: date
    bueno: int = 0
    regular: int = 0
    malo: int = 0
    # ¿Qué? Temas distintos que tuvieron alguna calificación Regular o Mala esa semana.
    temas_con_recomendacion: list[str] = []


# ¿Qué? Issue #486 — conteos de auditorías de UN conjunto por semana y por
#       tema, para la gráfica de desempeño (Admin de Conjunto y Residente).
# ¿Para qué? Que la base de datos cuente (GROUP BY) y la pantalla solo dibuje:
#           el historial viejo corta en 50 auditorías mezclando conjuntos.
# ¿Impacto? `lunes` es el lunes de la semana en hora de Bogotá, no en UTC.
class SemanaDesempeno(BaseModel):
    lunes: date
    bueno: int = 0
    regular: int = 0
    malo: int = 0


class TemaDesempeno(BaseModel):
    tema: str
    bueno: int = 0
    regular: int = 0
    malo: int = 0


class DesempenoConjuntoResponse(BaseModel):
    id_conjunto_residencial: UUID
    total: int
    semanas: list[SemanaDesempeno]
    temas: list[TemaDesempeno]
