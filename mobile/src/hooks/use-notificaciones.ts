import { useCallback, useEffect, useState } from "react";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { avisarCambioDeNotificaciones } from "@/hooks/cambios-de-notificaciones";

export type Notificacion = components["schemas"]["NotificacionResponse"];

type Estado = "cargando" | "listo" | "error";

// Cuántas devuelve el backend como máximo (`listar_mis_notificaciones`).
const TOPE_DEL_SERVIDOR = 30;

// ¿Qué? Las notificaciones de la persona (GET /api/v1/notificaciones/mis-notificaciones) y la acción de
//       marcar una como leída (POST /api/v1/notificaciones/{id}/leer).
// ¿Para qué? Es la lista de la campana. El backend devuelve las últimas 30 de una vez, sin paginar, por eso no se usa
//           `usePaginado`.
// ¿Impacto? Marcar como leída cambia la fila al instante y confirma con el servidor; si el servidor falla, la fila
//           vuelve a «Nueva» y la pantalla puede avisar. Después de cualquier cambio se avisa a la campana para que
//           baje su número.
export function useNotificaciones() {
  const [items, setItems] = useState<Notificacion[]>([]);
  // ¿Qué? Si la última respuesta del servidor trajo TODAS las notificaciones (menos de 30).
  // ¿Para qué? «Borrar leídas» borra también las que no llegaron: solo con la lista completa se puede decir cuántas son.
  //           Se decide con lo que respondió el servidor, no con `items`, que se acorta al borrar aquí.
  const [completa, setCompleta] = useState(false);
  const [estado, setEstado] = useState<Estado>("cargando");
  const [error, setError] = useState<unknown>(null);
  const [recargando, setRecargando] = useState(false);
  const [intento, setIntento] = useState(0);

  // ¿Qué? Primera carga y «Reintentar»: cada vez que `intento` sube se vuelve a pedir la lista.
  useEffect(() => {
    let activo = true;
    api
      .get<Notificacion[]>("/api/v1/notificaciones/mis-notificaciones")
      .then(({ data }) => {
        if (!activo) return;
        setItems(data);
        setCompleta(data.length < TOPE_DEL_SERVIDOR);
        setError(null);
        setEstado("listo");
      })
      .catch((fallo: unknown) => {
        if (!activo) return;
        setError(fallo);
        setEstado("error");
      });
    return () => {
      activo = false;
    };
  }, [intento]);

  function reintentar() {
    setEstado("cargando");
    setIntento((n) => n + 1);
  }

  // ¿Qué? Recarga con el dedo. Si falla se queda lo que ya se veía, sin mostrar el error de pantalla completa, y
  //       devuelve false para que la pantalla pueda avisar. Si sale bien, también quita el error de la primera carga.
  // ¿Impacto? Es la misma función en cada dibujo (solo usa `setState` y `api`), para poder usarla como dependencia de
  //           `useFocusEffect` sin que se ejecute sin parar (la usan el Inicio del Residente y el del Administrador de Conjunto).
  const recargar = useCallback(async () => {
    setRecargando(true);
    try {
      const { data } = await api.get<Notificacion[]>("/api/v1/notificaciones/mis-notificaciones");
      setItems(data);
      setCompleta(data.length < TOPE_DEL_SERVIDOR);
      setError(null);
      setEstado("listo");
      return true;
    } catch {
      return false;
    } finally {
      setRecargando(false);
    }
  }, []);

  // ¿Qué? Marca una notificación como leída. Devuelve false si el servidor la rechazó.
  async function marcarLeida(id: string): Promise<boolean> {
    const antes = items;
    setItems((actuales) => actuales.map((n) => (n.id === id ? { ...n, leida: true } : n)));
    try {
      await api.post(`/api/v1/notificaciones/${id}/leer`, {});
      avisarCambioDeNotificaciones();
      return true;
    } catch {
      setItems(antes);
      return false;
    }
  }

  // ¿Qué? Marca todas como leídas (POST /marcar-todas-leidas). Devuelve false si el servidor la rechazó.
  async function marcarTodasLeidas(): Promise<boolean> {
    const antes = items;
    setItems((actuales) => actuales.map((n) => ({ ...n, leida: true })));
    try {
      await api.post("/api/v1/notificaciones/marcar-todas-leidas", {});
      avisarCambioDeNotificaciones();
      return true;
    } catch {
      setItems(antes);
      return false;
    }
  }

  // ¿Qué? Quita de la lista las ya leídas (DELETE /limpiar-leidas). Devuelve false si el servidor la rechazó.
  // ¿Impacto? Solo las quita del feed de esta persona; no cambia el número de la campana, que cuenta las no leídas.
  async function limpiarLeidas(): Promise<boolean> {
    const antes = items;
    setItems((actuales) => actuales.filter((n) => !n.leida));
    try {
      await api.delete("/api/v1/notificaciones/limpiar-leidas");
      return true;
    } catch {
      setItems(antes);
      return false;
    }
  }

  return {
    items,
    completa,
    estado,
    error,
    recargando,
    reintentar,
    recargar,
    marcarLeida,
    marcarTodasLeidas,
    limpiarLeidas,
  };
}
