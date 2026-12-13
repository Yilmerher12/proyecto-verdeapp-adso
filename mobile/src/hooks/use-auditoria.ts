import { useEffect, useRef, useState } from "react";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";

export type Auditoria = components["schemas"]["AuditoriaConjuntoResponse"];

// ¿Qué? Pide una auditoría por su id (`GET /auditorias-conjunto/{id}`).
// ¿Para qué? La pantalla de detalle de una auditoría del historial.
// ¿Impacto? `auditoria` es `undefined` mientras carga. Si falla deja `error` (la pantalla distingue «no existe» de un fallo del
//           servidor) y `recargar()` vuelve a pedirla. El backend solo entrega la auditoría a quien puede verla (el Reciclador
//           que la envió, o el Residente y el Administrador de su conjunto).
export function useAuditoria(id: string) {
  const [auditoria, setAuditoria] = useState<Auditoria | undefined>(undefined);
  const [error, setError] = useState<unknown>(null);
  const pedirRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let activo = true;
    async function pedir() {
      try {
        const { data } = await api.get<Auditoria>(`/api/v1/auditorias-conjunto/${id}`);
        if (!activo) return;
        setAuditoria(data);
        setError(null);
      } catch (fallo) {
        if (activo) setError(fallo);
      }
    }
    pedirRef.current = pedir;
    void pedir();
    return () => {
      activo = false;
    };
  }, [id]);

  return {
    auditoria,
    error,
    recargar: () => {
      setError(null);
      return pedirRef.current();
    },
  };
}
