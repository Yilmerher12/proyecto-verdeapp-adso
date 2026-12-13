import { useEffect, useState } from "react";

import { api } from "@/api/cliente";
import type { Comunicado } from "@/comunicados/organizar";

// ¿Qué? Pide los comunicados activos de la persona (los de todos sus conjuntos) de una sola vez.
// ¿Para qué? Es `verFeedComunicados` de la web: lo usan el Residente (un conjunto) y el Reciclador (varios).
// ¿Impacto? `GET /comunicados/feed` devuelve TODOS los activos sin paginar (paginarlo pide un cambio del backend; hoy
//           son pocos). `recargar` vuelve a pedir sin vaciar lo que ya se ve. Si falla, `error` trae el motivo para
//           elegir el estado común (sin permiso, servidor o «No se pudo cargar»).
type Respuesta = { comunicados: Comunicado[]; error: unknown };

export function useComunicados() {
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    async function pedir() {
      try {
        const { data } = await api.get<Comunicado[]>("/api/v1/comunicados/feed");
        if (vigente) setRespuesta({ comunicados: data, error: null });
      } catch (error) {
        if (vigente) setRespuesta({ comunicados: [], error });
      }
    }
    void pedir();
    return () => {
      vigente = false;
    };
  }, [intento]);

  return {
    cargando: respuesta === null,
    comunicados: respuesta?.comunicados ?? [],
    error: respuesta?.error ?? null,
    recargar: () => setIntento((n) => n + 1),
  };
}
