import "@testing-library/react-native/matchers";

import { fireEvent, render, screen } from "@testing-library/react-native";
import { Platform } from "react-native";

import { CampoDeFecha } from "@/components/CampoDeFecha";
import i18n from "@/i18n";

// ¿Qué? Pruebas del campo de fecha: abre el calendario, elige una fecha y se cierra con los eventos nuevos de la librería
//       (`onValueChange` y `onDismiss`; `onChange` está marcado como obsoleto).
// ¿Para qué? Que el calendario se cierre al descartarlo y que elegir una fecha la entregue sin pasar por UTC (issue #826).
// ¿Impacto? El calendario real es nativo: se cambia por dos botones de prueba, «Elegir 6 dic» (onValueChange) y «Descartar»
//           (onDismiss).
const mockFecha = new Date(2026, 11, 6);
jest.mock("@react-native-community/datetimepicker", () => {
  const { Pressable, Text } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: ({
      onValueChange,
      onDismiss,
    }: {
      onValueChange: (e: { type: string }, f: Date) => void;
      onDismiss: () => void;
    }) => (
      <>
        <Pressable onPress={() => onValueChange({ type: "set" }, mockFecha)}>
          <Text>Elegir 6 dic</Text>
        </Pressable>
        <Pressable onPress={onDismiss}>
          <Text>Descartar</Text>
        </Pressable>
      </>
    ),
  };
});

const campo = (alCambiar: (f: string) => void) => (
  <CampoDeFecha
    alCambiar={alCambiar}
    etiqueta="Fecha de expiración"
    maximo="2027-12-31"
    minimo="2026-12-01"
    valor=""
  />
);

describe("CampoDeFecha", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  it("al tocarlo abre el calendario y al descartarlo se cierra sin cambiar la fecha", async () => {
    const alCambiar = jest.fn();
    await render(campo(alCambiar));
    expect(screen.queryByText("Descartar")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: /Fecha de expiración/ }));
    expect(screen.getByText("Descartar")).toBeOnTheScreen();
    await fireEvent.press(screen.getByText("Descartar"));

    expect(screen.queryByText("Descartar")).toBeNull();
    expect(alCambiar).not.toHaveBeenCalled();
  });

  it("al elegir una fecha la entrega como AAAA-MM-DD con el día local", async () => {
    const alCambiar = jest.fn();
    await render(campo(alCambiar));
    await fireEvent.press(screen.getByRole("button", { name: /Fecha de expiración/ }));

    await fireEvent.press(screen.getByText("Elegir 6 dic"));

    expect(alCambiar).toHaveBeenCalledWith("2026-12-06");
  });

  it("en Android el calendario se cierra solo al elegir; en iPhone queda abierto hasta «Listo»", async () => {
    const alCambiar = jest.fn();
    jest.replaceProperty(Platform, "OS", "android");
    const { unmount } = await render(campo(alCambiar));
    await fireEvent.press(screen.getByRole("button", { name: /Fecha de expiración/ }));
    await fireEvent.press(screen.getByText("Elegir 6 dic"));
    expect(screen.queryByText("Elegir 6 dic")).toBeNull();
    await unmount();

    jest.replaceProperty(Platform, "OS", "ios");
    await render(campo(alCambiar));
    await fireEvent.press(screen.getByRole("button", { name: /Fecha de expiración/ }));
    await fireEvent.press(screen.getByText("Elegir 6 dic"));
    expect(screen.getByText("Elegir 6 dic")).toBeOnTheScreen();
  });
});
