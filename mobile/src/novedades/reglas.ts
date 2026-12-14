import { enlaceDeVideo } from "@/api/youtube";
import type { components } from "@/api/esquema-api";

// ¿Qué? Los tipos y las reglas de las novedades que publica el Administrador del Sistema: a qué rol van, los topes de texto, cuándo
//       se marca «Expira pronto», qué filtros mandar al backend y si un video sirve.
// ¿Para qué? Son las reglas de `AdminNovedadesPage.tsx`, `fe/src/lib/validacion.ts` y `novedad_service.py`. El formulario y la lista las
//           comparten, y así se prueban sin dibujar pantallas.
// ¿Impacto? `NOVEDAD_TEXTO_MAX_LENGTH`, `ENLACE_MAX_LENGTH`, `BUSQUEDA_MAX_LENGTH` y `DIAS_EXPIRACION_SUGERIDA` deben coincidir con
//           `be/app/schemas/novedad.py` y `be/app/services/novedad_service.py`: si el backend los cambia, hay que cambiarlos aquí también.
//           El backend vuelve a validar todo.
export const NOVEDAD_TEXTO_MAX_LENGTH = 2000;
export const ENLACE_MAX_LENGTH = 500;
export const BUSQUEDA_MAX_LENGTH = 100;
export const DIAS_EXPIRACION_SUGERIDA = 30;
export const DIAS_EXPIRA_PRONTO = 7;

export type AlcanceNovedad = components["schemas"]["AlcanceNovedad"];
export type NovedadAdmin = Omit<components["schemas"]["NovedadResponse"], "alcance"> & {
  alcance: AlcanceNovedad;
};

// ¿Qué? A quién puede ir una novedad, en el orden del formulario de la web.
export const ALCANCES: readonly AlcanceNovedad[] = [
  "TODOS",
  "RESIDENTES",
  "RECICLADORES",
  "ADMIN_CONJUNTO",
];

// ¿Qué? Las pastillas de filtro por rol. «Todas» es no filtrar; «Todos» (el alcance) no es pastilla porque se leería igual que «Todas».
export type FiltroAlcance = "TODAS" | Exclude<AlcanceNovedad, "TODOS">;
export const FILTROS_DE_ALCANCE: readonly FiltroAlcance[] = [
  "TODAS",
  "RESIDENTES",
  "RECICLADORES",
  "ADMIN_CONJUNTO",
];

// ¿Qué? Los parámetros que se mandan al backend. `incluir_archivadas` se manda SIEMPRE: el backend lo trae en `true` si no llega, y
//       la lista debe empezar mostrando solo las activas.
export function parametrosDeNovedades(
  alcance: FiltroAlcance,
  verArchivadas: boolean,
  busqueda: string,
): Record<string, string | boolean> {
  const params: Record<string, string | boolean> = { incluir_archivadas: verArchivadas };
  if (alcance !== "TODAS") params.alcance = alcance;
  if (busqueda.trim()) params.search = busqueda.trim();
  return params;
}

const MS_POR_DIA = 24 * 60 * 60 * 1000;

// ¿Qué? Cuántos días le faltan a una novedad para expirar, solo si le quedan de 1 a 7 y no está archivada; si no, `null`.
// ¿Para qué? Es la etiqueta «Expira pronto» de la web: avisa que pronto dejará de verse.
export function diasParaExpirar(
  novedad: Pick<NovedadAdmin, "archivada" | "fecha_expiracion">,
  ahora: number = Date.now(),
): number | null {
  if (novedad.archivada) return null;
  const dias = Math.ceil((new Date(novedad.fecha_expiracion).getTime() - ahora) / MS_POR_DIA);
  return dias >= 1 && dias <= DIAS_EXPIRA_PRONTO ? dias : null;
}

// ¿Qué? La fecha en que expiraría la novedad si no se elige una (la que calcula el backend: 30 días), como «AAAA-MM-DD» en UTC.
// ¿Para qué? El formulario la muestra debajo del campo. Es solo informativa: la que vale es la del backend.
export function expiracionSugeridaNovedad(ahora: number = Date.now()): string {
  return new Date(ahora + DIAS_EXPIRACION_SUGERIDA * MS_POR_DIA).toISOString().slice(0, 10);
}

// ¿Qué? Si el enlace de video sirve: vacío (es opcional) o un enlace de YouTube válido.
// ¿Impacto? Usa la misma regla que «Ver video» (`enlaceDeVideo`): lo que se acepta al publicar es lo que luego se puede abrir.
export const videoValido = (url: string): boolean =>
  !url.trim() || enlaceDeVideo(url.trim()) !== null;
