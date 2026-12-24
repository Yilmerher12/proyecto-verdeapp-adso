import { useEffect, useState } from "react";

const DURACION_MS = 4000;

// ¿Qué? Un aviso («Prioridad actualizada.») que se quita solo a los 4 segundos.
// ¿Para qué? Antes se quedaba hasta cambiar de pestaña y estorbaba (issue #924).
export function useAvisoTemporal() {
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(() => {
    if (!aviso) return;
    const id = setTimeout(() => setAviso(null), DURACION_MS);
    return () => clearTimeout(id);
  }, [aviso]);
  return [aviso, setAviso] as const;
}
