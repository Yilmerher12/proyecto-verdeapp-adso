import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import type { TipoComunicado } from "@/comunicados/organizar";
import type { DestinatariosComunicado, VigenciaComunicado } from "@/comunicados/reglas";
import type { Bloque } from "@/hooks/use-paginado";

// ¿Qué? Un comunicado de la lista del Administrador de Conjunto, con `tipo` y `destinatarios` reducidos a sus valores conocidos.
// ¿Para qué? Es `Comunicado` de `fe/src/lib/comunicadosApi.ts` (única retocada permitida: reducir texto libre a sus valores).
export type ComunicadoAdmin = Omit<
  components["schemas"]["ComunicadoResponse"],
  "tipo" | "destinatarios"
> & {
  tipo: TipoComunicado;
  destinatarios: DestinatariosComunicado;
};

// ¿Qué? Pide un bloque de los comunicados del administrador, vigentes o vencidos (GET /api/v1/comunicados/mis-comunicados).
// ¿Impacto? El servidor filtra por vigencia y ordena del más reciente al más antiguo.
export const pedirMisComunicados =
  (vigencia: VigenciaComunicado) =>
  async (limit: number, offset: number): Promise<Bloque<ComunicadoAdmin>> => {
    const { data } = await api.get<{ items: ComunicadoAdmin[]; total: number }>(
      "/api/v1/comunicados/mis-comunicados",
      { params: { limit, offset, vigencia } },
    );
    return data;
  };

// ¿Qué? Un aviso interno de «los comunicados cambiaron» entre el formulario o el detalle y la lista, con el texto que la lista
//       muestra arriba («Comunicado publicado.»).
// ¿Para qué? Al publicar, editar o eliminar, la lista debe volver a pedir desde el principio (el nuevo va arriba) y decir qué pasó.
//           `irAVigentes` es para lo que nace o vuelve vigente (publicar, o editar uno vencido con fecha nueva): la lista cambia a esa
//           pestaña, como la web. Es lo mismo que `cambios-de-notificaciones.ts`: en la app no existe `window`, por eso es una lista de funciones.
// ¿Impacto? La lista se suscribe en `comunicados.tsx`; si no está abierta, el aviso se pierde y la lista pide al abrirse.
type Oyente = (mensaje: string | null, irAVigentes: boolean) => void;
const oyentes = new Set<Oyente>();

export function avisarCambioDeComunicados(
  mensaje: string | null = null,
  irAVigentes: boolean = false,
): void {
  oyentes.forEach((oyente) => oyente(mensaje, irAVigentes));
}

export function alCambiarComunicados(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

// ¿Qué? El comunicado que se tocó en la lista, para que el detalle (y la edición) lo muestren sin pedirlo otra vez.
// ¿Para qué? El backend no tiene un endpoint para pedir un solo comunicado del administrador; la lista ya trae todos sus datos. Es lo
//           mismo que hace el Directorio con la ficha del punto de acopio, pero sin mandar un texto de hasta 2000 caracteres por la
//           dirección de la pantalla.
// ¿Impacto? Vive solo mientras la app está abierta: si la pantalla se abre sin pasar por la lista (por ejemplo tras reiniciar la app),
//           no hay comunicado y se dice que ya no está disponible.
const elegidos = new Map<string, ComunicadoAdmin>();

export function elegirComunicado(comunicado: ComunicadoAdmin): void {
  elegidos.set(comunicado.id_comunicado, comunicado);
}

export function comunicadoElegido(id: string): ComunicadoAdmin | undefined {
  return elegidos.get(id);
}
