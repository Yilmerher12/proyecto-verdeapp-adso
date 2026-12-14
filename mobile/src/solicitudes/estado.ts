// ¿Qué? Un aviso interno: «una solicitud cambió» (se respondió, cambió de estado o prioridad, o se aprobó o rechazó una desvinculación).
// ¿Para qué? El número de pendientes del botón «Solicitudes» y la lista de soporte viven en pantallas distintas. Al resolver algo, el número
//           debe bajar y la lista debe volver a pedirse sin esperar a que la app vuelva a primer plano.
// ¿Impacto? Es lo mismo que `admin-sistema/estado.ts`: en la app no existe `window`, por eso es una lista de funciones. Quien se
//           suscribe lo hace al abrirse; si no está abierto, el aviso se pierde y pide los datos al abrirse.
type Oyente = () => void;
const oyentes = new Set<Oyente>();

export function avisarCambioDeSolicitudes(): void {
  oyentes.forEach((oyente) => oyente());
}

export function alCambiarSolicitudes(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}
