/**
 * Archivo: lib/buscadorLecciones.ts
 * ¿Qué? Busca lecciones por su título, categoría, texto y palabras clave, sin mirar mayúsculas ni tildes (issue #961).
 * ¿Para qué? Quien tiene una duda puntual («¿dónde va una lata?») llega sin recorrer las categorías.
 * ¿Impacto? Busca en el catálogo ya cargado, sin otra petición.
 */
import type { ContenidoEducativo } from "@/lib/contenidoEducativoApi";

export const BUSQUEDA_MINIMA = 3;

// ¿Qué? Minúsculas, sin tildes ni signos, con un espacio delante de cada palabra.
// ¿Para qué? Comparar solo el comienzo: «bota» encuentra «botella», pero «copor» no encuentra «icopor».
const limpiar = (texto: string) =>
  ` ${texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()}`;

export function buscarLecciones(
  contenido: ContenidoEducativo[],
  busqueda: string,
): ContenidoEducativo[] {
  // ¿Qué? Cada palabra sin su plural, para que «pilas» encuentre «pila».
  const palabras = limpiar(busqueda)
    .trim()
    .split(" ")
    .filter((p) => p.length >= BUSQUEDA_MINIMA)
    .map((p) => ` ${p.replace(/(es|s)$/, "")}`);
  if (palabras.length === 0) return [];
  const enTitulo = (m: ContenidoEducativo) =>
    palabras.every((p) => limpiar(m.titulo_tema).includes(p));
  return contenido
    .filter((m) => {
      const texto = limpiar(
        `${m.titulo_tema} ${m.modulo_categoria} ${m.cuerpo_texto} ${m.palabras_clave.join(" ")}`,
      );
      return palabras.every((p) => texto.includes(p));
    })
    .sort((a, b) => Number(enTitulo(b)) - Number(enTitulo(a)));
}
