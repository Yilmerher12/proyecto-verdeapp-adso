import type { TFunction } from "i18next";

// ¿Qué? El correo al que se escribe para pedir otro conjunto y el enlace `mailto:` con el asunto y el cuerpo ya escritos.
// ¿Para qué? Es `fe/src/config/solicitudAdminConjunto.ts` de la web: un solo lugar para la dirección. Si el equipo cambia de cuenta,
//           se cambia aquí y en la web.
// ¿Impacto? Es una excepción a la regla de no mostrar correos en la app: el trámite pide dos documentos adjuntos y el formulario de
//           contacto no puede llevarlos (decisión del equipo, issue #457). Los correos le llegan al Administrador del Sistema.
export const SOLICITUD_ADMIN_EMAIL = "administradorverdeapp@gmail.com";

export function enlaceDeSolicitud(t: TFunction): string {
  const asunto = encodeURIComponent(t("adminConjunto.otroConjunto.mailSubject"));
  const cuerpo = encodeURIComponent(t("adminConjunto.otroConjunto.mailBody"));
  return `mailto:${SOLICITUD_ADMIN_EMAIL}?subject=${asunto}&body=${cuerpo}`;
}
