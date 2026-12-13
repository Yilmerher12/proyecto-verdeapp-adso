import { useEffect, useState } from "react";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";

export type Localidad = components["schemas"]["LocalidadResponse"];

// ¿Qué? Pide la lista de localidades de Bogotá (`GET /geography/localidades`, es pública) una vez al abrir la pantalla.
// ¿Para qué? El filtro de localidad del Directorio de puntos de acopio. Son 21 y no cambian, por eso no se vuelve a pedir.
// ¿Impacto? Si falla, la lista queda vacía y el filtro simplemente no se dibuja: los puntos se siguen pudiendo buscar por nombre.
export function useLocalidades() {
  const [localidades, setLocalidades] = useState<Localidad[]>([]);

  useEffect(() => {
    let vigente = true;
    api
      .get<Localidad[]>("/api/v1/geography/localidades")
      .then(({ data }) => {
        if (vigente) setLocalidades(data);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, []);

  return localidades;
}
