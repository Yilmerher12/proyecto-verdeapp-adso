import { useEffect, useRef, useState } from "react";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { temasAuditables } from "@/auditoria/temas";

type Contenido = components["schemas"]["ContenidoEducativoResponse"];

// ¿Qué? Los temas que se pueden elegir al auditar, sacados del catálogo educativo (`GET /contenido-educativo`).
// ¿Para qué? El campo «Tema relacionado» del formulario de auditoría.
// ¿Impacto? `temas` es `undefined` mientras carga. Si falla deja `error` y `recargar()` vuelve a pedir: sin temas no se puede
//           enviar la auditoría, así que el formulario ofrece «Reintentar» en vez de quedarse con la lista vacía.
export function useTemasAuditoria() {
  const [temas, setTemas] = useState<string[] | undefined>(undefined);
  const [error, setError] = useState<unknown>(null);
  const pedirRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let activo = true;
    async function pedir() {
      try {
        const { data } = await api.get<Contenido[]>("/api/v1/contenido-educativo");
        if (!activo) return;
        setTemas(temasAuditables(data));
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
  }, []);

  return {
    temas,
    error,
    recargar: () => {
      setError(null);
      return pedirRef.current();
    },
  };
}
