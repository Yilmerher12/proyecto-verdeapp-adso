// ¿Qué? Qué dice la tarjeta «Toca repasar»: una lección, varias, todo el tema o ya repasado (issue #962).
// ¿Impacto? Repite la regla de `fe/src/lib/repaso.ts`; si cambia allá, se cambia aquí.
import type { ContenidoEducativo, Repaso } from "@/aprender/api";
import { modulosDe } from "@/aprender/progreso";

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
