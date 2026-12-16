import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createRef } from "react";
import { Keyboard, Text, TextInput, type ScrollViewInstance } from "react-native";

import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";

// ¿Qué? Pruebas de <ScrollDeFormulario>: desliza cuando sale el teclado y el campo enfocado queda tapado.
// ¿Para qué? Sin esto, en un formulario largo el campo de abajo seguía escondido tras el teclado (issue #844).
// ¿Impacto? Jest no tiene teclado ni medidas reales: se simulan el campo enfocado (su posición dentro del contenido), el alto
//           visible y el aviso de teclado. Que se vea bien en pantalla se comprueba en el teléfono.
describe("ScrollDeFormulario", () => {
  let aviso: (() => void) | null;
  const quitar = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    aviso = null;
    jest.spyOn(Keyboard, "addListener").mockImplementation(((
      evento: string,
      alRecibir: () => void,
    ) => {
      if (evento === "keyboardDidShow") aviso = alRecibir;
      return { remove: quitar };
    }) as never);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  // Arma el scroll con 400 de alto visible, un campo enfocado en `yCampo` (mide 50) y devuelve lo desplazado.
  async function conCampoEn(yCampo: number, desplazado = 0) {
    const ref = createRef<ScrollViewInstance>();
    await render(
      <ScrollDeFormulario ref={ref} testID="scroll">
        <Text>contenido</Text>
      </ScrollDeFormulario>,
    );
    const scrollTo = jest.fn();
    Object.assign(ref.current as object, { scrollTo, getInnerViewRef: () => ({}) });
    await fireEvent(screen.getByTestId("scroll"), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 400 } },
    });
    await fireEvent.scroll(screen.getByTestId("scroll"), {
      nativeEvent: { contentOffset: { x: 0, y: desplazado } },
    });
    jest.spyOn(TextInput.State, "currentlyFocusedInput").mockReturnValue({
      measureLayout: (_contenido: unknown, alMedir: (...n: number[]) => void) =>
        alMedir(0, yCampo, 300, 50),
    } as never);
    await act(async () => {
      aviso?.();
      jest.advanceTimersByTime(150);
    });
    return scrollTo;
  }

  it("desliza lo justo cuando el campo enfocado queda tapado por el teclado", async () => {
    const scrollTo = await conCampoEn(600);
    // El campo termina en 650; con 24 de margen y 400 visibles, hay que bajar a 274.
    expect(scrollTo).toHaveBeenCalledWith({ y: 274, animated: true });
  });

  it("no mueve nada si el campo ya se ve", async () => {
    const scrollTo = await conCampoEn(100);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("sube si el campo quedó arriba, fuera de lo que se ve", async () => {
    const scrollTo = await conCampoEn(100, 300);
    expect(scrollTo).toHaveBeenCalledWith({ y: 76, animated: true });
  });

  it("deja de escuchar el teclado al salir de la pantalla", async () => {
    const { unmount } = await render(
      <ScrollDeFormulario>
        <Text>contenido</Text>
      </ScrollDeFormulario>,
    );
    unmount();
    expect(quitar).toHaveBeenCalled();
  });
});
