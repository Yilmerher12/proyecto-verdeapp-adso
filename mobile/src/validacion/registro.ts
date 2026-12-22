import { errorDeContrasena } from "@/validacion/contrasena";
import { correoValido } from "@/validacion/correo";
import {
  APELLIDOS_MAX_LENGTH,
  NOMBRE_MAX_LENGTH,
  motivoDeNombre,
  telefonoValido,
} from "@/validacion/perfil";

// ¿Qué? Reglas de cada campo del registro y qué campos pide cada rol.
// ¿Para qué? Son las mismas de la web (RegisterPage.tsx, `validarCampo`) y del backend (be/app/schemas/user.py). Una sola
//           función decide el error de un campo y sirve para mostrarlo al salir del campo y para activar el botón.
// ¿Impacto? Devuelve la CLAVE de i18n del error (y su parámetro si lo lleva), no el texto: la pantalla la traduce. Si el
//           backend cambia una regla, hay que cambiarla aquí y en la web.
export type Rol = "residente" | "reciclador";

export interface ValoresDeRegistro {
  nombre: string;
  apellidos: string;
  telefono: string;
  localidadId: string;
  conjuntoId: string;
  numeroUnidad: string;
  apto: string;
  codigoAcceso: string;
  correo: string;
  confirmarCorreo: string;
  password: string;
  confirmarPassword: string;
}

export type Campo = keyof ValoresDeRegistro;

export interface ErrorDeCampo {
  clave: string;
  params?: Record<string, number>;
}

export const UNIDAD_MAX_LENGTH = 10;
export const CODIGO_ACCESO_LONGITUD = 6;
// Mismo alfabeto del backend (be/app/utils/codigo_acceso.py): sin 0/O ni 1/I/L, que se confunden al leerlos.
const CODIGO_ACCESO_REGEX = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;
// Letras y números con un solo espacio o guion entre partes ("12-B"), igual que el backend.
const UNIDAD_REGEX = /^[A-Za-z0-9]+(?:[ -][A-Za-z0-9]+)*$/;

const V = "auth.register.validation";
const CLAVE_DE_CONTRASENA = {
  corta: `${V}.passwordMin`,
  "sin-mayuscula": `${V}.passwordUppercase`,
  "sin-minuscula": `${V}.passwordLowercase`,
  "sin-numero": `${V}.passwordNumber`,
} as const;

// ¿Qué? Los campos de texto que pide cada rol (sin la localidad y el conjunto, que se eligen de una lista).
export function camposDe(rol: Rol): Campo[] {
  const comunes: Campo[] = ["nombre", "apellidos", "telefono"];
  const credenciales: Campo[] = ["correo", "confirmarCorreo", "password", "confirmarPassword"];
  return rol === "residente"
    ? [...comunes, "numeroUnidad", "apto", "codigoAcceso", ...credenciales]
    : [...comunes, ...credenciales];
}

export function errorDeCampo(campo: Campo, v: ValoresDeRegistro): ErrorDeCampo | null {
  switch (campo) {
    case "nombre": {
      const motivo = motivoDeNombre(v.nombre, NOMBRE_MAX_LENGTH);
      if (!motivo) return null;
      if (motivo === "formato") return { clave: `${V}.nameFormat` };
      if (motivo === "largo")
        return { clave: `${V}.firstNameMax`, params: { max: NOMBRE_MAX_LENGTH } };
      return { clave: `${V}.firstNameMin` };
    }
    case "apellidos": {
      const motivo = motivoDeNombre(v.apellidos, APELLIDOS_MAX_LENGTH);
      if (!motivo) return null;
      if (motivo === "formato") return { clave: `${V}.nameFormat` };
      if (motivo === "largo")
        return { clave: `${V}.lastNameMax`, params: { max: APELLIDOS_MAX_LENGTH } };
      return { clave: `${V}.lastNameMin` };
    }
    case "telefono":
      return telefonoValido(v.telefono) ? null : { clave: `${V}.phoneInvalid` };
    case "numeroUnidad":
    case "apto": {
      const texto = v[campo].trim();
      if (texto === "") return { clave: `${V}.required` };
      return UNIDAD_REGEX.test(texto) ? null : { clave: `${V}.unitFormatInvalid` };
    }
    case "codigoAcceso":
      if (v.codigoAcceso === "") return { clave: `${V}.required` };
      return CODIGO_ACCESO_REGEX.test(v.codigoAcceso)
        ? null
        : { clave: `${V}.codigoAccesoFormat`, params: { n: CODIGO_ACCESO_LONGITUD } };
    case "correo":
      return correoValido(v.correo) ? null : { clave: `${V}.emailInvalid` };
    case "confirmarCorreo":
      if (v.confirmarCorreo === "") return { clave: `${V}.confirmEmailRequired` };
      return v.confirmarCorreo.trim() === v.correo.trim() ? null : { clave: `${V}.emailsMismatch` };
    case "password": {
      const error = errorDeContrasena(v.password);
      return error ? { clave: CLAVE_DE_CONTRASENA[error] } : null;
    }
    case "confirmarPassword":
      return v.confirmarPassword !== "" && v.confirmarPassword === v.password
        ? null
        : { clave: `${V}.passwordsMismatch` };
    default:
      return null;
  }
}

// ¿Qué? Los pasos del formulario de cada rol, en orden: el Residente tiene 3 y el Reciclador 2. «cuenta» es siempre el último.
// ¿Para qué? Partir el formulario en pantallas cortas (rediseño #847, sección 6.2, issue #878) sin cambiar los campos ni las reglas.
export type PasoDeRegistro = "datos" | "conjunto" | "cuenta";

export function pasosDe(rol: Rol): PasoDeRegistro[] {
  return rol === "residente" ? ["datos", "conjunto", "cuenta"] : ["datos", "cuenta"];
}

// ¿Qué? Los campos de texto de cada paso (la localidad y el conjunto se eligen de una lista y se revisan aparte).
const CAMPOS_DEL_PASO: Record<PasoDeRegistro, Campo[]> = {
  datos: ["nombre", "apellidos", "telefono"],
  conjunto: ["numeroUnidad", "apto", "codigoAcceso"],
  cuenta: ["correo", "confirmarCorreo", "password", "confirmarPassword"],
};

// ¿Qué? true si todo lo obligatorio de ese paso está lleno y es válido: así se habilita «Siguiente» (o «Crear cuenta» en «cuenta»).
// ¿Impacto? El Reciclador elige su localidad en «datos»; el Residente, en «conjunto» junto con el conjunto.
export function pasoCompleto(rol: Rol, paso: PasoDeRegistro, v: ValoresDeRegistro): boolean {
  if (paso === "datos" && rol === "reciclador" && v.localidadId === "") return false;
  if (paso === "conjunto" && (v.localidadId === "" || v.conjuntoId === "")) return false;
  return CAMPOS_DEL_PASO[paso].every((campo) => errorDeCampo(campo, v) === null);
}

// ¿Qué? true si ya se puede enviar: todos los pasos del rol completos.
export function registroCompleto(rol: Rol, v: ValoresDeRegistro): boolean {
  return pasosDe(rol).every((paso) => pasoCompleto(rol, paso, v));
}
