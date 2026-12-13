import type { components } from "@/api/esquema-api";

export type ConjuntoAutorizado = components["schemas"]["ConjuntoAutorizadoResponse"];
export type EstadoRecicladorConjunto = components["schemas"]["EstadoRecicladorConjuntoResponse"];

// ¿Qué? Cada cuántos días se le vuelve a sugerir al Reciclador auditar el mismo conjunto.
// ¿Para qué? Es la misma regla de la web (`DIAS_ENTRE_AUDITORIAS` en `RecicladorDashboard.tsx`): 7 días, un punto medio porque no
//           todos los recicladores visitan un conjunto las mismas veces por semana. No es una regla de negocio grabada en piedra.
export const DIAS_ENTRE_AUDITORIAS = 7;

// ¿Qué? Un conjunto «necesita auditoría» si nunca se ha auditado o si la última tiene 7 días o más.
// ¿Para qué? En vez de un recordatorio programado (que necesitaría un proceso corriendo en segundo plano), se calcula al cargar la
//           pantalla: el mismo resultado para el Reciclador, sin infraestructura nueva.
// ¿Impacto? `ultimas` es la fecha de la última auditoría por id de conjunto. `ahora` se puede pasar para probarlo.
export function necesitaAuditoria(
  ultimas: Record<string, string>,
  idConjunto: string,
  ahora: number = Date.now(),
): boolean {
  const masReciente = ultimas[idConjunto];
  if (!masReciente) return true;
  const dias = (ahora - new Date(masReciente).getTime()) / (1000 * 60 * 60 * 24);
  return dias >= DIAS_ENTRE_AUDITORIAS;
}

// ¿Qué? El conjunto que se está mostrando: el que eligió; si no eligió (o ya no está autorizado), donde ya está presente; y si
//       tampoco, el primero. Sin conjuntos devuelve null.
// ¿Impacto? Se calcula en cada dibujo y no se guarda aparte: si el Reciclador pierde un conjunto con la pantalla abierta, no queda
//           apuntando a uno que ya no existe.
export function conjuntoActivo(
  conjuntos: ConjuntoAutorizado[],
  estados: EstadoRecicladorConjunto[],
  elegido: string | null,
): ConjuntoAutorizado | null {
  return (
    conjuntos.find((c) => c.id_conjunto_residencial === elegido) ??
    conjuntos.find(
      (c) => estados.find((e) => e.id_conjunto_residencial === c.id_conjunto_residencial)?.presente,
    ) ??
    conjuntos[0] ??
    null
  );
}

export type TipoAviso =
  "LLEGADA_RECICLADOR" | "SHUT_LLENO" | "SHUT_LIBRE" | "FINALIZACION_RECICLADOR";

export type ClaveBloqueo =
  "yaPresente" | "avisoLlegadaReciente" | "debesLlegarPrimero" | "yaEstaLleno" | "yaEstaLibre";

// ¿Qué? Dado un aviso y el estado real de ESE conjunto, ¿por qué no se podría enviar ahora mismo? `null` = sí se puede.
// ¿Para qué? La app explica el rechazo ANTES de intentar: el botón se apaga con una razón corta y la ventana de confirmación da el
//           motivo largo. Es `claveBloqueo` del panel de la web.
// ¿Impacto? Espeja EXACTAMENTE las reglas que ya aplica `be/app/routers/notificaciones.py`: si el backend las cambia, hay que
//           cambiar esta función y la de `fe/src/pages/dashboards/RecicladorDashboard.tsx`. Sin el estado del conjunto (porque la
//           carga falló) no bloquea nada: el backend decide.
export function claveBloqueo(
  tipo: TipoAviso | null,
  estado: EstadoRecicladorConjunto | undefined,
): ClaveBloqueo | null {
  if (!tipo || !estado) return null;

  if (tipo === "LLEGADA_RECICLADOR") {
    if (estado.presente) return "yaPresente";
    if (!estado.puede_avisar_llegada) return "avisoLlegadaReciente";
    return null;
  }

  if (!estado.presente) return "debesLlegarPrimero";
  if (tipo === "SHUT_LLENO" && estado.shut_lleno) return "yaEstaLleno";
  if (tipo === "SHUT_LIBRE" && !estado.shut_lleno) return "yaEstaLibre";
  return null;
}
