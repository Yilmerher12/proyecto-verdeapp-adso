import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Pantalla } from "@/components/Pantalla";
import { SolicitudOtroConjunto } from "@/components/SolicitudOtroConjunto";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pantalla «Cuenta de administrador» (`/cuenta-administrador`, sin sesión): cómo pide su cuenta quien administra un conjunto.
// ¿Para qué? Su cuenta solo se crea por invitación; antes la app lo decía en una nota que no explicaba cómo pedirla.
// ¿Impacto? El margen de abajo deja libre el espacio de los gestos del teléfono: aquí no hay barra de pestañas que lo cubra.
export default function CuentaAdministrador() {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingBottom: bottom, backgroundColor: theme.inset }}>
      <Pantalla>
        <SolicitudOtroConjunto variante="registro" />
      </Pantalla>
    </View>
  );
}
