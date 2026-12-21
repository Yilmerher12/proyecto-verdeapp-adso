import Svg, { Circle, Path } from "react-native-svg";

import { Medidas } from "@/constants/theme";
import { NIVELES } from "@/desempeno/niveles";
import type { NivelDesempeno } from "@/desempeno/calculos";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La carita de un nivel de auditoría: sonrisa (Bueno), neutra (Regular) o triste (Malo), de línea, no un emoji.
// ¿Para qué? Es el mismo ícono en toda la app: gráfica, leyenda, filas de auditorías, detalle y formulario (rediseño #847, issue #859).
//           Se dibuja con `react-native-svg` y no con `expo-symbols`, que no tiene las mismas caritas en Android y en iPhone.
// ¿Impacto? `relleno` (por defecto) dibuja un círculo del color del nivel con la carita encima. `linea` dibuja solo el contorno y la
//           carita en `color`, para ponerla sobre un fondo que ya tiene el color del nivel. El color no es la única señal: cada nivel
//           tiene su forma, y el nombre siempre se escribe al lado. Es decorativo para el lector de pantalla.
export function IconoNivel({
  nivel,
  tamano = Medidas.iconoNivel,
  variante = "relleno",
  color,
}: {
  nivel: NivelDesempeno;
  tamano?: number;
  variante?: "relleno" | "linea";
  color?: string;
}) {
  const theme = useTheme();
  const { cara, relleno, numero } = NIVELES[nivel];
  const trazo = variante === "relleno" ? theme[numero] : (color ?? theme.text);
  const boca =
    cara === "sonrisa"
      ? "M8 14.5 Q12 18.5 16 14.5"
      : cara === "triste"
        ? "M8 17 Q12 13 16 17"
        : "M8.5 15.5 H15.5";
  return (
    <Svg
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      height={tamano}
      viewBox="0 0 24 24"
      width={tamano}
    >
      <Circle
        cx={12}
        cy={12}
        r={variante === "relleno" ? 11 : 10}
        fill={variante === "relleno" ? theme[relleno] : "none"}
        stroke={variante === "relleno" ? "none" : trazo}
        strokeWidth={2}
      />
      <Circle cx={8.5} cy={9.5} r={1.3} fill={trazo} />
      <Circle cx={15.5} cy={9.5} r={1.3} fill={trazo} />
      <Path d={boca} fill="none" stroke={trazo} strokeLinecap="round" strokeWidth={2} />
    </Svg>
  );
}
