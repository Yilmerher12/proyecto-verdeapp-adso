import { useCallback, useEffect, useState } from "react";

import { pedirDesvinculaciones } from "@/solicitudes/api";
import type { SolicitudDesvinculacion } from "@/solicitudes/reglas";

// ¿Qué? Carga las solicitudes de desvinculación pendientes (el backend las manda todas juntas, sin paginar) y ofrece volver a pedirlas,
//       reintentar si falló y quitar una de la lista apenas se resuelve.
// ¿Para qué? Es la carga de `SolicitudesDesvinculacion.tsx` de la web. Son pocas (una por administrador que pide irse), por eso no se
//           pagina.
// ¿Impacto? `items` es `null` mientras llega la primera respuesta. Si una recarga posterior falla, la lista que ya se tenía se conserva y
//           `error` avisa: es mejor ver lo anterior que una pantalla vacía. `version` cambia cuando algo se resolvió y la lista debe
//           volver a pedirse; esa recarga es silenciosa (no muestra la silueta de nuevo).
export function useDesvinculaciones(version: number) {
  const [items, setItems] = useState<SolicitudDesvinculacion[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [refrescando, setRefrescando] = useState(false);
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let vigente = true;
    pedirDesvinculaciones()
      .then((datos) => {
        if (!vigente) return;
        setItems(datos);
        setError(null);
        setRefrescando(false);
      })
      .catch((fallo) => {
        if (!vigente) return;
        setError(fallo);
        setRefrescando(false);
      });
    return () => {
      vigente = false;
    };
  }, [version, recarga]);

  const reintentar = useCallback(() => {
    setError(null);
    setItems(null);
    setRecarga((r) => r + 1);
  }, []);

  const refrescar = useCallback(() => {
    setRefrescando(true);
    setRecarga((r) => r + 1);
  }, []);

  const quitar = useCallback(
    (id: string) => setItems((actual) => actual?.filter((s) => s.id !== id) ?? actual),
    [],
  );

  return { items, error, refrescando, reintentar, refrescar, quitar };
}
