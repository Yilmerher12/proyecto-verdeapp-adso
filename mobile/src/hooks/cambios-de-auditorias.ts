// ¿Qué? Un aviso interno de «se envió una auditoría de este conjunto».
// ¿Para qué? Al enviar una auditoría, el conjunto debe pasar a «Al día» al instante en el Inicio y en Auditorías, sin esperar
//           a que cada pantalla vuelva a pedir sus datos al regresar a ella (issue #828): antes se veía unos segundos como pendiente.
// ¿Impacto? Es el mismo patrón de `cambios-de-notificaciones.ts`: quien envía llama a `avisarAuditoriaEnviada` y quien muestra
//           «pendiente» se suscribe con `alEnviarAuditoria`. No guarda nada: solo reparte el aviso.
const oyentes = new Set<(idConjunto: string) => void>();

export function avisarAuditoriaEnviada(idConjunto: string): void {
  oyentes.forEach((oyente) => oyente(idConjunto));
}

export function alEnviarAuditoria(oyente: (idConjunto: string) => void): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}
