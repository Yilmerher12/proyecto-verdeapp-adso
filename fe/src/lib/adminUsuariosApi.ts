import axios from "axios";
import { API_BASE_URL } from "@/api/axios";
import type { components } from "@/types/esquemaApi";

// ¿Qué? Cliente HTTP de las acciones del Admin del Sistema sobre un usuario
//       puntual (ver su perfil, activar/desactivar su cuenta).
// ¿Para qué? Los listados de la tabla siguen pidiéndose desde AdminDashboard
//           (cada pestaña usa su propio endpoint); esto es solo lo que se
//           hace sobre UNA persona, identificada por su correo.
const API_BASE = `${API_BASE_URL}/api/v1/admin/usuarios`;

// ¿Qué? Cambia según el rol: residente trae conjunto/localidad/torre/apto, reciclador trae
//       asociacion/localidad/conjuntos/contacto y administrador de conjunto trae solo conjuntos.
// ¿Para qué? El backend declara `detalle` como un diccionario libre (`dict`), así que el esquema generado
//           no dice qué claves trae. Aquí se escriben a mano.
// ¿Impacto? Es el único campo de esta respuesta que no sale del esquema generado: si el backend cambia las
//           claves de `detalle`, TypeScript no se entera. Declararlo en el backend (un esquema por rol)
//           es una mejora aparte, porque cambiaría la respuesta (hoy solo trae las claves de su rol).
export interface DetallePerfilUsuarioAdmin {
  conjunto?: string;
  localidad?: string | null;
  torre?: string;
  apto?: string;
  asociacion?: string | null;
  mostrar_contacto_directorio?: boolean;
  conjuntos?: string[];
}

export type PerfilUsuarioAdmin = Omit<
  components["schemas"]["PerfilUsuarioAdminResponse"],
  "detalle"
> & {
  detalle: DetallePerfilUsuarioAdmin;
};

export const MOTIVO_MAX_LENGTH = 200;

export async function obtenerPerfilUsuario(correo: string): Promise<PerfilUsuarioAdmin> {
  const res = await axios.get<PerfilUsuarioAdmin>(`${API_BASE}/${encodeURIComponent(correo)}`);
  return res.data;
}

export async function cambiarHabilitado(
  correo: string,
  habilitado: boolean,
  motivo?: string,
): Promise<void> {
  await axios.patch(`${API_BASE}/${encodeURIComponent(correo)}/habilitado`, {
    habilitado,
    ...(motivo ? { motivo } : {}),
  });
}
