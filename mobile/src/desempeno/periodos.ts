// ¿Qué? Los períodos que el Administrador de Conjunto puede ver en Desempeño (4, 8 o 12 semanas) y el que se muestra al abrir (8).
// ¿Para qué? Es `fe/src/config/desempeno.ts` de la web. El backend responde 422 a cualquier otro período.
// ¿Impacto? Cambiarlos aquí sin cambiar el backend rompe la pantalla: hay que cambiar los dos juntos.
export const PERIODOS_SEMANAS = [4, 8, 12] as const;
export const SEMANAS_POR_DEFECTO = 8;
