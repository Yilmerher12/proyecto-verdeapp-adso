import { useEffect, useState } from "react";

import { api } from "@/api/cliente";
import type { DesempenoConjunto } from "@/desempeno/calculos";

// ¿Qué? Pide el desempeño semanal de un conjunto: total de auditorías del período, conteos Bueno/Regular/Malo por semana y por tema.
// ¿Para qué? Es la carga de datos del panel de Desempeño (`obtenerDesempeno` en la web). El Residente no manda conjunto (el
//           backend usa el suyo); el Administrador de Conjunto sí mandará `idConjunto` cuando reutilice el panel.
// ¿Impacto? `GET /auditorias-conjunto/desempeno?semanas=N`. Al cambiar el conjunto o el período se pide de nuevo y una
//           respuesta tardía del anterior se descarta. `recargar` vuelve a pedir sin vaciar lo que ya se ve. Si falla,
//           `error` trae el motivo para elegir el estado común (sin permiso, servidor o «No se pudo cargar»).
type Respuesta = { clave: string; datos: DesempenoConjunto | null; error: unknown };

export function useDesempeno(idConjunto: string | undefined, semanas: number) {
  const clave = `${idConjunto ?? ""}|${semanas}`;
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    async function pedir() {
      try {
        const { data } = await api.get<DesempenoConjunto>("/api/v1/auditorias-conjunto/desempeno", {
          params: { semanas, id_conjunto: idConjunto },
        });
        if (vigente) setRespuesta({ clave, datos: data, error: null });
      } catch (error) {
        if (vigente) setRespuesta({ clave, datos: null, error });
      }
    }
    void pedir();
    return () => {
      vigente = false;
    };
  }, [clave, idConjunto, semanas, intento]);

  const actual = respuesta?.clave === clave ? respuesta : null;
  return {
    cargando: !actual,
    datos: actual?.datos ?? null,
    error: actual?.error ?? null,
    recargar: () => setIntento((n) => n + 1),
  };
}
