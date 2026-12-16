import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { KeyboardAvoidingView, View } from "react-native";

import { FranjaSinConexion } from "@/components/FranjaSinConexion";

// ¿Qué? Contenedor de toda pantalla de la app: la franja de «sin conexión» arriba y el contenido debajo, dentro
//           de un KeyboardAvoidingView (el componente de React Native que sube el contenido cuando sale el teclado).
// ¿Para qué? Que la franja salga siempre justo debajo del encabezado y empuje el contenido, y que el teclado no tape
//           el campo que se escribe ni el botón de enviar (issue #844). Toda pantalla nueva envuelve su contenido en
//           <Pantalla> y hereda las dos cosas sin hacer nada.
// ¿Impacto? Ocupa todo el espacio disponible (flex: 1). El comportamiento «padding» sirve en Android y en iPhone: en
//           Android la app se dibuja bajo las barras del sistema y la ventana ya no se achica sola con el teclado.
//           keyboardVerticalOffset es la distancia de la parte de arriba de la pantalla hasta este contenedor
//           (encabezado y franja): sin ese dato, KeyboardAvoidingView subiría el contenido de más.
export function Pantalla({ children }: { children: ReactNode }) {
  const contenido = useRef<ComponentRef<typeof View>>(null);
  const [distanciaArriba, setDistanciaArriba] = useState(0);

  return (
    <View style={{ flex: 1 }}>
      <FranjaSinConexion />
      <View
        onLayout={() =>
          contenido.current?.measureInWindow?.((_x, y) => setDistanciaArriba(Math.max(y, 0)))
        }
        ref={contenido}
        style={{ flex: 1 }}
      >
        <KeyboardAvoidingView
          behavior="padding"
          keyboardVerticalOffset={distanciaArriba}
          style={{ flex: 1 }}
        >
          {children}
        </KeyboardAvoidingView>
      </View>
    </View>
  );
}
