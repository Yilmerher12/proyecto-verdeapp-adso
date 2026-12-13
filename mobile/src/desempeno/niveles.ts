import type { ComponentProps } from "react";
import type { SymbolView } from "expo-symbols";

import type { ThemeColors } from "@/constants/theme";
import type { NivelDesempeno } from "@/desempeno/calculos";

// ¿Qué? Lo que se ve de cada nivel (Bueno, Regular, Malo): su ícono y los colores del tramo y del número.
// ¿Para qué? Es `config/nivelesDesempeno.ts` de la web. Una sola lista para la gráfica, la leyenda, la tabla, el
//           ranking y las filas de auditorías.
// ¿Impacto? El color nunca es la única señal: cada nivel tiene un ícono de forma distinta (visto bueno, menos, equis)
//           y su nombre. Los colores son nombres del tema (`useTheme()`), no valores sueltos.
export type NombreDeIcono = ComponentProps<typeof SymbolView>["name"];

export const NIVELES: Record<
  NivelDesempeno,
  { icono: NombreDeIcono; relleno: keyof ThemeColors; numero: keyof ThemeColors }
> = {
  BUENA: {
    icono: { ios: "checkmark.circle", android: "check_circle" },
    relleno: "nivelBueno",
    numero: "onNivelBueno",
  },
  REGULAR: {
    icono: { ios: "minus.circle", android: "remove_circle" },
    relleno: "nivelRegular",
    numero: "onNivelRegular",
  },
  DEFICIENTE: {
    icono: { ios: "xmark.circle", android: "cancel" },
    relleno: "nivelMalo",
    numero: "onNivelMalo",
  },
};
