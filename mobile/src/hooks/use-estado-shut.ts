import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";

type EstadoShut = components["schemas"]["EstadoShutResponse"];

// ¿Qué? Si el SHUT (el cuarto de basuras) de mi conjunto está reportado como lleno y desde cuándo
//       (GET /api/v1/notificaciones/estado-shut).
// ¿Para qué? La tarjeta «Reportar SHUT lleno» del Inicio del Residente: cambia a «Ya reportado» y el botón se apaga.
// ¿Impacto? Se pide al abrir la pantalla y cada vez que la app vuelve a primer plano; `recargar` sirve para el gesto de
//           deslizar hacia abajo y para después de reportar. La web lo pide cada 20 segundos; aquí no hay un reloj
//           corriendo en segundo plano (gasta batería): el reciclador que lo marca libre se ve al volver a la app.
//           Si falla, conserva el último estado bueno y `error` queda en true para ofrecer «Reintentar».
export function useEstadoShut() {
  const [estado, setEstado] = useState<EstadoShut | null>(null);
  const [error, setError] = useState(false);
  const [cargando, setCargando] = useState(true);
  const pedirRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let activo = true;
    async function pedir() {
      try {
        const { data } = await api.get<EstadoShut>("/api/v1/notificaciones/estado-shut");
        if (!activo) return;
        setEstado(data);
        setError(false);
      } catch {
        if (activo) setError(true);
      } finally {
        if (activo) setCargando(false);
      }
    }
    pedirRef.current = pedir;
    void pedir();
    const suscripcion = AppState.addEventListener("change", (nuevo) => {
      if (nuevo === "active") void pedir();
    });
    return () => {
      activo = false;
      suscripcion.remove();
    };
  }, []);

  return { estado, error, cargando, recargar: () => pedirRef.current() };
}
