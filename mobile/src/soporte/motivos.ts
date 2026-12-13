// ¿Qué? Los motivos de una consulta de soporte, por rol, en el orden en que se muestran.
// ¿Para qué? Es la misma lista de la web (NovedadesEnviadas.tsx): cada rol ve primero sus motivos propios, luego los
//           seis comunes y al final «Otros». El backend calcula la prioridad a partir de la clave del motivo.
// ¿Impacto? Las claves no se traducen ni se cambian: el backend las valida (PRIORIDAD_POR_MOTIVO). El texto de cada
//           una sale de `soporte.motivos.<clave>`. El Administrador del Sistema no escribe consultas: no tiene lista.
export const MOTIVOS_COMUNES = [
  "login",
  "notificaciones",
  "cuenta",
  "falla",
  "informacion",
  "sugerencia",
] as const;

export const MOTIVO_OTROS = "otros";

const MOTIVOS_POR_ROL: Record<number, string[]> = {
  2: ["residenteUnidad", "residenteShut"],
  3: ["recicladorConjunto", "recicladorAuditoria"],
  4: ["adminDatos", "adminCodigo", "adminApartamentos"],
};

export const motivosDelRol = (rolId: number): string[] => [
  ...(MOTIVOS_POR_ROL[rolId] ?? []),
  ...MOTIVOS_COMUNES,
  MOTIVO_OTROS,
];

// ¿Qué? Largo máximo del texto que se envía (lo mismo que acepta el backend).
export const TEXTO_SOPORTE_MAX = 1000;
