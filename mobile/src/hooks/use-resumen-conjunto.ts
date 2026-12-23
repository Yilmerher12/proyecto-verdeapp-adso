import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import {
  temaAReforzar,
  totalBuenas,
  type NivelDesempeno,
  type SemanaDesempeno,
} from "@/desempeno/calculos";

type Desempeno = components["schemas"]["DesempenoConjuntoResponse"];
type Historial = components["schemas"]["AuditoriasListResponse"];

// ¿Qué? El resumen de las últimas 8 semanas de mi conjunto: total, cuántas salieron Bueno, el nivel de cada semana, el de
//       la última auditoría y el tema a reforzar.
// ¿Para qué? La tarjeta de desempeño del Inicio del Residente («un punto por semana», issue #887).
// ¿Impacto? Son dos peticiones: `GET /auditorias-conjunto/desempeno?semanas=8` y
//           `GET /auditorias-conjunto/historial?limit=1` (la más reciente, porque viene ordenada de nueva a antigua).
//           El Residente solo tiene un conjunto, así que no se manda `id_conjunto`. La última auditoría puede ser
//           anterior al período de 8 semanas: solo se muestra si hay auditorías en el período, como la web.
//           Se pide al abrir la pantalla, al volver a primer plano y con `recargar`, que devuelve false si falla.
export type ResumenConjunto = {
  total: number;
  buenas: number;
  semanas: { lunes: string; nivel: NivelDesempeno | null }[];
  ultima: NivelDesempeno | null;
  temaAReforzar: string | null;
};

// ¿Qué? El punto de una semana lleva su PEOR nivel (un Bueno y un Regular dan Regular); sin auditorías, null.
export function peorNivel(semana: SemanaDesempeno): NivelDesempeno | null {
  if (semana.malo > 0) return "DEFICIENTE";
  if (semana.regular > 0) return "REGULAR";
  return semana.bueno > 0 ? "BUENA" : null;
}

export const SEMANAS_DEL_RESUMEN = 8;

export function useResumenConjunto() {
  const [resumen, setResumen] = useState<ResumenConjunto | null>(null);
  const [error, setError] = useState(false);
  const [cargando, setCargando] = useState(true);
  const pedirRef = useRef<() => Promise<boolean>>(async () => true);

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
        if (!activo) return true;
        setResumen({
          total: desempeno.total,
          buenas: totalBuenas(desempeno),
          semanas: desempeno.semanas.map((s) => ({ lunes: s.lunes, nivel: peorNivel(s) })),
          ultima: desempeno.total > 0 ? (historial.items[0]?.nivel_desempeno ?? null) : null,
          temaAReforzar: temaAReforzar(desempeno.temas)?.tema ?? null,
        });
        setError(false);
        return true;
      } catch {
        if (activo) setError(true);
        return false;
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
