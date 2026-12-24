import type { components } from "@/api/esquema-api";
import { domingoDeLunesUTC, formatearDiaMes } from "@/fechas/formato";

export type DesempenoConjunto = components["schemas"]["DesempenoConjuntoResponse"];
export type SemanaDesempeno = components["schemas"]["SemanaDesempeno"];
export type TemaDesempeno = components["schemas"]["TemaDesempeno"];
export type NivelDesempeno = "BUENA" | "REGULAR" | "DEFICIENTE";

// ¿Qué? Cálculos sobre la respuesta de `GET /auditorias-conjunto/desempeno`: totales, ranking de temas, porcentaje
//       Bueno y rango de fechas de cada semana.
// ¿Para qué? Es `lib/desempeno.ts` de la web, para que la app lea los mismos números de la misma manera y los pueda
//           probar sola. El Residente y el Administrador de Conjunto usan el mismo panel.
// ¿Impacto? El backend ya contó las auditorías: aquí solo se suman y ordenan esos conteos, nunca se vuelven a agrupar
//           auditorías sueltas.

// ¿Qué? Con menos auditorías que estas en el período no se dibuja la gráfica (no dice nada) y se muestra la lista.
export const MINIMO_AUDITORIAS_GRAFICA = 4;

// ¿Qué? Cada nivel de la base de datos (BUENA...) con el campo del conteo que le corresponde en la respuesta
//       (bueno...), en el orden en que se apilan y se leen.
// ¿Para qué? Una sola lista para la gráfica, la leyenda, la tabla y el ranking.
export const CAMPOS_POR_NIVEL: readonly {
  nivel: NivelDesempeno;
  campo: "bueno" | "regular" | "malo";
}[] = [
  { nivel: "BUENA", campo: "bueno" },
  { nivel: "REGULAR", campo: "regular" },
  { nivel: "DEFICIENTE", campo: "malo" },
];

export const totalSemana = (semana: SemanaDesempeno): number =>
  semana.bueno + semana.regular + semana.malo;

export const totalTema = (tema: TemaDesempeno): number => tema.bueno + tema.regular + tema.malo;

export const regularOMalo = (tema: TemaDesempeno): number => tema.regular + tema.malo;

// ¿Qué? Temas ordenados por cuántas auditorías salieron Regular o Malo, de más a menos; a igual cantidad, el que tiene
//       más auditorías, y luego el nombre.
// ¿Para qué? Es el orden del ranking «Por tema»: arriba va lo que más hay que reforzar.
export function rankingTemas(temas: TemaDesempeno[]): TemaDesempeno[] {
  return [...temas].sort(
    (a, b) =>
      regularOMalo(b) - regularOMalo(a) ||
      totalTema(b) - totalTema(a) ||
      a.tema.localeCompare(b.tema),
  );
}

// ¿Qué? El primero del ranking, solo si de verdad tiene alguna auditoría Regular o Malo.
export function temaAReforzar(temas: TemaDesempeno[]): TemaDesempeno | null {
  const primero = rankingTemas(temas)[0];
  return primero && regularOMalo(primero) > 0 ? primero : null;
}

// ¿Qué? Cuántas auditorías del período salieron Bueno.
export const totalBuenas = (desempeno: DesempenoConjunto): number =>
  desempeno.semanas.reduce((suma, s) => suma + s.bueno, 0);

// ¿Qué? El lunes de la semana más reciente con auditorías; si ninguna tiene, el de la semana en curso (la última del
//       período).
// ¿Para qué? Es la semana que se abre sola debajo de la gráfica.
export function lunesInicial(semanas: SemanaDesempeno[]): string | null {
  const conAuditorias = [...semanas].reverse().find((s) => totalSemana(s) > 0);
  return (conAuditorias ?? semanas[semanas.length - 1])?.lunes ?? null;
}

// ¿Qué? Extremos de una semana, ya escritos («14 sep» y «20 sep»), de lunes a domingo.
export function rangoSemana(lunes: string, idioma?: string): { desde: string; hasta: string } {
  const domingo = domingoDeLunesUTC(lunes).toISOString().slice(0, 10);
  return { desde: formatearDiaMes(lunes, idioma), hasta: formatearDiaMes(domingo, idioma) };
}

// ¿Qué? El lunes («2026-12-21») de la semana de Bogotá en la que cae un instante.
// ¿Para qué? «Mis auditorías» agrupa con el mismo corte de lunes a domingo que la gráfica de Desempeño (lo hace el backend).
// ¿Impacto? Bogotá es UTC−5 todo el año, por eso basta restar cinco horas.
export function lunesDeBogota(instante: string | number): string {
  const d = new Date(new Date(instante).getTime() - 5 * 60 * 60 * 1000);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

// ¿Qué? El título de la semana de una auditoría: «Esta semana», «Semana pasada» o «Del 7 dic al 13 dic».
export function tituloDeSemana(
  instante: string,
  t: (clave: string, opciones?: Record<string, unknown>) => string,
): string {
  const lunes = lunesDeBogota(instante);
  if (lunes === lunesDeBogota(Date.now())) return t("auditorias.estaSemana");
  if (lunes === lunesDeBogota(Date.now() - 7 * 24 * 60 * 60 * 1000)) {
    return t("auditorias.semanaPasada");
  }
  return t("auditorias.semanaRango", rangoSemana(lunes));
}
