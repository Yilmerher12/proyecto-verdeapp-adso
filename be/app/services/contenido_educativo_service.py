"""
Módulo: services/contenido_educativo_service.py
Descripción: Lógica de negocio del catálogo de contenido educativo (RQF-004/RQF-010).
¿Para qué? Separar las consultas y reglas de negocio del router, para que
           routers/contenido_educativo.py solo se encargue de HTTP.
¿Impacto? Sin este módulo, la lógica de creación/edición/eliminación quedaría
          mezclada con el manejo de requests, dificultando probarla por separado.
"""

import random
from datetime import date
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session, selectinload

from app.models.categoria_educativa import CategoriaEducativa
from app.models.conjunto_residencial import ConjuntoResidencial
from app.models.contenido_educativo import ContenidoEducativo
from app.models.contenido_educativo_envio import ContenidoEducativoEnvio
from app.models.auditoria_conjunto import AuditoriaConjunto
from app.models.auditoria_contenido import auditoria_contenidos
from app.models.contenido_educativo_visto import ContenidoEducativoVisto
from app.schemas.contenido_educativo import (
    PREGUNTAS_POR_INTENTO,
    ContenidoEducativoCreate,
    ContenidoEducativoUpdate,
    RespuestaQuiz,
)
from app.services import categoria_educativa_service
from app.services.notificaciones_helpers import crear_notificacion, residentes_del_conjunto


def listar_contenido(db: Session) -> list[ContenidoEducativo]:
    """
    ¿Qué? Devuelve todo el catálogo agrupado por categoría y, dentro de cada una, en su orden de lectura.
    ¿Para qué? El frontend arma "Aprende a reciclar" con este orden: no tiene que ordenar nada por su cuenta.
    ¿Impacto? Antes salía del más reciente al más antiguo. Si dos módulos de una categoría tienen el
              mismo orden, el más reciente va primero (desempate estable).
    """
    stmt = select(ContenidoEducativo).join(ContenidoEducativo.categoria).order_by(
        CategoriaEducativa.orden,
        CategoriaEducativa.nombre,
        ContenidoEducativo.orden,
        ContenidoEducativo.fecha_publicacion.desc(),
        ContenidoEducativo.titulo_tema,
    )
    return list(db.execute(stmt).scalars().all())


def _siguiente_orden(db: Session, id_categoria: UUID) -> int:
    """El número que sigue al último módulo de esa categoría (1 si la categoría es nueva)."""
    ultimo = db.scalar(select(func.max(ContenidoEducativo.orden)).where(ContenidoEducativo.id_categoria == id_categoria))
    return (ultimo or 0) + 1


def obtener_contenido_o_404(db: Session, id_contenido: UUID) -> ContenidoEducativo:
    contenido = db.get(ContenidoEducativo, id_contenido)
    if not contenido:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No se encontró ese módulo de contenido educativo.",
        )
    return contenido


def crear_contenido(db: Session, data: ContenidoEducativoCreate) -> ContenidoEducativo:
    categoria_educativa_service.obtener_o_404(db, data.id_categoria)
    contenido = ContenidoEducativo(
        id_categoria=data.id_categoria,
        titulo_tema=data.titulo_tema,
        cuerpo_texto=data.cuerpo_texto,
        url_video=data.url_video,
        url_guia=data.url_guia,
        resumen=data.resumen or [],
        palabras_clave=data.palabras_clave or [],
        preguntas=[p.model_dump() for p in data.preguntas or []],
        fecha_publicacion=date.today(),
        orden=_siguiente_orden(db, data.id_categoria),
    )
    db.add(contenido)
    db.commit()
    db.refresh(contenido)
    return contenido


