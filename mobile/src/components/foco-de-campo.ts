// ¿Qué? Un aviso mínimo de «un campo de texto recibió el foco»: CampoDeTexto lo manda y ScrollDeFormulario lo escucha.
// ¿Para qué? Cuando el teclado ya está abierto y la persona toca otro campo, no sale un aviso nuevo de teclado: sin este
//           aviso, el formulario no sabría que debe acomodar el campo nuevo (issue #844).
// ¿Impacto? Es un módulo suelto, sin estado más que la lista de quien escucha. Sin librerías.
const oyentes = new Set<() => void>();

export function avisarFocoDeCampo() {
  oyentes.forEach((oyente) => oyente());
}

export function escucharFocoDeCampo(oyente: () => void) {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}
