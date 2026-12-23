import type { components } from "@/api/esquema-api";

export type TipoComunicado =
  "INFORMATIVO" | "URGENTE" | "CONVOCATORIA" | "MANTENIMIENTO" | "RECICLAJE";

// ¿Qué? Un comunicado tal como lo devuelve el backend, con `tipo` reducido a sus cinco valores conocidos.
// ¿Para qué? El esquema generado trae `tipo: string`; reducirlo deja que TypeScript avise si falta un tipo al escribir
//           colores o textos (única retocada permitida, ver «Contrato de la API» en CLAUDE.md).
export type Comunicado = Omit<components["schemas"]["ComunicadoResponse"], "tipo"> & {
  tipo: TipoComunicado;
};

// ¿Qué? Cómo se ordenan los tipos en el filtro: primero Urgente.
export const ORDEN_TIPOS: readonly TipoComunicado[] = [
  "URGENTE",
  "INFORMATIVO",
  "CONVOCATORIA",
  "MANTENIMIENTO",
  "RECICLAJE",
];

// ¿Qué? Con menos comunicados que estos no se muestra el filtro «Tipo».
// ¿Para qué? Con dos o tres comunicados, filtrar solo agrega ruido. Es el mismo número que usa la web.
export const MINIMO_PARA_FILTRAR = 4;

// ¿Qué? Los urgentes primero y después el resto, cada parte del más nuevo al más viejo. Con `tipo` deja solo ese tipo.
// ¿Para qué? Lo urgente se ve primero, como lo entrega el backend (issue #907). La web fija máximo 3 urgentes y separa
//           «Esta semana» y «Anteriores»; la app no.
// ¿Impacto? No cambia la lista que recibe.
export function ordenarComunicados(
  comunicados: Comunicado[],
  tipo: TipoComunicado | null = null,
): Comunicado[] {
  const urgente = (c: Comunicado) => Number(c.tipo === "URGENTE");
  return (tipo ? comunicados.filter((c) => c.tipo === tipo) : comunicados)
    .slice()
    .sort(
      (a, b) =>
        urgente(b) - urgente(a) ||
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
}
