import type { Href } from "expo-router";

import { GRUPO_POR_ROL } from "@/navegacion/barras";

// ¿Qué? La pantalla donde vive lo que anuncia una notificación, según su tipo y el rol de la persona, o null si no
//       hay una (por ejemplo «SHUT lleno» o «Llegó el reciclador»: eso ya se vio en el aviso).
// ¿Para qué? Es el `rutaDeNotificacion` de la web (fe/src/lib/notificaciones.ts). Tocar el aviso de un comunicado, una
//           novedad o una solicitud debe llevar a esa pantalla, no solo marcarlo como leído.
// ¿Impacto? Depende del rol porque cada uno tiene su propia pantalla: el Administrador de Conjunto escribe los
//           comunicados (no los lee) y el del Sistema escribe las novedades. Muchos destinos son todavía pantallas de
//           relleno: quedan conectados y se llenan cuando se construya cada pantalla.
//           Una novedad nueva abre «Avisos» directo en la pestaña «Avisos del sistema» (`?vista=sistema`). El aviso del resultado
//           de una auditoría trae el id de la auditoría (`id_referencia`) y abre su detalle (`/auditoria?id=…`; issue #828).
//           La respuesta o el cambio de estado de una consulta de soporte lleva a «Soporte técnico», directo en la
//           pestaña «Mis novedades» (donde está la respuesta); en la web va al historial de novedades.
//           El aviso de una auditoría lleva al Inicio del rol y, a diferencia de la web (donde su banner sigue visible
//           mientras no se lea), aquí sí se marca como leído: la app no tiene ese banner.
export function rutaDeNotificacion(
  tipo: string,
  rolId: number,
  idReferencia?: string | null,
): Href | null {
  const grupo = GRUPO_POR_ROL[rolId];
  if (!grupo) return null;

  switch (tipo) {
    case "COMUNICADO_NUEVO":
    case "COMUNICADO_ACTUALIZADO":
      if (grupo === "admin-conjunto") return "/admin-conjunto/comunicados";
      if (grupo === "residente") return "/residente/avisos";
      if (grupo === "reciclador") return "/reciclador/avisos";
      return null;
    case "NOVEDAD_NUEVA":
    case "NOVEDAD_ACTUALIZADA":
      if (grupo === "admin-sistema") return "/admin-sistema/novedades";
      if (grupo === "admin-conjunto") return "/admin-conjunto/novedades";
      if (grupo === "residente") return "/residente/avisos?vista=sistema";
      return "/reciclador/avisos?vista=sistema";
    case "RESPUESTA_SOPORTE":
    case "ESTADO_SOPORTE":
      return grupo === "admin-sistema" ? null : "/soporte?vista=mias";
    case "SOPORTE_NUEVO":
    case "DESVINCULACION_SOLICITADA":
      return grupo === "admin-sistema" ? "/admin-sistema/solicitudes" : null;
    case "AUDITORIA_PUBLICADA":
      // Con el id de la auditoría se abre esa auditoría; sin él (un aviso viejo) se cae al Inicio del rol.
      return idReferencia
        ? { pathname: "/auditoria", params: { id: idReferencia } }
        : (`/${grupo}` as Href);
    case "CONTENIDO_RECOMENDADO":
    case "CONTENIDO_RECOMENDADO_MANUAL":
      return grupo === "residente" ? "/residente/aprender" : null;
    default:
      return null;
  }
}
