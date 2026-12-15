// ¿Qué? Un aviso interno de «las notificaciones cambiaron» entre la lista y la campana del encabezado.
// ¿Para qué? Al leer una notificación en la lista, el número rojo de la campana debe bajar al momento, sin
//           esperar a que la app vuelva a primer plano. La web hace lo mismo con un evento de `window`
//           (lib/notificationEvents.ts); en la app no existe `window`, por eso es una lista de funciones.
// ¿Impacto? `useNoLeidas` (un solo contador para toda la app) se suscribe y vuelve a pedir el número cada vez que alguien llama a
//           `avisarCambioDeNotificaciones`; varios avisos seguidos se juntan en una sola petición.
const oyentes = new Set<() => void>();

export function avisarCambioDeNotificaciones(): void {
  oyentes.forEach((oyente) => oyente());
}

export function alCambiarNotificaciones(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}
