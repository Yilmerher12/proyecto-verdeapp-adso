import "@testing-library/react-native/matchers";

import { act, render, screen, userEvent } from "@testing-library/react-native";
import { Pressable, Text } from "react-native";

import { useConfirmar } from "@/components/VentanaConfirmacion";
import { Colors } from "@/constants/theme";
import i18n from "@/i18n";

// ¿Qué? Pruebas de la ventana de confirmación propia y de `useConfirmar`, la forma de pedirla desde una pantalla.
// ¿Para qué? Reemplaza `Alert.alert` en ocho pantallas: si cancelar confirmara, o confirmar no ejecutara la acción, se rompen las ocho (issue #861).
// ¿Impacto? Se prueba lo que una persona hace: ver el título y el mensaje, tocar «Cancelar», tocar el botón de la acción y volver con atrás de Android.
const alConfirmar = jest.fn();

function Pantalla({ color }: { color?: "verde" | "rojo" }) {
  const { pedirConfirmacion, ventana } = useConfirmar();
  return (
    <>
      <Boton
        alPresionar={() =>
          pedirConfirmacion({
            titulo: "¿Cerrar sesión?",
            mensaje: "Tendrás que volver a entrar.",
            confirmar: "Sí, cerrar sesión",
            color,
            alConfirmar,
          })
        }
      />
      {ventana}
    </>
  );
}

// Un botón mínimo para abrir la ventana; el de verdad es `Boton`, que no es lo que se prueba aquí.
function Boton({ alPresionar }: { alPresionar: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={alPresionar}>
      <Text>Abrir</Text>
    </Pressable>
  );
}

beforeAll(async () => {
  await i18n.changeLanguage("es");
});
beforeEach(() => alConfirmar.mockClear());

describe("ventana de confirmación", () => {
  it("no se ve hasta que la pantalla la pide", async () => {
    await render(<Pantalla />);

    expect(screen.queryByText("¿Cerrar sesión?")).not.toBeOnTheScreen();
  });

  it("muestra la pregunta, el efecto y dos botones: Cancelar y el de la acción", async () => {
    await render(<Pantalla />);
    await userEvent.setup().press(screen.getByText("Abrir"));

    expect(screen.getByText("¿Cerrar sesión?")).toBeOnTheScreen();
    expect(screen.getByText("Tendrás que volver a entrar.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Sí, cerrar sesión" })).toBeOnTheScreen();
  });

  it("«Cancelar» cierra la ventana sin ejecutar la acción", async () => {
    await render(<Pantalla />);
    const usuario = userEvent.setup();
    await usuario.press(screen.getByText("Abrir"));
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(alConfirmar).not.toHaveBeenCalled();
    expect(screen.queryByText("¿Cerrar sesión?")).not.toBeOnTheScreen();
  });

  it("el botón de la acción la ejecuta una vez y cierra la ventana", async () => {
    await render(<Pantalla />);
    const usuario = userEvent.setup();
    await usuario.press(screen.getByText("Abrir"));
    await usuario.press(screen.getByRole("button", { name: "Sí, cerrar sesión" }));

    expect(alConfirmar).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("¿Cerrar sesión?")).not.toBeOnTheScreen();
  });

  it("el botón de atrás de Android equivale a «Cancelar»", async () => {
    await render(<Pantalla />);
    await userEvent.setup().press(screen.getByText("Abrir"));

    // El botón de atrás de Android llama a `onRequestClose` del `Modal`.
    const ventana = screen.getByTestId("ventana-confirmacion", { includeHiddenElements: true });
    let modal = ventana.parent;
    while (modal && !modal.props.onRequestClose) modal = modal.parent;
    await act(async () => modal?.props.onRequestClose());

    expect(alConfirmar).not.toHaveBeenCalled();
    expect(screen.queryByText("¿Cerrar sesión?")).not.toBeOnTheScreen();
  });

  it("el botón de confirmar es verde por defecto y rojo si se pide", async () => {
    const { unmount } = await render(<Pantalla />);
    const usuario = userEvent.setup();
    await usuario.press(screen.getByText("Abrir"));
    const verde = screen.getByRole("button", { name: "Sí, cerrar sesión" });
    expect(verde).toHaveStyle({ backgroundColor: Colors.light.accent });
    await unmount();

    await render(<Pantalla color="rojo" />);
    await usuario.press(screen.getByText("Abrir"));
    expect(screen.getByRole("button", { name: "Sí, cerrar sesión" })).toHaveStyle({
      backgroundColor: Colors.light.peligro,
    });
  });
});
