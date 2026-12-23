import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { api } from "@/api/cliente";
import { alEnviarAuditoria } from "@/hooks/cambios-de-auditorias";
import type { components } from "@/api/esquema-api";
import type { ConjuntoAutorizado, EstadoRecicladorConjunto } from "@/reciclador/reglas";

export type Invitacion = components["schemas"]["InvitacionPendienteRecicladorResponse"];
type UltimaAuditoria = components["schemas"]["UltimaAuditoriaConjuntoResponse"];

// ¿Qué? Pide lo que necesita el Inicio del Reciclador: sus invitaciones, los conjuntos donde está autorizado, su estado en cada
//       uno y la fecha de su última auditoría en cada uno. Las cuatro peticiones van juntas.
// ¿Para qué? Es lo mismo que `cargarDatos` del panel de la web, sin las notificaciones (en la app viven en la campana). La web lo
//           repite cada 20 segundos; aquí se pide al abrir, al volver a primer plano y al deslizar hacia abajo.
// ¿Impacto? Cada petición guarda su resultado por separado (`allSettled`): si una falla conserva su último dato bueno y las otras se
//           pintan igual (issue #406 de la web). `error` guarda el primer fallo de la última carga, o null si todo salió bien.
export function useInicioReciclador() {
  const [invitaciones, setInvitaciones] = useState<Invitacion[]>([]);
  const [conjuntos, setConjuntos] = useState<ConjuntoAutorizado[]>([]);
  const [estados, setEstados] = useState<EstadoRecicladorConjunto[]>([]);
  const [ultimas, setUltimas] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [cargando, setCargando] = useState(true);
  const pedirRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let activo = true;
    async function pedir() {
      const [inv, conj, est, ult] = await Promise.allSettled([
        api.get<Invitacion[]>("/api/v1/reciclador-conjunto/mis-invitaciones"),
        api.get<ConjuntoAutorizado[]>("/api/v1/reciclador-conjunto/mis-conjuntos-autorizados"),
        api.get<EstadoRecicladorConjunto[]>("/api/v1/notificaciones/mi-estado-reciclador"),
        api.get<UltimaAuditoria[]>("/api/v1/auditorias-conjunto/mias/ultimas"),
      ]);
      if (!activo) return;
      if (inv.status === "fulfilled") setInvitaciones(inv.value.data);
      if (conj.status === "fulfilled") setConjuntos(conj.value.data);
      if (est.status === "fulfilled") setEstados(est.value.data);
      if (ult.status === "fulfilled") {
        // Se mezcla con lo que ya había: si el servidor aún no trae la auditoría recién enviada, no se pierde el «al día».
        setUltimas((antes) => ({
          ...antes,
          ...Object.fromEntries(
            ult.value.data.map((u) => [u.id_conjunto_residencial, u.ultima_auditoria]),
          ),
        }));
      }
      const fallo = [inv, conj, est, ult].find((r) => r.status === "rejected");
      setError(fallo?.status === "rejected" ? fallo.reason : null);
      setCargando(false);
    }
    pedirRef.current = pedir;
    void pedir();
    const suscripcion = AppState.addEventListener("change", (nuevo) => {
      if (nuevo === "active") void pedir();
    });
    // Al enviar una auditoría el conjunto pasa a «al día» al instante; luego se confirma con lo que diga el servidor.
    const alEnviar = alEnviarAuditoria((idConjunto) => {
      setUltimas((antes) => ({ ...antes, [idConjunto]: new Date().toISOString() }));
      void pedir();
    });
    return () => {
      activo = false;
      suscripcion.remove();
      alEnviar();
    };
  }, []);

  // ¿Qué? La misma función en cada dibujo de la pantalla.
  // ¿Para qué? Una pantalla la puede usar como dependencia (`useFocusEffect`): si cambiara cada vez, volvería a ejecutarse sin parar.
  const recargar = useCallback(() => pedirRef.current(), []);

  return {
    invitaciones,
    conjuntos,
    estados,
    ultimas,
    error,
    cargando,
    recargar,
  };
}
