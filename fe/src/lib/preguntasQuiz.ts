/**
 * Archivo: lib/preguntasQuiz.ts
 * ¿Qué? La forma de una pregunta mientras se escribe y las reglas para saber si ya está completa.
 * ¿Para qué? Las usan el editor, la vista previa y el guardado.
 * ¿Impacto? Solo las completas se envían; el servidor rechaza una pregunta a medias.
 */

import type { components } from "@/types/esquemaApi";

export type Pregunta = components["schemas"]["PreguntaQuiz"];

export const preguntaVacia = (): Pregunta => ({
  texto: "",
  opciones: ["", "", ""],
  correcta: -1,
  tema: null,
});

export const preguntaEmpezada = (p: Pregunta) =>
  Boolean(p.texto.trim() || p.opciones.some((o) => o.trim()));

export const preguntaCompleta = (p: Pregunta) =>
  Boolean(
    p.texto.trim() &&
    p.opciones.every((o) => o.trim()) &&
    new Set(p.opciones.map((o) => o.trim())).size === p.opciones.length &&
    p.correcta >= 0,
  );
