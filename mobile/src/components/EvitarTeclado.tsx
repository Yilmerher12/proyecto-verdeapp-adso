import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { KeyboardAvoidingView, View } from "react-native";

// ¿Qué? Envuelve su contenido en un KeyboardAvoidingView (el componente de React Native que sube el contenido cuando
//           sale el teclado) ya ajustado para Android y iPhone.
// ¿Para qué? Un solo lugar con el ajuste del teclado (issue #844): <Pantalla>, el login y las ventanas emergentes con
//           campo de texto lo usan, en vez de repetir cada uno su KeyboardAvoidingView.
// ¿Impacto? Ocupa todo el espacio disponible (flex: 1). El comportamiento «padding» sirve en Android y en iPhone: en
//           Android la app se dibuja bajo las barras del sistema y la ventana ya no se achica sola con el teclado.
//           keyboardVerticalOffset es la distancia de la parte de arriba de la pantalla hasta este contenedor
//           (encabezado y franja): sin ese dato, KeyboardAvoidingView subiría el contenido de más.
export function EvitarTeclado({ children }: { children: ReactNode }) {
  const contenido = useRef<ComponentRef<typeof View>>(null);
  const [distanciaArriba, setDistanciaArriba] = useState(0);

  return (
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
  );
}
