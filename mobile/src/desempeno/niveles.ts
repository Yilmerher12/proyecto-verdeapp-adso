import type { ComponentProps } from "react";
import type { SymbolView } from "expo-symbols";

import type { ThemeColors } from "@/constants/theme";
import type { NivelDesempeno } from "@/desempeno/calculos";

// ¿Qué? Lo que se ve de cada nivel (Bueno, Regular, Malo): su carita y los colores del tramo y del número.
// ¿Para qué? Es `config/nivelesDesempeno.ts` de la web. Una sola lista para la gráfica, la leyenda, la tabla, el
//           ranking y las filas de auditorías.
// ¿Impacto? El color nunca es la única señal: cada nivel tiene una carita de forma distinta (sonrisa, neutra, triste; se dibujan
//           en `IconoNivel`) y su nombre. Cambió de ✓ − ✕ a caritas en el rediseño #847 (issue #859). Los colores son nombres del tema (`useTheme()`), no valores sueltos.
export type NombreDeIcono = ComponentProps<typeof SymbolView>["name"];

export type CaraDeNivel = "sonrisa" | "neutra" | "triste";

export const NIVELES: Record<
  NivelDesempeno,
  { cara: CaraDeNivel; relleno: keyof ThemeColors; numero: keyof ThemeColors }
> = {
  BUENA: {
    cara: "sonrisa",
    relleno: "nivelBueno",
    numero: "onNivelBueno",
  },
  REGULAR: {
    cara: "neutra",
    relleno: "nivelRegular",
    numero: "onNivelRegular",
  },
  DEFICIENTE: {
    cara: "triste",
    relleno: "nivelMalo",
    numero: "onNivelMalo",
  },
};
