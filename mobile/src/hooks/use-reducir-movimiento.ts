import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

// ¿Qué? Dice si la persona activó «Reducir movimiento» en los ajustes del teléfono (accesibilidad).
// ¿Para qué? Quien se marea o se distrae con el movimiento no debe ver ninguna animación: toda animación de la app llama a este
//           hook y, si responde `true`, salta al estado final sin transición (issue #860).
// ¿Impacto? Arranca con el valor que Reanimated leyó al abrir la app (así la primera pantalla ya nace sin animar) y se mantiene al día
//           si la persona cambia el ajuste con la app abierta. No dibuja nada: solo responde sí o no.
export function useReducirMovimiento(): boolean {
  const alAbrirLaApp = useReducedMotion();
  const [activo, setActivo] = useState(alAbrirLaApp);

  useEffect(() => {
    let vigente = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((valor) => vigente && setActivo(valor));
    const suscripcion = AccessibilityInfo.addEventListener("reduceMotionChanged", setActivo);
    return () => {
      vigente = false;
      suscripcion.remove();
    };
  }, []);

  return activo;
}
