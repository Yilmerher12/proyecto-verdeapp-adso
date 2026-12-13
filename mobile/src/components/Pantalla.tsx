import type { ReactNode } from "react";
import { View } from "react-native";

import { FranjaSinConexion } from "@/components/FranjaSinConexion";

// ¿Qué? Contenedor de toda pantalla de la app: la franja de «sin conexión» arriba y el contenido debajo.
// ¿Para qué? Que la franja salga siempre justo debajo del encabezado y empuje el contenido, sin que cada pantalla
//           la dibuje. Toda pantalla nueva envuelve su contenido en <Pantalla>.
// ¿Impacto? Ocupa todo el espacio disponible (flex: 1); el fondo ya lo pone la navegación.
export function Pantalla({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <FranjaSinConexion />
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
