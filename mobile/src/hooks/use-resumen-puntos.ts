import { useEffect, useState } from "react";

import { alCambiarPuntos, pedirResumenPuntos } from "@/puntos/admin";
import type { ResumenPuntos } from "@/puntos/reglas";

// ¿Qué? Los conteos de todos los puntos de acopio (total, activos, de baja y las localidades que tienen puntos), para la cabecera, el
//       número de cada pastilla y las opciones del filtro de localidad. `null` mientras no se sabe.
// ¿Para qué? Es el resumen de `AdminPuntosAcopioPage.tsx` de la web. No depende de los filtros: «Activos 7» no cambia al buscar.
// ¿Impacto? Se pide al abrir y cada vez que algo cambia los puntos (`avisarCambioDePuntos`), para que los números suban o bajen sin
//           esperar. Si la petición falla se conserva el último resumen bueno; la lista ya muestra sus propios errores.
export function useResumenPuntos(): ResumenPuntos | null {
  const [resumen, setResumen] = useState<ResumenPuntos | null>(null);

  useEffect(() => {
    let activo = true;
    function pedir() {
      pedirResumenPuntos()
        .then((datos) => {
          if (activo) setResumen(datos);
        })
        .catch(() => undefined);
    }
    pedir();
    const baja = alCambiarPuntos(pedir);
    return () => {
      activo = false;
      baja();
    };
  }, []);

  return resumen;
}
