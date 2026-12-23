import { useCallback, useEffect, useState } from "react";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";

export type Localidad = components["schemas"]["LocalidadResponse"];

// ¿Qué? Pide la lista de localidades de Bogotá (`GET /geography/localidades`, es pública) una vez al abrir la pantalla.
// ¿Para qué? El filtro de localidad del Directorio de puntos de acopio. Son 21 y no cambian, por eso no se vuelve a pedir.
// ¿Impacto? Si falla, la lista queda vacía y el filtro simplemente no se dibuja: los puntos se siguen pudiendo buscar por nombre.
//           Donde la localidad es obligatoria (el formulario de un punto) se usa `useLocalidadesConFallo`, que además dice si falló y
//           deja reintentar (issue #899).
export function useLocalidades() {
  return useLocalidadesConFallo().localidades;
}

export function useLocalidadesConFallo() {
  const [localidades, setLocalidades] = useState<Localidad[]>([]);
  const [fallo, setFallo] = useState(false);
  const [intento, setIntento] = useState(0);
  const reintentar = useCallback(() => {
    setFallo(false);
    setIntento((n) => n + 1);
  }, []);

  useEffect(() => {
    let vigente = true;
    api
      .get<Localidad[]>("/api/v1/geography/localidades")
      .then(({ data }) => {
        if (vigente) setLocalidades(data);
      })
      .catch(() => {
        if (vigente) setFallo(true);
      });
    return () => {
      vigente = false;
    };
  }, [intento]);

  return { localidades, fallo, reintentar };
}
