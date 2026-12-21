import { useSyncExternalStore } from "react";
import { AccessibilityInfo } from "react-native";

// ¿Qué? Dice si la persona activó «Reducir movimiento» (o «Quitar animaciones») en los ajustes del teléfono.
// ¿Para qué? Quien se marea o se distrae con el movimiento no debe ver ninguna animación: toda animación de la app llama a este
//           hook y, si responde `true`, salta al estado final sin transición (issue #860).
// ¿Impacto? El valor se pregunta UNA sola vez, al cargar la app, y se guarda aquí; cada pantalla lo lee ya resuelto. Antes cada
//           componente preguntaba al montarse y arrancaba en «sí anima» hasta que el teléfono respondía: la animación empezaba y se
//           cortaba a medias (el «tirón»). Se mantiene al día si la persona cambia el ajuste con la app abierta.
let activo = false;
const oyentes = new Set<() => void>();

// ¿Qué? Guarda el nuevo valor y avisa a los componentes. Se exporta para que las pruebas finjan que el teléfono cambió el ajuste.
export function fijarReducirMovimiento(valor: boolean) {
  if (valor === activo) return;
  activo = valor;
  oyentes.forEach((avisar) => avisar());
}

void AccessibilityInfo.isReduceMotionEnabled().then(fijarReducirMovimiento);
AccessibilityInfo.addEventListener("reduceMotionChanged", fijarReducirMovimiento);

function suscribir(avisar: () => void) {
  oyentes.add(avisar);
  return () => {
    oyentes.delete(avisar);
  };
}

export function useReducirMovimiento(): boolean {
  return useSyncExternalStore(
    suscribir,
    () => activo,
    () => false,
  );
}
