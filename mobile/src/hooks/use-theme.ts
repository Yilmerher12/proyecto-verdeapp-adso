import { useColorScheme } from "react-native";

import { Colors, type ThemeColors } from "@/constants/theme";

// ¿Qué? Hook que devuelve los colores que corresponden al modo del teléfono (claro u oscuro).
// ¿Para qué? Que cada pantalla pida un color por nombre (theme.card) sin saber en qué modo está.
// ¿Impacto? Los colores siempre deben llegar por este hook: con el React Compiler activado, una
//           pantalla que no llama a useColorScheme() no se vuelve a dibujar al cambiar el modo.
//           useColorScheme devuelve "light", "dark" o null; con null se usa el modo claro.
export function useTheme(): ThemeColors {
  const scheme = useColorScheme();
  return Colors[scheme === "dark" ? "dark" : "light"];
}
