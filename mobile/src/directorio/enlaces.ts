// ¿Qué? Arma los enlaces que abre el teléfono: Google Maps para «Cómo llegar», el marcador para «Llamar» y el correo.
// ¿Para qué? Son los de la web (`fe/src/lib/mapsLink.ts`) y no necesitan ninguna librería: el sistema decide qué app los abre.
// ¿Impacto? Un teléfono sin dígitos o un correo mal escrito devuelve null y el botón no se muestra. Así un dato raro del
//           servidor nunca termina en un enlace que abra otra cosa (`javascript:`, por ejemplo).

// ¿Qué? Busca la dirección en Google Maps, con la localidad y «Bogotá» para que no la confunda con otra ciudad.
export function enlaceDeMapas(direccion: string, localidad: string): string {
  const consulta = `${direccion}, ${localidad}, Bogotá, Colombia`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`;
}

// ¿Qué? `tel:` con solo los dígitos (y un «+» inicial si lo tiene). Acepta «601 358 0400» o «(601) 358-0400».
export function enlaceDeLlamada(telefono: string | null | undefined): string | null {
  const limpio = (telefono ?? "").replace(/[^\d+]/g, "");
  return /^\+?\d{3,}$/.test(limpio) ? `tel:${limpio}` : null;
}

export function enlaceDeCorreo(correo: string | null | undefined): string | null {
  const texto = (correo ?? "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto) ? `mailto:${texto}` : null;
}

// ¿Qué? Línea general de la UAESP. NO es el teléfono de la ECA: la ficha lo aclara al mostrarla.
export const LINEA_UAESP = "601 3580400";
export const ENLACE_LINEA_UAESP = "tel:+576013580400";
