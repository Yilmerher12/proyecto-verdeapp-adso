// ¿Qué? Cuentas del avance del Residente: módulos de una categoría, vistos y vecinos.
// ¿Para qué? Las mismas reglas de `fe/src/lib/progresoEducativo.ts`: solo cuentan los módulos con quiz.
// ¿Impacto? Si la web cambia una regla, hay que cambiarla también aquí.
import type { ContenidoEducativo } from "@/aprender/api";

export function modulosDe(contenido: ContenidoEducativo[], categoria: string) {
  return contenido
    .filter((c) => c.modulo_categoria === categoria)
    .sort((a, b) => a.orden - b.orden);
}

export function nombresDeCategorias(contenido: ContenidoEducativo[]): string[] {
  return Array.from(new Set(contenido.map((c) => c.modulo_categoria)));
}

export function progresoDe(modulos: ContenidoEducativo[], vistos: Set<string>) {
  const conQuiz = modulos.filter((m) => m.tiene_quiz);
  return {
    vistos: conQuiz.filter((m) => vistos.has(m.id_contenido)).length,
    total: conQuiz.length,
  };
}

export function primeraSinVer(modulos: ContenidoEducativo[], vistos: Set<string>) {
  return modulos.find((m) => m.tiene_quiz && !vistos.has(m.id_contenido));
}

// El lunes (YYYY-MM-DD) de la semana en hora de Bogotá, que no tiene horario de verano.
export function lunesBogota(ahora: Date = new Date()): string {
  const local = new Date(ahora.getTime() - 5 * 60 * 60 * 1000);
  local.setUTCDate(local.getUTCDate() - ((local.getUTCDay() + 6) % 7));
  return local.toISOString().slice(0, 10);
}
