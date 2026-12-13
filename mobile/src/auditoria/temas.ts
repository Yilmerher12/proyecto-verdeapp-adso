import type { components } from "@/api/esquema-api";

type Contenido = components["schemas"]["ContenidoEducativoResponse"];

// ¿Qué? Los temas que el Reciclador puede elegir al auditar: las categorías del catálogo educativo, en el mismo orden que el
//       catálogo, sin las que no se pueden calificar en una sola visita.
// ¿Para qué? Es `fe/src/config/categoriasEducativas.ts` y `AuditoriaConjuntoForm.tsx` de la web. Se deriva del catálogo real y no
//           de una lista aparte que se pueda desactualizar.
// ¿Impacto? El valor que se guarda es el NOMBRE REAL de la categoría (así la auditoría queda ligada al catálogo educativo, RQF-013);
//           `etiquetaDeTema` solo cambia lo que se MUESTRA. Una categoría que no esté en las listas se muestra con su nombre real
//           y va al final por orden alfabético. Si la web cambia estas listas hay que cambiarlas aquí también.
export const CATEGORIAS_NO_AUDITABLES = new Set<string>([
  "Economía circular y aprovechamiento",
  "Aparatos, llantas y baterías",
]);

const ORDEN_CATEGORIAS: string[] = [
  "Separación en la fuente y código de colores",
  "Tipos de residuos y su preparación",
  "Economía circular y aprovechamiento",
  "Marco distrital y consumo responsable",
  "Puntos limpios y Ecopuntos",
  "Residuos de construcción y demolición",
  "Residuos peligrosos del hogar",
  "Aparatos, llantas y baterías",
];

const NOMBRE_SIMPLE_CATEGORIA: Record<string, string> = {
  "Separación en la fuente y código de colores": "Separación por colores de bolsa",
  "Tipos de residuos y su preparación": "Cómo preparar el material",
  "Puntos limpios y Ecopuntos": "Objetos grandes (muebles, colchones)",
  "Residuos de construcción y demolición": "Escombros de obra o remodelación",
  "Marco distrital y consumo responsable": "Cantidad de basura generada",
  "Economía circular y aprovechamiento": "Por qué es importante reciclar",
  "Residuos peligrosos del hogar": "Peligrosos mezclados con las bolsas",
};

export function temasAuditables(contenido: Pick<Contenido, "modulo_categoria">[]): string[] {
  const posicion = (nombre: string) => {
    const i = ORDEN_CATEGORIAS.indexOf(nombre);
    return i === -1 ? ORDEN_CATEGORIAS.length : i;
  };
  return Array.from(new Set(contenido.map((c) => c.modulo_categoria)))
    .filter((nombre) => !CATEGORIAS_NO_AUDITABLES.has(nombre))
    .sort((a, b) => posicion(a) - posicion(b) || a.localeCompare(b, "es"));
}

export function etiquetaDeTema(categoria: string): string {
  return NOMBRE_SIMPLE_CATEGORIA[categoria] ?? categoria;
}
