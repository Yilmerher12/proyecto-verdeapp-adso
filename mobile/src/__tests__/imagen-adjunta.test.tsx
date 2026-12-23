import "@testing-library/react-native/matchers";

import { render, screen, userEvent, waitFor } from "@testing-library/react-native";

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

  it("sin foto muestra «Adjuntar imagen» y abre la hoja con las dos opciones", async () => {
    const imagen = imagenDePrueba();
    await render(<ImagenAdjunta etiqueta="Imagen" imagen={imagen} />);
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("button", { name: "Adjuntar imagen" }));

    expect(screen.getByRole("button", { name: "Tomar foto" })).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Elegir de la galería" }));
    await waitFor(() => expect(imagen.elegir).toHaveBeenCalledWith("galeria"));
  });

  it("«Tomar foto» abre la cámara", async () => {
    const imagen = imagenDePrueba();
    await render(<ImagenAdjunta etiqueta="Imagen" imagen={imagen} />);
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("button", { name: "Adjuntar imagen" }));
    await usuario.press(screen.getByRole("button", { name: "Tomar foto" }));

    await waitFor(() => expect(imagen.elegir).toHaveBeenCalledWith("camara"));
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

  it("con una foto ya elegida deja cambiarla o quitarla, sin pedir confirmación", async () => {
    const imagen = imagenDePrueba({ url: "/uploads/adjuntos/foto.png" });
    await render(<ImagenAdjunta etiqueta="Imagen" imagen={imagen} />);
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("button", { name: "Cambiar imagen" }));
    expect(screen.getByRole("button", { name: "Elegir de la galería" })).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Quitar imagen" }));
    expect(imagen.limpiar).toHaveBeenCalledTimes(1);
  });

  it("una imagen que el elemento ya tenía guardada se ve con los mismos dos botones de la esquina, y quitarla avisa al formulario", async () => {
    const alQuitarActual = jest.fn();
    await render(
      <ImagenAdjunta
        actual="/uploads/adjuntos/foto.png"
        alQuitarActual={alQuitarActual}
        etiqueta="Imagen"
        imagen={imagenDePrueba()}
      />,
    );

    expect(screen.getByRole("button", { name: "Cambiar imagen" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Adjuntar imagen" })).not.toBeOnTheScreen();

    await userEvent.setup().press(screen.getByRole("button", { name: "Quitar imagen" }));

    expect(alQuitarActual).toHaveBeenCalledTimes(1);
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
