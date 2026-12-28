/**
 * Archivo: lib/leccionFormulario.ts
 * ¿Qué? Convierte el texto guardado de una lección en los campos del formulario, y al revés.
 * ¿Para qué? El Administrador escribe por tarjetas, pero la lección se guarda como un solo texto Markdown:
 *           así el buscador y la app siguen leyendo lo mismo (issue #960).
 * ¿Impacto? Nada de una lección anterior se pierde: su introducción y su fuente tienen campo propio.
 */

import { partesDeLeccion } from "@/lib/muroLeccion";

export const MAX_TARJETAS = 6;
export const MAX_PUNTOS = 4;
export const MIN_PREGUNTAS = 6;
export const MAX_PREGUNTAS = 7;

export interface Tarjeta {
  id: string;
  titulo: string;
  texto: string;
  imagen: string;
}

export const tarjetaVacia = (): Tarjeta => ({
  id: crypto.randomUUID(),
  titulo: "",
  texto: "",
  imagen: "",
});

export function separarCuerpo(cuerpo: string) {
  const { introduccion, secciones, cierre, fuente } = partesDeLeccion(cuerpo);
  const tarjetas = secciones.map((s) => ({
    ...tarjetaVacia(),
    titulo: s.titulo ?? "",
    texto: s.texto,
    imagen: s.imagen ?? "",
  }));
  // ¿Para qué? El "cierre" de una lección anterior pasa a ser una tarjeta sin subtítulo, sin perder su texto.
  if (cierre) tarjetas.push({ ...tarjetaVacia(), texto: cierre });
  return { introduccion: introduccion ?? "", tarjetas, fuente: fuente?.texto ?? "" };
}

export function unirCuerpo(introduccion: string, tarjetas: Tarjeta[], fuente: string): string {
  const bloques = [introduccion.trim()];
  for (const t of tarjetas) {
    bloques.push(`## ${t.titulo.trim()}`.trim());
    if (t.imagen) bloques.push(`![](${t.imagen})`);
    bloques.push(t.texto.trim());
  }
  if (fuente.trim()) bloques.push("## Fuente", fuente.trim());
  return bloques.filter(Boolean).join("\n\n");
}
