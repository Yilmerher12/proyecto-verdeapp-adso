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

// ¿Qué? Con menos comunicados que estos no se muestran el filtro ni las secciones «Esta semana» y «Anteriores».
// ¿Para qué? Con dos o tres comunicados, separarlos solo agrega ruido. Es el mismo número que usa la web.
export const MINIMO_PARA_ORGANIZAR = 4;

// ¿Qué? Cuántos urgentes se fijan arriba como máximo; los demás siguen en la lista por fecha.
// ¿Para qué? Si todo es urgente, nada lo es: fijar sin tope enterraría el resto del feed.
export const MAXIMO_URGENTES_FIJADOS = 3;

const MS_POR_SEMANA = 7 * 24 * 60 * 60 * 1000;

export type ComunicadosOrganizados = {
  fijados: Comunicado[];
  estaSemana: Comunicado[];
  anteriores: Comunicado[];
};

// ¿Qué? Ordena los comunicados del más nuevo al más viejo, fija los urgentes arriba y separa el resto en «esta semana»
//       (últimos 7 días) y «anteriores». Con `tipo` deja solo ese tipo antes de organizar.
// ¿Para qué? Es `organizarComunicados` de la web (fe/src/lib/organizarComunicados.ts): la app y la web ordenan igual.
// ¿Impacto? `ahora` solo se pasa en las pruebas. No cambia la lista que recibe. Un comunicado urgente que no entra en
//           los fijados sigue en «esta semana» o «anteriores» según su fecha.
export function organizarComunicados(
  comunicados: Comunicado[],
  tipo: TipoComunicado | null = null,
  ahora: Date = new Date(),
): ComunicadosOrganizados {
  const filtrados = (tipo ? comunicados.filter((c) => c.tipo === tipo) : comunicados)
    .slice()
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const fijados = filtrados.filter((c) => c.tipo === "URGENTE").slice(0, MAXIMO_URGENTES_FIJADOS);
  const resto = filtrados.filter((c) => !fijados.includes(c));

  const limite = ahora.getTime() - MS_POR_SEMANA;
  return {
    fijados,
    estaSemana: resto.filter((c) => new Date(c.created_at).getTime() >= limite),
    anteriores: resto.filter((c) => new Date(c.created_at).getTime() < limite),
  };
}
