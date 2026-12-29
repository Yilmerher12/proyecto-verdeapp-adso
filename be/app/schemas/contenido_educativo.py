import re
from datetime import date, datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.models.contenido_educativo import PREGUNTAS_MAX
from app.schemas.busqueda_sin_resultado import normalizar_palabra
from app.utils.enlaces import EnlaceAdjunto, EnlaceVideo, validar_imagen_propia

# ¿Qué? Issue #352 — título = tamaño de su columna (String(255));
#       el cuerpo es Text, con un máximo propio de la app.
# ¿Impacto? Deben coincidir con CONTENIDO_* de fe/src/lib/validacion.ts.
TITULO_MAX_LENGTH = 255
CUERPO_MAX_LENGTH = 10000

# ¿Qué? Issue #358 — máximo de conjuntos por envío manual.
# ¿Para qué? En la pantalla se eligen uno por uno en un buscador, así que
#            nadie llega a 100 usándola; el tope solo frena una petición
#            armada a mano con miles de ids, que obligaría al backend a
#            buscarlos todos en la BD de una sola vez.
# ¿Impacto? Mismo valor que CONJUNTOS_MAX_LENGTH de schemas/novedad.py.
CONJUNTOS_MAX_LENGTH = 100

# ¿Qué? Límites del resumen, las palabras clave y el quiz (issue #960).
RESUMEN_MAX = 4
PUNTO_MAX_LENGTH = 200
PALABRAS_MAX = 20
PREGUNTA_MAX_LENGTH = 200
OPCIONES_POR_PREGUNTA = 3
PREGUNTAS_POR_INTENTO = 4

# ¿Qué? Una imagen escrita en el texto en formato Markdown: ![descripción](enlace).
_IMAGEN_EN_TEXTO = re.compile(r"!\[[^\]]*\]\(\s*([^)\s]*)[^)]*\)")


