import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { Curvas, Destello } from "@/constants/animaciones";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";

// ¿Qué? Un resplandor de color en el borde de la pantalla que aparece y se va una sola vez (1,6 s).
// ¿Para qué? Que al abrir una auditoría se sienta de entrada cómo salió (issue #929). No informa nada nuevo: el nivel
//           ya está escrito y con su carita.
// ¿Impacto? No recibe toques ni lo lee el lector de pantalla. Con «Reducir movimiento» en el teléfono no sale.
export function DestelloDeBorde({ color }: { color: string }) {
  const reducir = useReducirMovimiento();
  const opacidad = useSharedValue(0);
  const estilo = useAnimatedStyle(() => ({ opacity: opacidad.get() }));

  useEffect(() => {
    if (reducir) return;
    opacidad.set(
      withSequence(
        withTiming(1, { duration: Destello.aparece, easing: Curvas.salida }),
        withTiming(0, { duration: Destello.seVa, easing: Curvas.entrada }),
      ),
    );
  }, [opacidad, reducir]);

  if (reducir) return null;
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.borde,
        { borderColor: color, boxShadow: `inset 0 0 38px 8px ${color}` },
        estilo,
      ]}
      testID="destello"
    />
  );
}

const styles = StyleSheet.create({
  borde: { borderWidth: 4, borderRadius: 24 },
});
