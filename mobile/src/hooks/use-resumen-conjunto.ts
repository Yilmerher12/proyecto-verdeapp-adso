import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";

type Desempeno = components["schemas"]["DesempenoConjuntoResponse"];
type Historial = components["schemas"]["AuditoriasListResponse"];

// ¿Qué? Cuántas auditorías tuvo mi conjunto en un período fijo de 8 semanas, cuántas salieron Bueno y la fecha de la última.
// ¿Para qué? La tarjeta «Mi conjunto» del Inicio del Residente. Es el resumen del panel de Desempeño de la web
//           (`ResumenDesempeno`): «9 de 12 Bueno» y «Última auditoría».
// ¿Impacto? Son dos peticiones: `GET /auditorias-conjunto/desempeno?semanas=8` (total y Bueno por semana) y
//           `GET /auditorias-conjunto/historial?limit=1` (la más reciente, porque viene ordenada de nueva a antigua).
//           El Residente solo tiene un conjunto, así que no se manda `id_conjunto`. La fecha de la última puede ser
//           anterior al período de 8 semanas: solo se muestra si hay auditorías en el período, como la web.
//           Se pide al abrir la pantalla, al volver a primer plano y con `recargar`; si falla, `error` es true.
export type ResumenConjunto = { total: number; buenas: number; ultima: string | null };

export const SEMANAS_DEL_RESUMEN = 8;

export function useResumenConjunto() {
  const [resumen, setResumen] = useState<ResumenConjunto | null>(null);
  const [error, setError] = useState(false);
  const [cargando, setCargando] = useState(true);
  const pedirRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let activo = true;
    async function pedir() {
      try {
        const [{ data: desempeno }, { data: historial }] = await Promise.all([
          api.get<Desempeno>("/api/v1/auditorias-conjunto/desempeno", {
            params: { semanas: SEMANAS_DEL_RESUMEN },
          }),
          api.get<Historial>("/api/v1/auditorias-conjunto/historial", {
            params: { limit: 1, offset: 0 },
          }),
        ]);
        if (!activo) return;
        setResumen({
          total: desempeno.total,
          buenas: desempeno.semanas.reduce((suma, s) => suma + s.bueno, 0),
          ultima: desempeno.total > 0 ? (historial.items[0]?.created_at ?? null) : null,
        });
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

  return { resumen, error, cargando, recargar: () => pedirRef.current() };
}
