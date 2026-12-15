import { API_URL } from "@/api/cliente";

// ¿Qué? "%2e" es un "." y "%2f" es una "/" escritos en forma codificada.
// ¿Para qué? "/uploads/%2e%2e/api/v1/..." no contiene ".." escrito, pero quien lo reciba lo decodifica y
//           lo resuelve a otra ruta del mismo sitio. Solo se revisa en la rama /uploads/: en un enlace
//           https:// externo "%2f" es normal y rechazarlo bloquearía enlaces válidos.
// ¿Impacto? Mismas reglas que enlaceAdjuntoSeguro de fe/src/lib/enlaceSeguro.ts y que
//           validar_enlace_adjunto del backend (be/app/utils/enlaces.py).
const RUTA_CODIFICADA = /%2[ef]/i;

// ¿Qué? Arma la dirección completa de un archivo que subió un usuario, para mostrarlo en la app.
// ¿Para qué? La base de datos solo guarda la ruta ("/uploads/adjuntos/0151aba1-....jpg"); una imagen
//           necesita la dirección completa: la del backend (API_URL) más esa ruta. Solo se acepta un archivo
//           subido a VerdeApp ("/uploads/...", sin ".." ni "%2e"/"%2f") o un enlace "https://". Cualquier
//           otra cosa devuelve null y la pantalla no pinta nada: una ruta como "@sitio-malo.com/login"
//           pegada a la dirección del backend haría que la app abra otro sitio.
// ¿Impacto? Los archivos de /uploads se piden sin sesión (el backend no los protege con token), así que
//           no hace falta mandar Authorization para mostrarlos.
export function urlDeArchivo(ruta: string | null | undefined): string | null {
  if (!ruta) return null;
  if (ruta.startsWith("/uploads/") && !ruta.includes("..") && !RUTA_CODIFICADA.test(ruta)) {
    return `${API_URL}${ruta}`;
  }
  if (ruta.startsWith("https://")) return ruta;
  return null;
}

// ¿Qué? Dice si una ruta de archivo es una imagen, mirando cómo termina («.jpg», «.jpeg», «.png» o «.webp»).
// ¿Para qué? Los adjuntos pueden ser imágenes o documentos (PDF, Word): las imágenes se ven dentro de la app (visor) y el resto
//           se abre con el navegador del teléfono (issue #828). El backend solo guarda esas tres clases de imagen.
// ¿Impacto? Solo mira la terminación; que la dirección sea segura lo sigue decidiendo `urlDeArchivo`.
export function esImagen(ruta: string | null | undefined): boolean {
  return !!ruta && /\.(jpe?g|png|webp)$/i.test(ruta.split("?")[0] ?? "");
}
