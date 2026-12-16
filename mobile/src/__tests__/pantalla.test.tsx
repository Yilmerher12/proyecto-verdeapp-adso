import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text, View } from "react-native";

import { Pantalla } from "@/components/Pantalla";

// ¿Qué? Se cambia KeyboardAvoidingView por un View con un testID que deja ver las propiedades que recibe.
// ¿Para qué? Comprobar con qué comportamiento y qué compensación lo usa <Pantalla>, sin teclado real.
jest.mock("react-native/Libraries/Components/Keyboard/KeyboardAvoidingView", () => {
  const { View: Vista } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: (props: object) => <Vista testID="evitador-del-teclado" {...props} />,
  };
});

// ¿Qué? Pruebas de que <Pantalla> evita el teclado (issue #844).
// ¿Para qué? Las 46 pantallas heredan el comportamiento de este contenedor: si deja de envolver el contenido, el
//           teclado vuelve a tapar los campos en toda la app.
// ¿Impacto? Jest no tiene teclado ni pantalla real: aquí solo se comprueba la estructura y el dato que se le pasa a
//           KeyboardAvoidingView. Que el campo quede sobre el teclado se ve solo en el teléfono.
describe("Pantalla y el teclado", () => {
  it("envuelve el contenido en un KeyboardAvoidingView con comportamiento «padding»", async () => {
    await render(
      <Pantalla>
        <Text>Contenido</Text>
      </Pantalla>,
    );

    const evitador = screen.getByTestId("evitador-del-teclado");
    expect(evitador.props.behavior).toBe("padding");
    expect(evitador.props.keyboardVerticalOffset).toBe(0);
    expect(screen.getByText("Contenido")).toBeOnTheScreen();
    // El contenido es hijo del evitador del teclado, no hermano.
    expect(screen.getByTestId("evitador-del-teclado")).toContainElement(
      screen.getByText("Contenido"),
    );
  });

  it("compensa la distancia que hay desde arriba de la pantalla hasta el contenido", async () => {
    // Jest no mide pantallas: se simula que el contenido empieza 96 puntos abajo (encabezado más franja).
    const original = (View as unknown as { prototype: { measureInWindow?: unknown } }).prototype
      .measureInWindow;
    (View as unknown as { prototype: { measureInWindow: unknown } }).prototype.measureInWindow = (
      alTerminar: (x: number, y: number, ancho: number, alto: number) => void,
    ) => alTerminar(0, 96, 100, 100);

    try {
      await render(
        <Pantalla>
          <Text>Contenido</Text>
        </Pantalla>,
      );
      // El evento «layout» sube hasta el primer ancestro con onLayout: el contenedor que mide su posición.
      await fireEvent(screen.getByTestId("evitador-del-teclado"), "layout", {
        nativeEvent: { layout: { x: 0, y: 0, width: 100, height: 100 } },
      });
      expect(screen.getByTestId("evitador-del-teclado").props.keyboardVerticalOffset).toBe(96);
    } finally {
      (View as unknown as { prototype: { measureInWindow?: unknown } }).prototype.measureInWindow =
        original;
    }
  });
});
