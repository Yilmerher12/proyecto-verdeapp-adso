import { StyleSheet } from "react-native";

// ¿Qué? Ayudante para las pruebas: dice si un elemento queda dentro de un margen lateral de al menos 16, mirando él y los
//       elementos que lo envuelven.
// ¿Para qué? En el teléfono se vio texto y tarjetas pegados al borde de la pantalla (issue #826). Una prueba no ve píxeles, pero sí
//           puede comprobar que algún envoltorio le pone ese margen.
// ¿Impacto? Solo lo importan las pruebas; la app no lo usa.
type Nodo = { props?: { style?: unknown }; parent: Nodo | null };

export function tieneMargenLateral(elemento: Nodo | null, minimo = 16): boolean {
  for (let actual = elemento; actual; actual = actual.parent) {
    const estilo = StyleSheet.flatten(actual.props?.style as never) ?? {};
    const lado =
      estilo.paddingHorizontal ?? estilo.marginHorizontal ?? estilo.padding ?? estilo.margin;
    if (typeof lado === "number" && lado >= minimo) return true;
  }
  return false;
}
