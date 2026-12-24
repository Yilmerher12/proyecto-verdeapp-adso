import type { ComponentProps } from "react";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

// Espacio bajo el campo que se escribe: los botones que suben con el teclado más un respiro.
const ESPACIO_SOBRE_TECLADO = 120;

// ¿Qué? El ScrollView de todo formulario: al salir el teclado, desliza a la vez que él para dejar el campo completo a la vista.
// ¿Para qué? Antes la pantalla se acomodaba cuando el teclado ya estaba arriba: se veían dos saltos y el campo quedaba
//           cortado o tapado (issue #914).
// ¿Impacto? La pantalla que lo use va en <Pantalla sinTeclado>: con el ajuste de <Pantalla> además de este, el espacio
//           del teclado se restaría dos veces. Los botones fijos van aparte, en <BotonesFijos>. Que se vea bien se
//           comprueba en el teléfono.
export function ScrollDeFormulario(props: ComponentProps<typeof KeyboardAwareScrollView>) {
  return <KeyboardAwareScrollView bottomOffset={ESPACIO_SOBRE_TECLADO} {...props} />;
}
