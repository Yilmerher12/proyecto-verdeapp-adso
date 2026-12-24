import type { ReactNode } from "react";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { Tiempos } from "@/constants/animaciones";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";

// ¿Qué? Lo que va dentro aparece y se va desvaneciéndose.
// ¿Para qué? Un aviso o un campo que salen de golpe se ven como un error de la pantalla (issue #924).
// ¿Impacto? Con «Reducir movimiento» no anima nada.
export function Desvanecido({ children }: { children: ReactNode }) {
  const sinMovimiento = useReducirMovimiento();
  return (
    <Animated.View
      entering={sinMovimiento ? undefined : FadeIn.duration(Tiempos.desvanecido)}
      exiting={sinMovimiento ? undefined : FadeOut.duration(Tiempos.desvanecido)}
    >
      {children}
    </Animated.View>
  );
}
