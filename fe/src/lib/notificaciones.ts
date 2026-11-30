/**
 * Archivo: lib/notificaciones.ts
 * Descripción: Tipo y utilidad compartidos entre NotificationFeed.tsx y las
 *              pantallas que lo usan (los 3 dashboards con notificaciones,
 *              y AuditoriaResultadoBanner/Modal).
 * ¿Para qué? Issue #225 — antes vivían dentro de NotificationFeed.tsx, que
 *           además exporta un componente de React. ESLint (regla
 *           react-refresh/only-export-components) avisa que un archivo así
 *           no puede recargarse en caliente (Fast Refresh) de forma
 *           confiable — el aviso estaba silenciado con un comentario en vez
 *           de resolverse. Separar el tipo/función a su propio archivo deja
 *           NotificationFeed.tsx exportando SOLO el componente.
 */
import i18n from "@/i18n";
import { RoleId } from "@/types/auth";

export interface NotificacionItem {
  id: string;
  tipo: string;
  mensaje: string;
  // ¿Qué? Puntero opcional al registro relacionado (ej. id_auditoria para
  //       AUDITORIA_PUBLICADA) — la mayoría de tipos no lo usan.
  id_referencia: string | null;
  // ¿Qué? Puede ser null — las novedades de plataforma (RQF-015) no
  //       pertenecen a ningún conjunto residencial.
  nombre_conjunto: string | null;
  // ¿Qué? Issue #436 — id del conjunto de la notificación (null en las de
  //       plataforma). Es lo que se compara para repartir los avisos entre los
  //       conjuntos del Admin: el nombre puede repetirse, el id no.
  id_conjunto_residencial: string | null;
  leida: boolean;
  created_at: string;
}

// ¿Qué? La página donde vive lo que la notificación anuncia, o null si no hay una (ej. "SHUT lleno":
//       eso se ve en el propio panel).
// ¿Para qué? Tocar el aviso de un comunicado, una novedad o una respuesta de soporte debe LLEVAR
//           a esa página (y marcarla leída), no solo marcarla leída. Se usa en los paneles y en el
//           menú de la campanita, para que se comporten igual.
// ¿Impacto? Depende del rol porque cada uno tiene su propia pantalla: el Admin de Conjunto
//           escribe los comunicados (no los lee en el feed) y el Admin del Sistema escribe las novedades.
//           Los avisos de auditoría y contenido recomendado no pasan por aquí (tienen su propia lógica).
export function rutaDeNotificacion(
  notificacion: Pick<NotificacionItem, "tipo">,
  rol?: RoleId,
): string | null {
  switch (notificacion.tipo) {
    case "COMUNICADO_NUEVO":
    case "COMUNICADO_ACTUALIZADO":
      return rol === RoleId.ADMIN_CONJUNTO ? "/admin-conjunto/comunicados" : "/comunicados";
    case "NOVEDAD_NUEVA":
    case "NOVEDAD_ACTUALIZADA":
    case "RESPUESTA_SOPORTE":
    case "ESTADO_SOPORTE":
      return rol === RoleId.ADMIN_SISTEMA ? "/admin/novedades" : "/novedades";
    // ¿Qué? Issue #617: lo que le llega al Admin del Sistema por atender va a la página de Solicitudes.
    case "SOPORTE_NUEVO":
    case "DESVINCULACION_SOLICITADA":
      return rol === RoleId.ADMIN_SISTEMA ? "/admin/solicitudes" : null;
    default:
      return null;
  }
}

// ¿Qué? Se usa i18n.t() directamente (no el hook useTranslation) porque esta
//       es una función común, no un componente — pero como siempre se llama
//       desde el render de un componente que sí usa el hook, el texto se
//       actualiza igual al cambiar de idioma.
export function tiempoRelativo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return i18n.t("notificationFeed.time.justNow");
  if (mins < 60) return i18n.t("notificationFeed.time.minutesAgo", { count: mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return i18n.t("notificationFeed.time.hoursAgo", { count: hrs });
  return i18n.t("notificationFeed.time.daysAgo", { count: Math.floor(hrs / 24) });
}
