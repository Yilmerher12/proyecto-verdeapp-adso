import "@testing-library/react-native/matchers";

import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, useColorScheme } from "react-native";

import { Boton } from "@/components/Boton";
import { Colors, Radios } from "@/constants/theme";

// ¿Qué? Pruebas del botón común: sus tres variantes, el estado apagado y el de cargando.
// ¿Para qué? Si una variante pierde su color, el botón de peligro vuelve a verse igual que uno normal (el fallo que se vio en el
//           teléfono) y nadie lo nota hasta probar a mano.
// ¿Impacto? Se prueba en modo claro y oscuro: cada variante toma sus colores del tema, no del código.
const modo = jest.mocked(useColorScheme);

function fondoDe(texto: string): string {
  const boton = screen.getByRole("button", { name: texto });
  return (
    Array.isArray(boton.props.style)
      ? Object.assign({}, ...boton.props.style.flat())
      : boton.props.style
  ).backgroundColor;
}

describe("Boton", () => {
  beforeEach(() => modo.mockReturnValue("light"));

  it("la variante principal usa el color de acento", async () => {
    await render(<Boton etiqueta="Guardar" alPresionar={() => {}} />);

    expect(fondoDe("Guardar")).toBe(Colors.light.accent);
  });

  it("la variante secundaria usa el fondo suave y la de peligro el rojo: no se ven iguales", async () => {
    await render(
      <>
        <Boton etiqueta="Editar" variante="secundario" alPresionar={() => {}} />
        <Boton etiqueta="Dejar de administrar" variante="peligro" alPresionar={() => {}} />
      </>,
    );

    expect(fondoDe("Editar")).toBe(Colors.light.secundario);
    expect(fondoDe("Dejar de administrar")).toBe(Colors.light.peligro);
    expect(fondoDe("Editar")).not.toBe(fondoDe("Dejar de administrar"));
  });

  it("en modo oscuro toma los colores oscuros", async () => {
    modo.mockReturnValue("dark");
    await render(<Boton etiqueta="Borrar" variante="peligro" alPresionar={() => {}} />);

    expect(fondoDe("Borrar")).toBe(Colors.dark.peligro);
  });

  it("es una píldora sin borde y mide al menos 48 de alto, en las tres variantes", async () => {
    await render(
      <>
        <Boton etiqueta="Uno" alPresionar={() => {}} />
        <Boton etiqueta="Dos" variante="secundario" alPresionar={() => {}} />
        <Boton etiqueta="Tres" variante="peligro" alPresionar={() => {}} />
      </>,
    );

    for (const texto of ["Uno", "Dos", "Tres"]) {
      const estilo = StyleSheet.flatten(screen.getByRole("button", { name: texto }).props.style);
      expect(estilo.borderRadius).toBe(Radios.pildora);
      expect(estilo.borderWidth).toBeUndefined();
      expect(estilo.minHeight).toBeGreaterThanOrEqual(48);
    }
  });

  it("al tocarlo llama a la acción", async () => {
    const alPresionar = jest.fn();
    await render(<Boton etiqueta="Guardar" alPresionar={alPresionar} />);

    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    expect(alPresionar).toHaveBeenCalledTimes(1);
  });

  it("apagado no responde al toque y se anuncia desactivado", async () => {
    const alPresionar = jest.fn();
    await render(<Boton etiqueta="Guardar" alPresionar={alPresionar} deshabilitado />);

    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    expect(alPresionar).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("cargando se apaga y muestra el indicador", async () => {
    await render(<Boton etiqueta="Enviar" alPresionar={() => {}} cargando />);

    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Enviar" })).toHaveProp("accessibilityState", {
      disabled: true,
      busy: true,
    });
  });

  it("la etiqueta de accesibilidad reemplaza al texto para los lectores de pantalla", async () => {
    await render(
      <Boton etiqueta="Editar" accesibilidad="Editar punto Eca Norte" alPresionar={() => {}} />,
    );

    expect(screen.getByRole("button", { name: "Editar punto Eca Norte" })).toBeOnTheScreen();
  });
});
