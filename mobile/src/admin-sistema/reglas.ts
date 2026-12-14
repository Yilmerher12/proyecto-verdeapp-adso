import type { components } from "@/api/esquema-api";

// ¿Qué? Las tres listas de usuarios del Administrador del Sistema y los datos que cada una trae.
// ¿Para qué? Es `AdminDashboard.tsx` de la web: tres pestañas (residentes, recicladores y administradores de conjunto), cada una con su
//           propio endpoint y sus propias columnas. Los tipos salen del backend (`components["schemas"]`), no se escriben a mano.
// ¿Impacto? Una pestaña nueva exige sumar su endpoint, su resumen y sus filtros aquí; el resto de la app solo lee lo que devuelven
//           `resumenDeUsuario` y `parametrosDeUsuarios`.
export type PestanaUsuarios = "residentes" | "recicladores" | "administradores";
export const PESTANAS_USUARIOS: PestanaUsuarios[] = [
  "residentes",
  "recicladores",
  "administradores",
];

export type Residente = components["schemas"]["ResidenteListadoItem"];
export type Reciclador = components["schemas"]["RecicladorListadoItem"];
export type AdministradorConjunto = components["schemas"]["AdministradorConjuntoListadoItem"];
export type Usuario = Residente | Reciclador | AdministradorConjunto;

// ¿Qué? La dirección de cada pestaña (debajo de `/api/v1/admin/`).
export const ENDPOINT_POR_PESTANA: Record<PestanaUsuarios, string> = {
  residentes: "vista-residentes",
  recicladores: "sp-recicladores",
  administradores: "administradores-conjunto",
};

// ¿Qué? Largo máximo del motivo al desactivar una cuenta (el mismo del backend y de la web).
export const MOTIVO_MAX_LENGTH = 200;

// ¿Qué? Lo que se filtra en una lista: el texto del buscador, la localidad, el conjunto (solo en Residentes) y «Inactivos».
export type FiltroUsuarios = {
  search: string;
  localidadId: number | null;
  conjuntoId: string | null;
  soloInactivos: boolean;
};
export const SIN_FILTROS: FiltroUsuarios = {
  search: "",
  localidadId: null,
  conjuntoId: null,
  soloInactivos: false,
};

// ¿Qué? Los parámetros que se mandan al backend: solo lo que se eligió, y el conjunto solo en Residentes.
// ¿Para qué? Es el armado de `params` de la web. «Inactivos» es `habilitado=false`; apagado no se manda y la lista trae todas las
//           cuentas. Los recicladores y los administradores no tienen filtro por conjunto en el backend: se ignora aunque venga.
export function parametrosDeUsuarios(
  pestana: PestanaUsuarios,
  filtro: FiltroUsuarios,
): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};
  const texto = filtro.search.trim();
  if (texto) params.search = texto;
  if (filtro.soloInactivos) params.habilitado = false;
  if (filtro.localidadId) params.localidad_id = filtro.localidadId;
  if (pestana === "residentes" && filtro.conjuntoId) params.conjunto_id = filtro.conjuntoId;
  return params;
}

// ¿Qué? Lo que la tarjeta de una lista muestra de un usuario, sin importar de qué pestaña viene: el correo (que lo identifica), el
//       nombre, una línea de detalle (conjunto, asociación o conjuntos) y si está activo.
export type ResumenDeUsuario = {
  correo: string;
  nombre: string;
  detalle: string;
  habilitado: boolean;
};

export function resumenDeUsuario(pestana: PestanaUsuarios, usuario: Usuario): ResumenDeUsuario {
  if (pestana === "residentes") {
    const r = usuario as Residente;
    return {
      correo: r.Correo,
      nombre: `${r.Nombre} ${r.Apellido}`.trim(),
      detalle: [r.Conjunto, r.Localidad].filter(Boolean).join(" · "),
      habilitado: r.Habilitado,
    };
  }
  if (pestana === "recicladores") {
    const r = usuario as Reciclador;
    return {
      correo: r.Correo,
      nombre: r.Nombre_Completo,
      detalle: [r.Asociacion, r.Localidad].filter(Boolean).join(" · "),
      habilitado: r.Habilitado,
    };
  }
  const a = usuario as AdministradorConjunto;
  return {
    correo: a.Correo,
    nombre: `${a.Nombre} ${a.Apellido}`.trim(),
    detalle: a.Conjuntos,
    habilitado: a.Habilitado,
  };
}
