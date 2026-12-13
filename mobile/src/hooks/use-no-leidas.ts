import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { alCambiarNotificaciones } from "@/hooks/cambios-de-notificaciones";

// ¿Qué? Cuántas notificaciones sin leer tiene la persona (GET /api/v1/notificaciones/no-leidas-count).
// ¿Para qué? El número rojo de la campana del encabezado.
// ¿Impacto? Se pide al abrir la pantalla, cada vez que la app vuelve a primer plano (por ejemplo, tras
//           mirar otra app) y cada vez que la lista de notificaciones avisa de un cambio. Si la petición falla (sin conexión, servidor caído) se queda con el último
//           número y no muestra ningún error: el aviso de «sin conexión» es global y llega con los estados
//           comunes. Las notificaciones nuevas mientras la app está abierta se verán cuando haya push.
type Contador = components["schemas"]["ContadorNoLeidasResponse"];

export function useNoLeidas(): number {
  const [cantidad, setCantidad] = useState(0);

  useEffect(() => {
    let activo = true;
    async function pedir() {
      try {
        const { data } = await api.get<Contador>("/api/v1/notificaciones/no-leidas-count");
        if (activo) setCantidad(data.count);
      } catch {
        // Se ignora a propósito: ver arriba.
      }
    }
    void pedir();
    const suscripcion = AppState.addEventListener("change", (estado) => {
      if (estado === "active") void pedir();
    });
    // Al leer o limpiar notificaciones en la lista, el número se vuelve a pedir al momento.
    const dejarDeOirCambios = alCambiarNotificaciones(() => void pedir());
    return () => {
      activo = false;
      suscripcion.remove();
      dejarDeOirCambios();
    };
  }, []);

  return cantidad;
}
