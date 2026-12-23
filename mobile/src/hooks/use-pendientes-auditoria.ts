import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "@/api/cliente";
import { alEnviarAuditoria } from "@/hooks/cambios-de-auditorias";
import type { components } from "@/api/esquema-api";
import type { ConjuntoAutorizado } from "@/reciclador/reglas";

type UltimaAuditoria = components["schemas"]["UltimaAuditoriaConjuntoResponse"];

// ¿Qué? Los conjuntos del Reciclador y la fecha de su última auditoría en cada uno.
// ¿Para qué? La pantalla «Auditorías» dice por conjunto si la de esta semana está pendiente o ya se envió, con las mismas dos
//           peticiones del Inicio (`mis-conjuntos-autorizados` y `mias/ultimas`), sin pedir las invitaciones ni el estado.
// ¿Impacto? Si una petición falla conserva el último dato bueno y deja `error` con el motivo; la pantalla avisa y ofrece
//           «Reintentar». `recargar()` vuelve a pedir y se usa al volver a la pantalla después de enviar una auditoría.
export function usePendientesAuditoria() {
  const [conjuntos, setConjuntos] = useState<ConjuntoAutorizado[]>([]);
  const [ultimas, setUltimas] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [cargando, setCargando] = useState(true);
  const pedirRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let activo = true;
    async function pedir() {
      const [conj, ult] = await Promise.allSettled([
        api.get<ConjuntoAutorizado[]>("/api/v1/reciclador-conjunto/mis-conjuntos-autorizados"),
        api.get<UltimaAuditoria[]>("/api/v1/auditorias-conjunto/mias/ultimas"),
      ]);
      if (!activo) return;
      if (conj.status === "fulfilled") setConjuntos(conj.value.data);
      if (ult.status === "fulfilled") {
        // Se mezcla con lo que ya había: si el servidor aún no trae la auditoría recién enviada, no se pierde el «al día».
        setUltimas((antes) => ({
          ...antes,
          ...Object.fromEntries(
            ult.value.data.map((u) => [u.id_conjunto_residencial, u.ultima_auditoria]),
          ),
        }));
      }
      const fallo = [conj, ult].find((r) => r.status === "rejected");
      setError(fallo && fallo.status === "rejected" ? fallo.reason : null);
      setCargando(false);
    }
    pedirRef.current = pedir;
    void pedir();
    // Al enviar una auditoría el conjunto pasa a «al día» al instante; luego se confirma con lo que diga el servidor.
    const alEnviar = alEnviarAuditoria((idConjunto) => {
      setUltimas((antes) => ({ ...antes, [idConjunto]: new Date().toISOString() }));
      void pedir();
    });
    return () => {
      activo = false;
      alEnviar();
    };
  }, []);

  const recargar = useCallback(() => pedirRef.current(), []);

  return { conjuntos, ultimas, error, cargando, recargar };
}
