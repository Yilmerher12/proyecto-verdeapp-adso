import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { contarSolicitudesPendientes, contarUsuarios } from "@/admin-sistema/api";
import { PESTANAS_USUARIOS, type PestanaUsuarios } from "@/admin-sistema/reglas";

export type ConteoPorPestana = Partial<Record<PestanaUsuarios, number>>;

// ¿Qué? Pide lo que necesita el Inicio del Administrador del Sistema: cuántos usuarios hay en cada pestaña, cuántos están inactivos y
//       cuántas solicitudes están pendientes. Son 8 peticiones juntas, cada una por separado.
// ¿Para qué? Es lo que hace `AdminDashboard.tsx` de la web (los 3 totales, el número de «Inactivos» y la franja de pendientes). La web lo
//           repite cada 20 segundos; aquí se pide al abrir, al volver a primer plano y cada vez que la pantalla vuelve a verse (por
//           ejemplo después de activar o desactivar a alguien en su ficha).
// ¿Impacto? Cada número se guarda por separado (`allSettled`): si uno falla, ese queda sin número (`undefined`) y los demás se pintan
//           igual; ninguno bloquea la lista de usuarios. `pendientes` es null mientras no se sabe, para no confundirlo con «cero».
export function useTotalesAdmin() {
  const [totales, setTotales] = useState<ConteoPorPestana>({});
  const [inactivos, setInactivos] = useState<ConteoPorPestana>({});
  const [pendientes, setPendientes] = useState<number | null>(null);
  const pedirRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let activo = true;
    async function pedir() {
      const [todos, inactivosPedidos, solicitudes] = await Promise.all([
        Promise.allSettled(PESTANAS_USUARIOS.map((p) => contarUsuarios(p))),
        Promise.allSettled(PESTANAS_USUARIOS.map((p) => contarUsuarios(p, true))),
        Promise.allSettled([contarSolicitudesPendientes()]),
      ]);
      if (!activo) return;
      const alMapa = (resultados: PromiseSettledResult<number>[]): ConteoPorPestana =>
        Object.fromEntries(
          PESTANAS_USUARIOS.flatMap((p, i) => {
            const r = resultados[i];
            return r.status === "fulfilled" ? [[p, r.value]] : [];
          }),
        );
      setTotales(alMapa(todos));
      setInactivos(alMapa(inactivosPedidos));
      if (solicitudes[0].status === "fulfilled") setPendientes(solicitudes[0].value);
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

  // ¿Qué? La misma función en cada dibujo de la pantalla, para usarla como dependencia de `useFocusEffect` sin que se repita sin parar.
  const recargar = useCallback(() => pedirRef.current(), []);

  return { totales, inactivos, pendientes, recargar };
}
