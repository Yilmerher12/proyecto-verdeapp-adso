import { useEffect, useRef, useState } from "react";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";

export type AuditoriaConjunto = components["schemas"]["AuditoriaConjuntoResponse"];

// ¿Qué? Las auditorías de una o varias semanas, pedidas una vez cada una y recordadas mientras la pantalla esté abierta.
// ¿Para qué? Es la lista de la pestaña «Semana elegida» (y, con pocas auditorías, la lista de todo el período): al tocar otra
//           semana, volver a una ya vista no pide nada. Cada valor es `undefined` (cargando), `null` (falló) o la lista.
// ¿Impacto? `GET /auditorias-conjunto/desempeno/semana?lunes=...`. `lunes` es la fecha de calendario de esa semana en
//           Bogotá, tal como la devolvió el desempeño. Lo recordado se guarda con el conjunto y el número de recarga en la clave, así que cambiar de conjunto o recargar lo deja
//           atrás sin borrar nada a mano. `recargar` vuelve a pedir todo.
export function useAuditoriasPorSemana(lunes: string[], idConjunto: string | undefined) {
  const [listas, setListas] = useState<Record<string, AuditoriaConjunto[] | null>>({});
  const [intento, setIntento] = useState(0);
  const pedidas = useRef(new Set<string>());
  const llave = lunes.join(",");
  const prefijo = `${idConjunto ?? ""}|${intento}|`;

  useEffect(() => {
    for (const dia of llave ? llave.split(",") : []) {
      const k = prefijo + dia;
      if (pedidas.current.has(k)) continue;
      pedidas.current.add(k);
      api
        .get<AuditoriaConjunto[]>("/api/v1/auditorias-conjunto/desempeno/semana", {
          params: { lunes: dia, id_conjunto: idConjunto },
        })
        .then(({ data }) => setListas((previas) => ({ ...previas, [k]: data })))
        .catch(() => setListas((previas) => ({ ...previas, [k]: null })));
    }
  }, [llave, idConjunto, prefijo]);

  return {
    deSemana: (dia: string | null): AuditoriaConjunto[] | null | undefined =>
      dia ? listas[prefijo + dia] : undefined,
    recargar: () => setIntento((n) => n + 1),
  };
}
