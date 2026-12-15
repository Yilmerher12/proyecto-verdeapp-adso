import { useSyncExternalStore } from "react";
import { AppState } from "react-native";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { alCambiarNotificaciones } from "@/hooks/cambios-de-notificaciones";

// ¿Qué? Cuántas notificaciones sin leer tiene la persona (GET /api/v1/notificaciones/no-leidas-count).
// ¿Para qué? El número rojo de la campana del encabezado.
// ¿Impacto? Hay UN solo contador para toda la app (issue #825). Antes cada pantalla montaba su propio contador y cada uno hacía
//           la misma pregunta: al marcar leídas o volver de la cámara salían ráfagas de 11 a 16 peticiones idénticas, y cada
//           petición perdida por el Wi-Fi era una oportunidad de que saliera la franja roja de «sin conexión».
//           Ahora el número vive aquí, fuera de las pantallas: se pide cuando aparece la primera campana, cuando la app vuelve a
//           primer plano y cuando la lista avisa de un cambio. Si llegan varios avisos mientras una petición está en camino, se
//           juntan en una sola repetición. Si la petición falla se queda con el último número y no muestra error: el aviso
//           de «sin conexión» es global. Cuando se cierra la última campana (por ejemplo al cerrar sesión) el número se borra, para
//           que la persona siguiente no vea el de la anterior.
type Contador = components["schemas"]["ContadorNoLeidasResponse"];

let cantidad = 0;
const oyentes = new Set<() => void>();
// ¿Qué? Se suma cada vez que el contador se reinicia. Una respuesta que llega de una «vida» anterior se ignora.
let generacion = 0;
let enVuelo = false;
let repetir = false;
let dejarDeEscuchar: (() => void) | null = null;

async function pedir(): Promise<void> {
  if (enVuelo) {
    repetir = true;
    return;
  }
  enVuelo = true;
  const mia = generacion;
  try {
    const { data } = await api.get<Contador>("/api/v1/notificaciones/no-leidas-count");
    if (mia === generacion && data.count !== cantidad) {
      cantidad = data.count;
      oyentes.forEach((avisar) => avisar());
    }
  } catch {
    // Se ignora a propósito: ver arriba.
  } finally {
    enVuelo = false;
    if (repetir && oyentes.size > 0) {
      repetir = false;
      void pedir();
    }
  }
}

function suscribirse(avisar: () => void): () => void {
  oyentes.add(avisar);
  if (oyentes.size === 1) {
    void pedir();
    const suscripcion = AppState.addEventListener("change", (estado) => {
      if (estado === "active") void pedir();
    });
    // Al leer o limpiar notificaciones en la lista, el número se vuelve a pedir al momento.
    const dejarDeOirCambios = alCambiarNotificaciones(() => void pedir());
    dejarDeEscuchar = () => {
      suscripcion.remove();
      dejarDeOirCambios();
    };
  }
  return () => {
    oyentes.delete(avisar);
    if (oyentes.size === 0) {
      dejarDeEscuchar?.();
      dejarDeEscuchar = null;
      cantidad = 0;
      repetir = false;
      generacion += 1;
    }
  };
}

export function useNoLeidas(): number {
  return useSyncExternalStore(
    suscribirse,
    () => cantidad,
    () => 0,
  );
}
