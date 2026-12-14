import type { components } from "@/api/esquema-api";

// ¿Qué? Los tipos y las reglas de los puntos de acopio que administra el Administrador del Sistema: los filtros de la lista, los topes
//       de cada campo y las validaciones del formulario.
// ¿Para qué? Son las reglas de `AdminPuntosAcopioPage.tsx`, `PuntoAcopioForm.tsx` y `fe/src/lib/validacion.ts`. La lista y el formulario
//           las comparten, y así se prueban sin dibujar pantallas.
// ¿Impacto? Los topes de largo deben coincidir con `be/app/schemas/punto_acopio.py`: si el backend los cambia, hay que cambiarlos aquí
//           también. El backend vuelve a validar todo.
export const PUNTO_NOMBRE_MAX_LENGTH = 200;
export const PUNTO_DIRECCION_MAX_LENGTH = 255;
export const PUNTO_ENCARGADO_MAX_LENGTH = 100;
export const PUNTO_TELEFONO_MAX_LENGTH = 15;
export const PUNTO_MOTIVO_MAX_LENGTH = 1000;
export const COMENTARIO_MAX_LENGTH = 1000;
export const BUSQUEDA_MAX_LENGTH = 100;

export type PuntoAdmin = components["schemas"]["PuntoAcopioAdminResponse"];
export type ResumenPuntos = components["schemas"]["ResumenPuntosAcopio"];
export type ComentarioPunto = components["schemas"]["ComentarioResponse"];

// ¿Qué? Los tres estados que el administrador puede filtrar. Son los valores que el backend entiende en `estado`.
export type FiltroEstadoPunto = "todos" | "activos" | "baja";
export const FILTROS_DE_ESTADO: readonly FiltroEstadoPunto[] = ["todos", "activos", "baja"];

// ¿Qué? Los parámetros que se mandan al backend. `estado` va siempre; la búsqueda y la localidad solo si se eligieron.
export function parametrosDePuntos(
  estado: FiltroEstadoPunto,
  idLocalidad: number | null,
  busqueda: string,
): Record<string, string | number> {
  const params: Record<string, string | number> = { estado };
  if (idLocalidad) params.id_localidad = idLocalidad;
  if (busqueda.trim()) params.q = busqueda.trim();
  return params;
}

// ¿Qué? Cuántos puntos hay en cada pastilla, con los números del resumen (que no dependen de los filtros).
export function conteoDeEstado(resumen: ResumenPuntos | null, estado: FiltroEstadoPunto): number {
  if (!resumen) return 0;
  return estado === "todos"
    ? resumen.total
    : estado === "activos"
      ? resumen.activos
      : resumen.de_baja;
}

// ¿Qué? Los datos que escribe la persona en el formulario, todos como texto (la localidad como texto del número, o vacío).
export type DatosPunto = {
  nombre: string;
  direccion: string;
  idLocalidad: string;
  encargado: string;
  telefono: string;
  motivo: string;
};

export const PUNTO_VACIO: DatosPunto = {
  nombre: "",
  direccion: "",
  idLocalidad: "",
  encargado: "",
  telefono: "",
  motivo: "",
};

// ¿Qué? Qué campo obligatorio falta. Devuelve la clave del texto de error, o `undefined` si está bien.
// ¿Para qué? La web exige nombre, dirección y localidad; el encargado, el teléfono y la foto son opcionales.
export function errorDeCampo(
  campo: "nombre" | "direccion" | "idLocalidad",
  datos: DatosPunto,
): "nombreRequerido" | "direccionRequerida" | "localidadRequerida" | undefined {
  if (campo === "nombre" && !datos.nombre.trim()) return "nombreRequerido";
  if (campo === "direccion" && !datos.direccion.trim()) return "direccionRequerida";
  if (campo === "idLocalidad" && !datos.idLocalidad) return "localidadRequerida";
  return undefined;
}

// ¿Qué? Los datos del formulario ya listos para enviar: sin espacios sobrantes y con vacío como `null` en lo opcional.
// ¿Impacto? El «motivo del cambio» solo viaja al editar (queda como un comentario del punto).
export function cuerpoDePunto(datos: DatosPunto, urlFoto: string | null, editando: boolean) {
  return {
    nombre: datos.nombre.trim(),
    direccion: datos.direccion.trim(),
    id_localidad: Number(datos.idLocalidad),
    nombre_encargado: datos.encargado.trim() || null,
    telefono_contacto: datos.telefono.trim() || null,
    url_foto: urlFoto,
    ...(editando ? { motivo_cambio: datos.motivo.trim() || null } : {}),
  };
}

// ¿Qué? Los datos de un punto ya guardado, como los escribe el formulario al editar.
export function datosDeUnPunto(punto: PuntoAdmin): DatosPunto {
  return {
    nombre: punto.nombre,
    direccion: punto.direccion,
    idLocalidad: String(punto.id_localidad),
    encargado: punto.nombre_encargado ?? "",
    telefono: punto.telefono_contacto ?? "",
    motivo: "",
  };
}