def editar_contenido(
    db: Session, id_contenido: UUID, data: ContenidoEducativoUpdate
) -> ContenidoEducativo:
    contenido = obtener_contenido_o_404(db, id_contenido)
    # ¿Qué? Un módulo que cambia de categoría pasa al final de la nueva (su número viejo ya no tiene sentido ahí).
    if data.id_categoria != contenido.id_categoria:
        categoria_educativa_service.obtener_o_404(db, data.id_categoria)
        contenido.orden = _siguiente_orden(db, data.id_categoria)
        contenido.id_categoria = data.id_categoria
    contenido.titulo_tema = data.titulo_tema
    contenido.cuerpo_texto = data.cuerpo_texto
    contenido.url_video = data.url_video
    contenido.url_guia = data.url_guia
    for campo in ("resumen", "palabras_clave", "preguntas"):
        if campo in data.model_fields_set and getattr(data, campo) is not None:
            setattr(contenido, campo, data.model_dump()[campo])
    db.commit()
    db.refresh(contenido)
    return contenido


def eliminar_contenido(db: Session, id_contenido: UUID) -> None:
    contenido = obtener_contenido_o_404(db, id_contenido)
    db.delete(contenido)
    db.commit()


def listar_envios_de_contenido(db: Session, id_contenido: UUID) -> list[ContenidoEducativoEnvio]:
    """¿Qué? A qué conjuntos se envió este módulo a mano (RQF-013, Flujo C), más
    reciente primero — el 404 confirma que el módulo existe antes de listar
    (una lista vacía por sí sola no distingue "sin envíos" de "el módulo no existe")."""
    obtener_contenido_o_404(db, id_contenido)
    stmt = (
        select(ContenidoEducativoEnvio)
        .where(ContenidoEducativoEnvio.id_contenido == id_contenido)
        .order_by(ContenidoEducativoEnvio.created_at.desc())
        .options(selectinload(ContenidoEducativoEnvio.conjunto))
    )
    return list(db.execute(stmt).scalars().all())


def enviar_a_conjuntos(
    db: Session, id_contenido: UUID, ids_conjuntos: list[UUID], id_admin: UUID
) -> list[ContenidoEducativoEnvio]:
    """
    ¿Qué? El Admin del Sistema envía un módulo a mano a uno o varios
          conjuntos, sin pasar por una auditoría del Reciclador (RQF-013, Flujo C).
    ¿Para qué? Aprovechar un módulo ya bueno para darle variedad a un
              conjunto, o cubrir un tema que esta semana no tuvo ninguna
              calificación Regular o Mala (ver el resumen "Sin recomendar"
              del panel).
    ¿Impacto? Cada conjunto recibe la MISMA notificación que ya reciben los
              residentes cuando el reciclador recomienda contenido
              (CONTENIDO_RECOMENDADO_MANUAL, un tipo aparte para que el
              Residente sepa a qué módulo exacto ir sin depender de una
              auditoría — ver irAContenidoRecomendado en
              ResidenteDashboard.tsx). Un conjunto sin residentes todavía
              simplemente no genera notificación, pero el envío sí queda
              registrado.
    """
    contenido = obtener_contenido_o_404(db, id_contenido)

    existentes = set(
        db.execute(
            select(ConjuntoResidencial.id_conjunto_residencial).where(
                ConjuntoResidencial.id_conjunto_residencial.in_(ids_conjuntos)
            )
        )
        .scalars()
        .all()
    )
    faltantes = set(ids_conjuntos) - existentes
    if faltantes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uno o más conjuntos elegidos no existen.",
        )

    envios = [
        ContenidoEducativoEnvio(id_contenido=id_contenido, id_conjunto_residencial=id_conjunto, enviado_por_id=id_admin)
        for id_conjunto in ids_conjuntos
    ]
    db.add_all(envios)
    db.flush()  # ¿Para qué? Necesitamos cada envio.id antes de commitear, para las notificaciones.

    for envio in envios:
        destinatarios = residentes_del_conjunto(db, envio.id_conjunto_residencial)
        if destinatarios:
            crear_notificacion(
                db,
                tipo="CONTENIDO_RECOMENDADO_MANUAL",
                mensaje="Hay contenido educativo nuevo recomendado para tu conjunto.",
                destinatarios=destinatarios,
                id_conjunto=envio.id_conjunto_residencial,
                id_referencia=contenido.id_contenido,
                id_emisor=id_admin,
            )

    db.commit()
    for envio in envios:
        db.refresh(envio)
    return envios


def _con_quiz_o_404(db: Session, id_contenido: UUID) -> ContenidoEducativo:
    contenido = obtener_contenido_o_404(db, id_contenido)
    if not contenido.tiene_quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Esta lección todavía no tiene quiz.")
    return contenido


