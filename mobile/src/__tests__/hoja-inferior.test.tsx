import "@testing-library/react-native/matchers";

import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { HojaInferior } from "@/components/HojaInferior";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import i18n from "@/i18n";

// ¿Qué? Pruebas de la hoja inferior común: muestra su contenido, se cierra y respeta «Reducir movimiento».
// ¿Para qué? Las tres hojas de la app y la de #862 dependen de ella: si deja de cerrarse al tocar el fondo, quedan atrapadas en pantalla.
// ¿Impacto? En Jest las animaciones terminan al instante; aquí solo se mira si la hoja PIDE animarse (`entering`) o no.
jest.mock("@/hooks/use-reducir-movimiento");
const reducir = jest.mocked(useReducirMovimiento);

function pidenAnimarse() {
  return ["hoja-fondo", "hoja-panel"].filter((id) => screen.getByTestId(id).props.entering).length;
}

describe("HojaInferior", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });
  beforeEach(() => reducir.mockReturnValue(false));

  it("muestra su contenido solo mientras está abierta", async () => {
    const { rerender } = await render(
      <HojaInferior alCerrar={() => {}} visible>
        <Text>Contenido</Text>
      </HojaInferior>,
    );
    expect(screen.getByText("Contenido")).toBeOnTheScreen();

    await rerender(
      <HojaInferior alCerrar={() => {}} visible={false}>
        <Text>Contenido</Text>
      </HojaInferior>,
    );
    expect(screen.queryByText("Contenido")).not.toBeOnTheScreen();
  });

  it("se cierra al tocar el fondo", async () => {
    const alCerrar = jest.fn();
    await render(
      <HojaInferior alCerrar={alCerrar} visible>
        <Text>Contenido</Text>
      </HojaInferior>,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));

    expect(alCerrar).toHaveBeenCalledTimes(1);
  });

  it("pide animarse el fondo y la hoja; con «Reducir movimiento» no pide nada", async () => {
    const { unmount } = await render(
      <HojaInferior alCerrar={() => {}} visible>
        <Text>Contenido</Text>
      </HojaInferior>,
    );
    expect(pidenAnimarse()).toBe(2);
    await unmount();

    reducir.mockReturnValue(true);
    await render(
      <HojaInferior alCerrar={() => {}} visible>
        <Text>Contenido</Text>
      </HojaInferior>,
    );
    expect(pidenAnimarse()).toBe(0);
  });
});
