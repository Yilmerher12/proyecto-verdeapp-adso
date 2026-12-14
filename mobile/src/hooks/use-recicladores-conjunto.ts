import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";

export type RecicladorAutorizado = components["schemas"]["RecicladorAutorizadoResponse"];
export type InvitacionEnviada = components["schemas"]["InvitacionRecicladorResponse"];

// ¿Qué? Los recicladores autorizados de un conjunto y las invitaciones que se les enviaron
//       (GET /api/v1/reciclador-conjunto/mi-conjunto/{id}/autorizados y .../invitaciones).
// ¿Para qué? La pestaña «Recicladores» del detalle de un conjunto. Son las dos listas de RecicladoresConjunto.tsx de la web.
// ¿Impacto? Las dos listas se piden por separado: si una falla, la otra se ve igual (`errorAutorizados`, `errorInvitaciones`).
//           Ninguna está paginada en el backend. `recargar` es la misma función en cada dibujo, para poder usarla en
//           `useFocusEffect` (al volver de «Invitar reciclador») sin que se ejecute sin parar.
export function useRecicladoresConjunto(idConjunto: string) {
  const [autorizados, setAutorizados] = useState<RecicladorAutorizado[]>([]);
  const [invitaciones, setInvitaciones] = useState<InvitacionEnviada[]>([]);
  const [errorAutorizados, setErrorAutorizados] = useState<unknown>(null);
  const [errorInvitaciones, setErrorInvitaciones] = useState<unknown>(null);
  const [cargando, setCargando] = useState(true);
  const pedirRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let activo = true;
    async function pedir() {
      const base = `/api/v1/reciclador-conjunto/mi-conjunto/${idConjunto}`;
      const [aut, inv] = await Promise.allSettled([
        api.get<RecicladorAutorizado[]>(`${base}/autorizados`),
        api.get<InvitacionEnviada[]>(`${base}/invitaciones`),
      ]);
      if (!activo) return;
      if (aut.status === "fulfilled") setAutorizados(aut.value.data);
      if (inv.status === "fulfilled") setInvitaciones(inv.value.data);
      setErrorAutorizados(aut.status === "rejected" ? aut.reason : null);
      setErrorInvitaciones(inv.status === "rejected" ? inv.reason : null);
      setCargando(false);
    }
    pedirRef.current = pedir;
    void pedir();
    return () => {
      activo = false;
    };
  }, [idConjunto]);

  const recargar = useCallback(() => pedirRef.current(), []);

  return { autorizados, invitaciones, errorAutorizados, errorInvitaciones, cargando, recargar };
}
