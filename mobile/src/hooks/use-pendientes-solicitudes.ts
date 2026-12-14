import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { contarSolicitudesPendientes } from "@/admin-sistema/api";
import { alCambiarSolicitudes } from "@/solicitudes/estado";

// ¿Qué? Cuántas solicitudes tiene pendientes el Administrador del Sistema (consultas de soporte nuevas o en revisión más desvinculaciones),
//       para el número del botón «Solicitudes» de la barra. `null` mientras no se sabe.
// ¿Para qué? Es `useSolicitudesPendientes` de la web, que lo repite cada 20 segundos. Aquí se pide al abrir, al volver a primer plano y
//           cada vez que una solicitud cambia (`avisarCambioDeSolicitudes`), para que el número baje al resolver sin esperar.
// ¿Impacto? Si la petición falla se conserva el último número bueno: es mejor un número viejo que ninguno. No muestra errores: el
//           resto de la bandeja ya los muestra.
export function usePendientesSolicitudes(): number | null {
  const [pendientes, setPendientes] = useState<number | null>(null);

  useEffect(() => {
    let activo = true;
    function pedir() {
      contarSolicitudesPendientes()
        .then((total) => {
          if (activo) setPendientes(total);
        })
        .catch(() => undefined);
    }
    pedir();
    const suscripcion = AppState.addEventListener("change", (nuevo) => {
      if (nuevo === "active") pedir();
    });
    const baja = alCambiarSolicitudes(pedir);
    return () => {
      activo = false;
      suscripcion.remove();
      baja();
    };
  }, []);

  return pendientes;
}
