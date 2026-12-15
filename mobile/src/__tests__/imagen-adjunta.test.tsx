import "@testing-library/react-native/matchers";

import { render, screen, userEvent } from "@testing-library/react-native";
import { Alert } from "react-native";

import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import type { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import i18n from "@/i18n";

// ¿Qué? Pruebas del campo de imagen adjunta: elegir una foto, cambiarla, quitarla y lo que se ve mientras sube.
// ¿Para qué? Mientras una foto sube no se puede elegir otra (issue #827), el avance no inventa un «0 %» cuando el servidor no manda el
//           total, y una foto ya elegida se puede cambiar sin tener que quitarla primero.
// ¿Impacto? Se prueba el componente solo, con un `imagen` de mentira: lo que hace el hook al subir se prueba en `subida.test.tsx`.
type Imagen = ReturnType<typeof useImagenAdjunta>;

function imagenDePrueba(cambios: Partial<Imagen> = {}): Imagen {
  return {
    url: "",
    subiendo: false,
    progreso: null,
    error: null,
    fallo: false,
    elegir: jest.fn(async () => undefined),
    reintentar: jest.fn(async () => undefined),
    limpiar: jest.fn(),
    ...cambios,
  };
}

describe("ImagenAdjunta", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  afterEach(() => jest.restoreAllMocks());

  it("sin foto muestra «Adjuntar imagen» y pregunta de dónde sacarla", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const imagen = imagenDePrueba();
    await render(<ImagenAdjunta etiqueta="Imagen" imagen={imagen} />);

    await userEvent.setup().press(screen.getByRole("button", { name: "Adjuntar imagen" }));

    expect(alerta).toHaveBeenCalledTimes(1);
    const botones = alerta.mock.calls[0]?.[2] ?? [];
    botones.find((b) => b.text === "Elegir de la galería")?.onPress?.();
    expect(imagen.elegir).toHaveBeenCalledWith("galeria");
  });

  it("mientras una foto sube, no deja elegir otra y dice «Subiendo…» sin inventar un porcentaje", async () => {
    await render(
      <ImagenAdjunta
        etiqueta="Imagen"
        imagen={imagenDePrueba({ subiendo: true, progreso: null })}
      />,
    );

    expect(screen.getByRole("button", { name: /Adjuntar imagen/ })).toBeDisabled();
    expect(screen.getByText("Subiendo…")).toBeOnTheScreen();
    expect(screen.queryByText(/0%/)).toBeNull();
  });

  it("cuando se conoce el avance muestra el porcentaje", async () => {
    await render(
      <ImagenAdjunta etiqueta="Imagen" imagen={imagenDePrueba({ subiendo: true, progreso: 40 })} />,
    );

    expect(screen.getByText("Enviando… 40%")).toBeOnTheScreen();
  });

  it("con una foto ya elegida deja cambiarla o quitarla", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const imagen = imagenDePrueba({ url: "/uploads/adjuntos/foto.png" });
    await render(<ImagenAdjunta etiqueta="Imagen" imagen={imagen} />);
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("button", { name: "Cambiar imagen" }));
    expect(alerta).toHaveBeenCalledTimes(1);

    await usuario.press(screen.getByRole("button", { name: "Quitar imagen" }));
    expect(imagen.limpiar).toHaveBeenCalledTimes(1);
  });

  it("mientras se sube el reemplazo, «Cambiar» y «Quitar» no se pueden usar", async () => {
    await render(
      <ImagenAdjunta
        etiqueta="Imagen"
        imagen={imagenDePrueba({ url: "/uploads/adjuntos/foto.png", subiendo: true })}
      />,
    );

    expect(screen.getByRole("button", { name: "Cambiar imagen" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Quitar imagen" })).toBeDisabled();
  });
});
