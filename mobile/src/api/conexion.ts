import { useSyncExternalStore } from "react";

// ¿Qué? Si la app puede hablar con el servidor, según cómo salieron las últimas peticiones.
// ¿Para qué? Mostrar la franja roja de «Sin conexión con el servidor» (FranjaSinConexion) en cualquier pantalla,
//           y quitarla sola cuando una petición vuelve a funcionar. Es lo mismo que hace la web con
//           ServerErrorBanner; no se agrega una librería para leer el estado de la red.
// ¿Impacto? Lo actualiza el interceptor de api/cliente.ts: una petición sin respuesta (sin red, servidor
//           apagado o tiempo agotado) marca «sin conexión»; cualquier respuesta del servidor, incluso un error
//           403 o 500, la quita porque el servidor sí contestó.
let sinConexion = false;
const oyentes = new Set<() => void>();

export function marcarConexion(hayConexion: boolean): void {
  if (sinConexion === !hayConexion) return;
  sinConexion = !hayConexion;
  oyentes.forEach((avisar) => avisar());
}

function suscribirse(avisar: () => void): () => void {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
}

export function useSinConexion(): boolean {
  return useSyncExternalStore(
    suscribirse,
    () => sinConexion,
    () => false,
  );
}
