import type { TipoComunicado } from "@/comunicados/organizar";

// ¿Qué? Las reglas de los comunicados que publica el Administrador de Conjunto: tipos y destinatarios, el tope del texto, el rango
//       de las fechas, la fecha de expiración sugerida por tipo y cómo se escribe una fecha elegida en el calendario del teléfono.
// ¿Para qué? Son las reglas de `AdminConjuntoComunicadosPage.tsx`, `fe/src/lib/validacion.ts` y `comunicado_service.py`. El formulario
//           y la lista las comparten, y así se prueban sin dibujar pantallas.
// ¿Impacto? `COMUNICADO_TEXTO_MAX_LENGTH`, `DIAS_MAX_EXPIRACION` y `EXPIRACION_POR_TIPO` deben coincidir con
//           `be/app/schemas/comunicado.py`, `be/app/utils/fechas.py` y `be/app/services/comunicado_service.py`: si el backend los cambia,
//           hay que cambiarlos aquí también. El backend vuelve a validar todo.
export const COMUNICADO_TEXTO_MAX_LENGTH = 2000;
export const DIAS_MAX_EXPIRACION = 365;

export type DestinatariosComunicado = "RESIDENTES" | "RECICLADORES" | "AMBOS";
export type VigenciaComunicado = "VIGENTES" | "VENCIDOS";

// ¿Qué? Los tipos en el orden del formulario de la web (el de `ORDEN_TIPOS` es el del filtro de lectura, con Urgente primero).
export const TIPOS_FORMULARIO: readonly TipoComunicado[] = [
  "INFORMATIVO",
  "URGENTE",
  "CONVOCATORIA",
  "MANTENIMIENTO",
  "RECICLAJE",
];
export const DESTINATARIOS: readonly DestinatariosComunicado[] = [
  "RESIDENTES",
  "RECICLADORES",
  "AMBOS",
];

const MS_POR_HORA = 60 * 60 * 1000;
const MS_POR_DIA = 24 * MS_POR_HORA;

// ¿Qué? Cuánto dura un comunicado si no se elige expiración. Convocatoria no está: expira al día siguiente del evento.
const EXPIRACION_POR_TIPO: Record<Exclude<TipoComunicado, "CONVOCATORIA">, number> = {
  INFORMATIVO: 30 * MS_POR_DIA,
  URGENTE: 48 * MS_POR_HORA,
  MANTENIMIENTO: 7 * MS_POR_DIA,
  RECICLAJE: 14 * MS_POR_DIA,
};

const dosDigitos = (n: number) => String(n).padStart(2, "0");

// ¿Qué? Escribe la fecha que se eligió en el calendario como «AAAA-MM-DD», con el día, el mes y el año tal como se ven.
// ¿Para qué? El calendario entrega un instante en la hora del teléfono; convertirlo con `toISOString()` pasa a UTC y, de noche en
//           Bogotá (UTC-5), el «6 dic» se volvería «7 dic».
export function fechaDeSelector(fecha: Date): string {
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`;
}

// ¿Qué? La operación contraria: una fecha «AAAA-MM-DD» como un `Date` a mediodía de ese día, para dárselo al calendario.
// ¿Impacto? Se usa mediodía y no medianoche para que un cambio de hora no la corra al día anterior.
export function fechaASelector(fecha: string): Date {
  const [y, m, d] = fecha.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

// ¿Qué? «AAAA-MM-DD» (en UTC) de un instante que manda el backend, como `fecha_expiracion`.
// ¿Para qué? Es `isoToDateInputUTC` de la web: el backend guarda y compara en UTC.
export function fechaUTCDeIso(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

// ¿Qué? Desde cuándo y hasta cuándo se puede elegir una fecha: de hoy a 365 días adelante, contados en UTC como el backend.
export function rangoFechas(ahora: number = Date.now()): { min: string; max: string } {
  return {
    min: new Date(ahora).toISOString().slice(0, 10),
    max: new Date(ahora + DIAS_MAX_EXPIRACION * MS_POR_DIA).toISOString().slice(0, 10),
  };
}

// ¿Qué? Devuelve el motivo del error de una fecha, o null si sirve (vacía = opcional). Compara texto «AAAA-MM-DD», que ordena igual
//       que las fechas.
export function motivoFecha(
  fecha: string,
  ahora: number = Date.now(),
): "datePast" | "dateTooFar" | null {
  if (!fecha) return null;
  const { min, max } = rangoFechas(ahora);
  if (fecha < min) return "datePast";
  if (fecha > max) return "dateTooFar";
  return null;
}

// ¿Qué? La fecha en que vencería el comunicado si no se elige una (la que calcula el backend), como «AAAA-MM-DD» en UTC.
// ¿Para qué? El formulario la muestra debajo del campo («Expira: sugerida 7 dic»). Es solo informativa: la que vale es la del backend.
//           Convocatoria sin fecha del evento todavía no tiene sugerida (null).
export function expiracionSugerida(
  tipo: TipoComunicado,
  fechaEvento: string,
  ahora: number = Date.now(),
): string | null {
  if (tipo === "CONVOCATORIA") {
    if (!fechaEvento) return null;
    const [y, m, d] = fechaEvento.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
  }
  return new Date(ahora + EXPIRACION_POR_TIPO[tipo]).toISOString().slice(0, 10);
}

// ¿Qué? La expiración como la espera el backend: el final del día elegido, sin zona horaria.
export const expiracionComoInstante = (fecha: string): string | null =>
  fecha ? `${fecha}T23:59:59` : null;

// ¿Qué? Si un comunicado ya venció, para marcarlo y escribir «Venció el» en vez de «Expira el».
export const estaVencido = (fechaExpiracion: string, ahora: number = Date.now()): boolean =>
  new Date(fechaExpiracion).getTime() < ahora;
