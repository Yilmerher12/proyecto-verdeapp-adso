import type { ReactNode } from "react";
import { View } from "react-native";

import { EvitarTeclado } from "@/components/EvitarTeclado";
import { FranjaSinConexion } from "@/components/FranjaSinConexion";

// ¿Qué? Contenedor de toda pantalla de la app: la franja de «sin conexión» arriba y el contenido debajo, dentro de
//           <EvitarTeclado>.
// ¿Para qué? Que la franja salga siempre justo debajo del encabezado y empuje el contenido, y que el teclado no tape
//           el campo que se escribe ni el botón de enviar (issue #844). Toda pantalla nueva envuelve su contenido en
//           <Pantalla> y hereda las dos cosas sin hacer nada.
// ¿Impacto? Ocupa todo el espacio disponible (flex: 1); el fondo ya lo pone la navegación.
export function Pantalla({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <FranjaSinConexion />
      <EvitarTeclado>{children}</EvitarTeclado>
    </View>
  );
}
