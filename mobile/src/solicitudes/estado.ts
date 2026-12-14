import type { SoporteItem } from "@/solicitudes/reglas";

// ¿Qué? Dos avisos internos de «Solicitudes» entre sus pantallas y la barra: (1) «una solicitud cambió» (se respondió, cambió de estado o
//       de prioridad, o se aprobó o rechazó una desvinculación) y (2) la consulta que se tocó en la lista, para abrir su detalle.
// ¿Para qué? (1) El número de pendientes del botón «Solicitudes» y las listas viven en pantallas distintas: al resolver algo, el número
//           debe bajar y la lista debe volver a pedirse sin esperar a que la app vuelva a primer plano, y decir qué pasó. (2) El detalle
//           de una consulta no tiene endpoint propio: usa lo que trajo la lista.
// ¿Impacto? Es lo mismo que `agenda/estado.ts`: en la app no existe `window`, por eso es una lista de funciones. Quien se suscribe lo
//           hace al abrirse; si no está abierto, el aviso se pierde y pide los datos al abrirse. Lo guardado vive solo mientras la app
//           está abierta: si el detalle se abre sin pasar por la lista, dice que la consulta ya no está disponible.
type Oyente = (mensaje: string | null) => void;
const oyentes = new Set<Oyente>();

export function avisarCambioDeSolicitudes(mensaje: string | null = null): void {
  oyentes.forEach((oyente) => oyente(mensaje));
}

export function alCambiarSolicitudes(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

const elegidas = new Map<string, SoporteItem>();

export function elegirSoporte(item: SoporteItem): void {
  elegidas.set(item.id, item);
}

export function soporteElegido(id: string): SoporteItem | undefined {
  return elegidas.get(id);
}
