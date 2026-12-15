import { act, renderHook } from "@testing-library/react-native";

import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { elegirImagen } from "@/imagenes/selector";
import i18n from "@/i18n";

// ¿Qué? Prueba de que una segunda elección de imagen, hecha mientras la primera sigue en camino, se ignora.
// ¿Para qué? Entre tocar «Adjuntar» y que la subida empiece (la cámara o la galería están abiertas) el botón aún no sabe que hay una
//           imagen en camino: un segundo toque abría otra elección (issue #827).
// ¿Impacto? La cámara y la galería se cambian por una función de prueba que se queda esperando hasta que la prueba la suelte.
jest.mock("@/imagenes/selector", () => ({ elegirImagen: jest.fn() }));

const selector = jest.mocked(elegirImagen);

describe("useImagenAdjunta", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(() => selector.mockReset());

  it("una segunda elección mientras la primera sigue abierta no abre otro selector", async () => {
    let soltar: () => void = () => undefined;
    selector.mockImplementation(
      () =>
        new Promise((resolver) => {
          soltar = () => resolver({ estado: "cancelado" } as never);
        }),
    );
    const { result } = await renderHook(() => useImagenAdjunta());

    let primera: Promise<void> = Promise.resolve();
    await act(async () => {
      primera = result.current.elegir("galeria");
    });
    await act(async () => {
      await result.current.elegir("camara");
    });

    expect(selector).toHaveBeenCalledTimes(1);

    await act(async () => {
      soltar();
      await primera;
    });

    await act(async () => {
      void result.current.elegir("galeria");
    });
    expect(selector).toHaveBeenCalledTimes(2);
  });
});
