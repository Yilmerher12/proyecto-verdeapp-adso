import { Keyboard } from "react-native";

// ¿Qué? Corre `accion` cuando el teclado ya bajó; si no está abierto, de una vez.
// ¿Para qué? Abrir una ventana mientras una hoja bajaba con el teclado se veía como un fallo.
// ¿Impacto? El plazo de 400 ms cubre el caso en que Android no avisa que el teclado se cerró.
export function alBajarElTeclado(accion: () => void): void {
  if (!Keyboard.isVisible()) return accion();
  let plazo: ReturnType<typeof setTimeout> | undefined = undefined;
  const correr = () => {
    clearTimeout(plazo);
    oyente.remove();
    accion();
  };
  const oyente = Keyboard.addListener("keyboardDidHide", correr);
  plazo = setTimeout(correr, 400);
  Keyboard.dismiss();
}
