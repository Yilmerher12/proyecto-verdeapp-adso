import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import type { ConjuntoAdministrado } from "@/admin-conjunto/cobertura";

type NoLeidas = components["schemas"]["NoLeidasDeConjuntoResponse"];

// ¿Qué? Los conjuntos que administra la persona y cuántos avisos sin leer tiene cada uno.
// ¿Para qué? El Inicio del Administrador de Conjunto (la lista y el detalle). Son las dos peticiones del panel de la web:
//           `conjunto-panel/mis-conjuntos` y `notificaciones/no-leidas-por-conjunto`.
// ¿Impacto? Se piden juntas con `allSettled`: si fallan los contadores se ven los conjuntos igual (sin números) y si fallan los
//           conjuntos, `error` trae el motivo. `recargar` es la misma función en cada dibujo, para poder usarla como dependencia
//           de `useFocusEffect` sin que se ejecute sin parar. `sinLeer` es un objeto id de conjunto → cantidad.
export function useConjuntosAdministrados() {
  const [conjuntos, setConjuntos] = useState<ConjuntoAdministrado[]>([]);
  const [sinLeer, setSinLeer] = useState<Record<string, number>>({});
  const [error, setError] = useState<unknown>(null);
  const [cargando, setCargando] = useState(true);
  const pedirRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let activo = true;
    async function pedir() {
      const [conj, noLeidas] = await Promise.allSettled([
        api.get<ConjuntoAdministrado[]>("/api/v1/conjunto-panel/mis-conjuntos"),
        api.get<NoLeidas[]>("/api/v1/notificaciones/no-leidas-por-conjunto"),
      ]);
      if (!activo) return;
      if (conj.status === "fulfilled") setConjuntos(conj.value.data);
      if (noLeidas.status === "fulfilled") {
        setSinLeer(
          Object.fromEntries(noLeidas.value.data.map((f) => [f.id_conjunto_residencial, f.count])),
        );
      }
      setError(conj.status === "rejected" ? conj.reason : null);
      setCargando(false);
    }
    pedirRef.current = pedir;
    void pedir();
    return () => {
      activo = false;
    };
  }, []);

  const recargar = useCallback(() => pedirRef.current(), []);

  return { conjuntos, sinLeer, error, cargando, recargar };
}
