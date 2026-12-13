import type { components } from "@/api/esquema-api";

export type ConjuntoAdministrado = components["schemas"]["ConjuntoAdministradoResponse"];

// ¿Qué? El porcentaje de apartamentos registrados (0 a 100) de un conjunto, y `null` si el conjunto no tiene el total definido.
// ¿Para qué? Es el cálculo de `TarjetaConjunto.tsx` de la web: la tarjeta de la lista y la barra de «Resumen» usan el mismo.
// ¿Impacto? Un apartamento cuenta como registrado si tiene al menos un residente con cuenta (lo calcula el backend en
//           `apartamentos_registrados`). Sin total no hay porcentaje: la pantalla explica cómo definirlo, no muestra 0 %.
//           Nunca pasa de 100.
export function porcentajeRegistrado(conjunto: ConjuntoAdministrado): number | null {
  const total = conjunto.total_apartamentos;
  if (!total) return null;
  return Math.min(100, Math.round((conjunto.apartamentos_registrados / total) * 100));
}