class PreguntaQuiz(BaseModel):
    texto: str = Field(max_length=PREGUNTA_MAX_LENGTH)
    opciones: list[str] = Field(min_length=OPCIONES_POR_PREGUNTA, max_length=OPCIONES_POR_PREGUNTA)
    correcta: int = Field(ge=0, lt=OPCIONES_POR_PREGUNTA)
    # ¿Qué? Subtítulo de la tarjeta que explica la respuesta; se muestra a quien falle la pregunta.
    tema: Optional[str] = Field(default=None, max_length=TITULO_MAX_LENGTH)

    @field_validator("texto")
    @classmethod
    def texto_no_vacio(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Escribe la pregunta.")
        return v.strip()

    @field_validator("opciones")
    @classmethod
    def opciones_completas(cls, v: list[str]) -> list[str]:
        v = [o.strip() for o in v]
        if not all(v) or any(len(o) > PREGUNTA_MAX_LENGTH for o in v):
            raise ValueError(f"Cada opción va llena y con máximo {PREGUNTA_MAX_LENGTH} caracteres.")
        if len(set(v)) != len(v):
            raise ValueError("Las opciones de una pregunta no se repiten.")
        return v


class ContenidoEducativoBase(BaseModel):
    id_categoria: UUID
    titulo_tema: str
    cuerpo_texto: str
    url_video: Optional[str] = None
    url_guia: Optional[str] = None

    # ¿Qué? HU-012/HU-013 (CA-012.1, CA-012.3, CA-013.3) piden un mínimo de
    #       5 caracteres en el título y 20 en el cuerpo, no solo "no vacío".
    # ¿Para qué? Antes de esto, un título de 2 letras o un cuerpo de 4
    #           caracteres pasaba sin error — el catálogo educativo podía
    #           terminar con módulos casi sin contenido real.
    # ¿Impacto? Aplica al crear Y al editar, porque ContenidoEducativoUpdate
    #           hereda de esta misma clase base.
    @field_validator("titulo_tema")
    @classmethod
    def titulo_tema_longitud_minima(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 5:
            raise ValueError("El título debe tener al menos 5 caracteres.")
        return v

    @field_validator("cuerpo_texto")
    @classmethod
    def cuerpo_texto_longitud_minima(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 20:
            raise ValueError("El cuerpo de texto debe tener al menos 20 caracteres.")
        return v


class _ContenidoEducativoEntrada(ContenidoEducativoBase):
    """
    ¿Qué? Issue #314 (CN-015): los enlaces se validan solo en lo que ENTRA
          (crear/editar) — video solo de YouTube, guía solo https:// o un
          archivo subido.
    ¿Para qué? No se ponen en ContenidoEducativoBase porque de ahí también
              hereda ContenidoEducativoResponse: un dato viejo que no
              cumpla rompería el catálogo completo con un 500. Los máximos
              de #352 van aquí por la misma razón.
    """
    titulo_tema: str = Field(max_length=TITULO_MAX_LENGTH)
    cuerpo_texto: str = Field(max_length=CUERPO_MAX_LENGTH)
    url_video: EnlaceVideo = None
    url_guia: EnlaceAdjunto = None
    # ¿Qué? None significa "no tocar lo guardado"; una lista vacía sí borra.
    # ¿Para qué? Una petición que no mande estos campos no debe borrar las palabras asignadas ni el quiz.
    resumen: Optional[list[str]] = Field(default=None, max_length=RESUMEN_MAX)
    palabras_clave: Optional[list[str]] = Field(default=None, max_length=PALABRAS_MAX)
    preguntas: Optional[list[PreguntaQuiz]] = Field(default=None, max_length=PREGUNTAS_MAX)

    @field_validator("resumen")
    @classmethod
    def puntos_del_resumen(cls, v: Optional[list[str]]) -> Optional[list[str]]:
        if v is None:
            return None
        puntos = [p.strip() for p in v if p.strip()]
        if any(len(p) > PUNTO_MAX_LENGTH for p in puntos):
            raise ValueError(f"Cada punto del resumen admite máximo {PUNTO_MAX_LENGTH} caracteres.")
        return puntos

    @field_validator("palabras_clave")
    @classmethod
    def palabras_normalizadas(cls, v: Optional[list[str]]) -> Optional[list[str]]:
        return None if v is None else list(dict.fromkeys(normalizar_palabra(p) for p in v if p.strip()))

    # ¿Qué? Las imágenes que el Administrador pone DENTRO del texto (una por
    #       tarjeta del muro) solo pueden ser archivos que subió esta misma app.
    # ¿Para qué? Un ![](https://sitio-malo/pixel.png) dejaría que un tercero vea
    #           quién abre la lección (rastreo) o mostrar contenido ajeno.
    # ¿Impacto? Se revisa solo en lo que ENTRA, así
    #           que un texto viejo que no cumpla no rompe el catálogo.
    @field_validator("cuerpo_texto")
    @classmethod
    def imagenes_del_texto_son_propias(cls, v: str) -> str:
        for enlace in _IMAGEN_EN_TEXTO.findall(v):
            validar_imagen_propia(enlace)
        return v


class ContenidoEducativoCreate(_ContenidoEducativoEntrada):
    pass


class ContenidoEducativoUpdate(_ContenidoEducativoEntrada):
    pass


class ContenidoEducativoResponse(ContenidoEducativoBase):
    id_contenido: UUID
    # ¿Qué? El nombre actual de la categoría, para mostrarlo sin pedir la lista aparte.
    modulo_categoria: str
    palabras_clave: list[str]
    resumen: list[str]
    # ¿Qué? Si la lección se puede aprobar. Las preguntas no salen aquí: traen la respuesta correcta.
    tiene_quiz: bool
    fecha_publicacion: date
    # ¿Qué? Posición del módulo dentro de su categoría (1 es el primero que se lee).
    # ¿Impacto? Solo sale en las respuestas: crear o editar no la aceptan, la asigna el servicio.
    orden: int

    model_config = {"from_attributes": True}


# ¿Qué? Envío manual de un módulo a uno o varios conjuntos (RQF-013,
#       Flujo C) — sin pasar por una auditoría del Reciclador.
class EnviarContenidoRequest(BaseModel):
    conjuntos: list[UUID] = Field(max_length=CONJUNTOS_MAX_LENGTH)

    @field_validator("conjuntos")
    @classmethod
    def al_menos_un_conjunto(cls, v: list[UUID]) -> list[UUID]:
        if not v:
            raise ValueError("Elige al menos un conjunto.")
        # ¿Para qué? Un id repetido haría que el servicio registre el envío
        #            y notifique a los residentes de ese conjunto dos veces.
        #            dict.fromkeys quita repetidos sin cambiar el orden.
        return list(dict.fromkeys(v))


class EnvioContenidoResponse(BaseModel):
    id_conjunto_residencial: UUID
    nombre_conjunto: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ¿Qué? Lo que el Residente recibe al abrir el quiz: sin la respuesta correcta.
class OpcionQuiz(BaseModel):
    indice: int
    texto: str


class PreguntaIntento(BaseModel):
    indice: int
    texto: str
    opciones: list[OpcionQuiz]


class QuizResponse(BaseModel):
    preguntas: list[PreguntaIntento]


class RespuestaQuiz(BaseModel):
    pregunta: int = Field(ge=0)
    opcion: int = Field(ge=0, lt=OPCIONES_POR_PREGUNTA)


class EnviarQuizRequest(BaseModel):
    respuestas: list[RespuestaQuiz] = Field(min_length=PREGUNTAS_POR_INTENTO, max_length=PREGUNTAS_POR_INTENTO)

    @field_validator("respuestas")
    @classmethod
    def preguntas_distintas(cls, v: list[RespuestaQuiz]) -> list[RespuestaQuiz]:
        if len({r.pregunta for r in v}) != len(v):
            raise ValueError("Responde cada pregunta una sola vez.")
        return v


class ResultadoQuizResponse(BaseModel):
    aciertos: int
    total: int
    aprobado: bool
    temas_fallados: list[str]


# ¿Qué? Lecciones vistas por el Residente (HU-005): las que aprobó.
class VistosResponse(BaseModel):
    ids: list[UUID]


class RepasoResponse(BaseModel):
    """Lecciones que pide repasar la última auditoría (`marcadas`) y las que aún faltan (`pendientes`)."""

    marcadas: list[UUID]
    pendientes: list[UUID]

