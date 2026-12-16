import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createRef } from "react";
import { Keyboard, Text, TextInput, type ScrollViewInstance } from "react-native";

import { avisarFocoDeCampo } from "@/components/foco-de-campo";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";

// ¿Qué? Pruebas de <ScrollDeFormulario>: desliza cuando el teclado está abierto y el campo enfocado queda tapado.
// ¿Para qué? Sin esto, en un formulario largo el campo de abajo seguía escondido tras el teclado (issue #844).
// ¿Impacto? Jest no tiene teclado ni medidas reales: se simulan la posición del scroll y del campo en la pantalla, el aviso del
//           teclado y el del foco. Que se vea bien se comprueba en el teléfono.
// El scroll ocupa de 100 a 700 de la pantalla y el teclado empieza en 500: el borde visible es 500.
describe("ScrollDeFormulario", () => {
  let alSalirTeclado: ((evento: unknown) => void) | null;
  const quitar = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    alSalirTeclado = null;
    quitar.mockClear();
    jest.spyOn(Keyboard, "addListener").mockImplementation(((
      evento: string,
      alRecibir: (e: unknown) => void,
    ) => {
      if (evento === "keyboardDidShow") alSalirTeclado = alRecibir;
      return { remove: quitar };
    }) as never);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  // Arma el scroll con un campo enfocado en `campoY` (mide 50 de alto), ya desplazado `desplazado`, y devuelve el scrollTo espiado.
  async function conCampoEn(campoY: number, desplazado = 0) {
    const ref = createRef<ScrollViewInstance>();
    await render(
      <ScrollDeFormulario ref={ref} testID="scroll">
        <Text>contenido</Text>
      </ScrollDeFormulario>,
    );
    const scrollTo = jest.fn();
    Object.assign(ref.current as object, {
      scrollTo,
      measureInWindow: (alMedir: (...n: number[]) => void) => alMedir(0, 100, 300, 600),
    });
    await fireEvent.scroll(screen.getByTestId("scroll"), {
      nativeEvent: { contentOffset: { x: 0, y: desplazado } },
    });
    jest.spyOn(TextInput.State, "currentlyFocusedInput").mockReturnValue({
      measureInWindow: (alMedir: (...n: number[]) => void) => alMedir(0, campoY, 300, 50),
    } as never);
    return scrollTo;
  }

  const sacarTeclado = () =>
    act(async () => {
      alSalirTeclado?.({ endCoordinates: { screenY: 500 } });
      jest.advanceTimersByTime(150);
    });

  it("desliza lo justo cuando el campo enfocado queda tapado por el teclado", async () => {
    const scrollTo = await conCampoEn(450);
    await sacarTeclado();
    // El campo termina en 500; con 24 de margen y el borde en 500, hay que bajar 24.
    expect(scrollTo).toHaveBeenCalledWith({ y: 24, animated: true });
  });

  it("suma lo que ya estaba desplazado", async () => {
    const scrollTo = await conCampoEn(600, 300);
    await sacarTeclado();
    // 300 ya desplazado + (600 + 50 + 24 - 500) = 474.
    expect(scrollTo).toHaveBeenCalledWith({ y: 474, animated: true });
  });

  it("no mueve nada si el campo ya se ve", async () => {
    const scrollTo = await conCampoEn(200);
    await sacarTeclado();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("sube si el campo quedó arriba, fuera de lo que se ve", async () => {
    const scrollTo = await conCampoEn(110, 300);
    await sacarTeclado();
    // 300 + (110 - 24 - 100) = 286.
    expect(scrollTo).toHaveBeenCalledWith({ y: 286, animated: true });
  });

  it("acomoda el campo nuevo cuando se toca otro con el teclado ya abierto", async () => {
    const scrollTo = await conCampoEn(200);
    await sacarTeclado();
    expect(scrollTo).not.toHaveBeenCalled();

    // Se toca un campo de abajo: no sale un aviso nuevo de teclado, solo el del foco.
    jest.spyOn(TextInput.State, "currentlyFocusedInput").mockReturnValue({
      measureInWindow: (alMedir: (...n: number[]) => void) => alMedir(0, 460, 300, 50),
    } as never);
    await act(async () => {
      avisarFocoDeCampo();
      jest.advanceTimersByTime(150);
    });
    expect(scrollTo).toHaveBeenCalledWith({ y: 34, animated: true });
  });

  it("no hace nada si el teclado está cerrado", async () => {
    const scrollTo = await conCampoEn(450);
    await act(async () => {
      avisarFocoDeCampo();
      jest.advanceTimersByTime(150);
    });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("deja de escuchar al salir de la pantalla", async () => {
    const { unmount } = await render(
      <ScrollDeFormulario>
        <Text>contenido</Text>
      </ScrollDeFormulario>,
    );
    await unmount();
    expect(quitar).toHaveBeenCalledTimes(2);
  });
});
