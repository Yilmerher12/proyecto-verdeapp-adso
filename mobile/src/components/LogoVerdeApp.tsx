import Svg, { Path } from "react-native-svg";

import { LOGO_ALTO, LOGO_ANCHO, LOGO_TRAZO } from "@/constants/logo";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La marca de VerdeApp (la hoja, sin el nombre; el nombre va como texto al lado), de `alto` puntos de alto y con el ancho que le toca por su proporción.
// ¿Para qué? Es el `BrandLogo` de la web en su variante `mark`. El color es el verde de marca de useTheme() (`link`), que se lee en modo claro y oscuro.
// ¿Impacto? Es la marca de la app: lleva `accessibilityLabel` para los lectores de pantalla.
export function LogoVerdeApp({ alto = 56 }: { alto?: number }) {
  const theme = useTheme();
  return (
    <Svg
      accessibilityLabel="VerdeApp"
      accessibilityRole="image"
      height={alto}
      viewBox={`0 0 ${LOGO_ANCHO} ${LOGO_ALTO}`}
      width={(alto * LOGO_ANCHO) / LOGO_ALTO}
    >
      <Path d={LOGO_TRAZO} fill={theme.link} fillRule="evenodd" />
    </Svg>
  );
}
