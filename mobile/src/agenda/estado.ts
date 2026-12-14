import type { ItemAgenda } from "@/agenda/reglas";

// ¿Qué? Dos avisos internos de la Agenda entre sus pantallas (detalle, formulario y hoja «Descargar») y la lista.
// ¿Para qué? (1) Al agregar, archivar, restaurar o eliminar, la lista debe volver a pedir desde el principio y decir qué pasó
//           («Tema archivado»). (2) El detalle de un tema no tiene endpoint propio: usa lo que trajo la lista, guardado aquí al tocarlo.
// ¿Impacto? Es lo mismo que `comunicados/admin.ts`: en la app no existe `window`, por eso es una lista de funciones. La lista se
//           suscribe al abrirse; si no está abierta, el aviso se pierde y pide los datos al abrirse. Lo guardado vive solo mientras la
//           app está abierta: si el detalle se abre sin pasar por la lista, dice que el tema ya no está disponible.
export type CambioDeAgenda = {
  mensaje: string | null;
  // ¿Qué? Un tema que se acaba de archivar, para ofrecer «Deshacer» unos segundos.
  archivado?: ItemAgenda;
  // ¿Qué? A qué pestaña cambia la lista después del cambio (un tema restaurado vuelve a «Por tratar»).
  vista?: "pendientes" | "archivadas";
};

type Oyente = (cambio: CambioDeAgenda) => void;
const oyentes = new Set<Oyente>();

export function avisarCambioDeAgenda(
  mensaje: string | null = null,
  extra: Omit<CambioDeAgenda, "mensaje"> = {},
): void {
  oyentes.forEach((oyente) => oyente({ mensaje, ...extra }));
}

export function alCambiarAgenda(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

export type TemaElegido = { tema: ItemAgenda; idConjunto: string; nombreConjunto: string };
const elegidos = new Map<string, TemaElegido>();

export function elegirTema(elegido: TemaElegido): void {
  elegidos.set(elegido.tema.id, elegido);
}

export function temaElegido(id: string): TemaElegido | undefined {
  return elegidos.get(id);
}
