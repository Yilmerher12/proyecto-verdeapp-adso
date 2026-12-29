/**
 * ¿Qué? Qué dice la tarjeta «Toca repasar»: una lección, varias, todo el tema o ya repasado (issue #962).
 * ¿Impacto? La app móvil repite esta regla en `mobile/src/aprender/repaso.ts`.
 */
import type { ContenidoEducativo, Repaso } from "@/lib/contenidoEducativoApi";
import { modulosDe } from "@/lib/progresoEducativo";

export function resumenDeRepaso(contenido: ContenidoEducativo[], repaso: Repaso, tema: string) {
  const total = repaso.marcadas.length;
  if (!total) return null;
  const delTema = modulosDe(contenido, tema);
  const siguiente = delTema.find((l) => repaso.pendientes.includes(l.id_contenido));
  const caso = !repaso.pendientes.length
    ? "hecho"
    : total === 1
      ? "una"
      : total < delTema.length
        ? "varias"
        : "tema";
  return { caso, total, faltan: repaso.pendientes.length, siguiente } as const;
}
