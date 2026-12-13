import type { TFunction } from "i18next";

// ¿Qué? «hace un momento», «hace 5 min», «hace 3h» o «hace 2d» según cuánto pasó desde `fecha`.
// ¿Para qué? Es el `tiempoRelativo` de la web (fe/src/lib/notificaciones.ts), con los mismos textos.
// ¿Impacto? `ahora` solo se pasa en las pruebas, para que el resultado no dependa del reloj.
export function tiempoRelativo(fecha: string, t: TFunction, ahora: number = Date.now()): string {
  const minutos = Math.floor((ahora - new Date(fecha).getTime()) / 60000);
  if (minutos < 1) return t("notificaciones.tiempo.ahora");
  if (minutos < 60) return t("notificaciones.tiempo.minutos", { count: minutos });
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return t("notificaciones.tiempo.horas", { count: horas });
  return t("notificaciones.tiempo.dias", { count: Math.floor(horas / 24) });
}
