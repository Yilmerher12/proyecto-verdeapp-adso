// ¿Qué? Las reglas de los dos datos del conjunto que el administrador puede editar: NIT y cantidad de apartamentos.
// ¿Para qué? Son `NIT_MAX_LENGTH` y `TOTAL_APARTAMENTOS_MAX` de `fe/src/lib/validacion.ts` y de `be/app/schemas/conjunto_panel.py`.
// ¿Impacto? Si el backend cambia un tope, hay que cambiarlo aquí y en la web: el backend es el que decide y rechaza lo demás.
export const NIT_MAX_LENGTH = 50;
export const TOTAL_APARTAMENTOS_MAX = 20000;

// ¿Qué? Lee el texto de «Cantidad de apartamentos»: `null` si está vacío (el dato es opcional), el número si es un entero entre 1
//       y el máximo, o «invalido» en cualquier otro caso (0, un número muy grande o letras).
export function totalDeApartamentos(texto: string): number | null | "invalido" {
  const limpio = texto.trim();
  if (limpio === "") return null;
  const numero = Number(limpio);
  const bueno = Number.isInteger(numero) && numero >= 1 && numero <= TOTAL_APARTAMENTOS_MAX;
  return bueno ? numero : "invalido";
}