def armar_quiz(db: Session, id_contenido: UUID) -> list[dict]:
    """
    ¿Qué? Elige 4 preguntas al azar y mezcla sus opciones, sin decir cuál es la correcta.
    ¿Para qué? Cada intento sale distinto, y memorizar la posición no sirve.
    ¿Impacto? "indice" es la posición en lo guardado: con eso se califica, sin guardar el intento.
    """
    preguntas = _con_quiz_o_404(db, id_contenido).preguntas
    return [
        {
            "indice": i,
            "texto": preguntas[i]["texto"],
            "opciones": [
                {"indice": j, "texto": preguntas[i]["opciones"][j]}
                for j in random.sample(range(len(preguntas[i]["opciones"])), len(preguntas[i]["opciones"]))
            ],
        }
        for i in random.sample(range(len(preguntas)), PREGUNTAS_POR_INTENTO)
    ]


def calificar_quiz(db: Session, id_usuario: UUID, id_contenido: UUID, respuestas: list[RespuestaQuiz]) -> dict:
    """
    ¿Qué? Califica y, solo si todas están bien, marca la lección como vista.
    ¿Impacto? Devuelve la nota y el tema de lo fallado, nunca la opción correcta.
    """
    preguntas = _con_quiz_o_404(db, id_contenido).preguntas
    if any(r.pregunta >= len(preguntas) for r in respuestas):
        # El Administrador cambió el quiz mientras estaba abierto.
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="El quiz cambió. Vuelve a empezarlo.")
    falladas = [preguntas[r.pregunta] for r in respuestas if preguntas[r.pregunta]["correcta"] != r.opcion]
    if not falladas:
        db.execute(
            pg_insert(ContenidoEducativoVisto)
            .values(id_usuario=id_usuario, id_contenido=id_contenido)
            # Aprobar otra vez actualiza la fecha: así se sabe que fue después de la auditoría.
            .on_conflict_do_update(
                index_elements=["id_usuario", "id_contenido"], set_={"visto_at": func.clock_timestamp()}
            )
        )
        db.commit()
    return {
        "aciertos": len(respuestas) - len(falladas),
        "total": len(respuestas),
        "aprobado": not falladas,
        "temas_fallados": list(dict.fromkeys(p["tema"] for p in falladas if p.get("tema"))),
    }


def listar_vistos(db: Session, id_usuario: UUID) -> list[UUID]:
    """Ids de las lecciones que este Residente ya aprobó."""
    stmt = select(ContenidoEducativoVisto.id_contenido).where(ContenidoEducativoVisto.id_usuario == id_usuario)
    return list(db.execute(stmt).scalars().all())


def repaso_de(db: Session, id_usuario: UUID, auditoria: AuditoriaConjunto | None) -> dict:
    """
    ¿Qué? Qué lecciones pide repasar la última auditoría del conjunto y cuáles faltan.
    ¿Impacto? Una lección deja de estar pendiente al aprobar su quiz DESPUÉS de la auditoría. El avance no se toca.
    """
    if auditoria is None or auditoria.nivel_desempeno == "BUENA":
        return {"marcadas": [], "pendientes": []}
    del_tema = select(ContenidoEducativo.id_contenido).where(ContenidoEducativo.id_categoria == auditoria.id_categoria)
    elegidas = select(auditoria_contenidos.c.id_contenido).where(
        auditoria_contenidos.c.id_auditoria == auditoria.id_auditoria
    )
    # La categoría se vuelve a exigir: una lección marcada pudo cambiar de categoría después.
    marcadas = db.scalars(del_tema.where(ContenidoEducativo.id_contenido.in_(elegidas))).all()
    if not marcadas:
        marcadas = db.scalars(del_tema).all()
    repasadas = set(
        db.scalars(
            select(ContenidoEducativoVisto.id_contenido).where(
                ContenidoEducativoVisto.id_usuario == id_usuario,
                ContenidoEducativoVisto.visto_at > auditoria.created_at,
            )
        )
    )
    return {"marcadas": list(marcadas), "pendientes": [i for i in marcadas if i not in repasadas]}
