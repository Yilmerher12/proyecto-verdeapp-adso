import "@testing-library/react-native/matchers";

import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text, useColorScheme } from "react-native";

import { Fila } from "@/components/Fila";
import { Tarjeta } from "@/components/Tarjeta";
import { Colors, Radios } from "@/constants/theme";

// ¿Qué? Pruebas de las piezas base del rediseño: la tarjeta sin borde y la fila con línea fina.
// ¿Para qué? Si la tarjeta vuelve a llevar borde o pierde sus esquinas de 16, todas las pantallas lo heredan sin que nadie lo note.
// ¿Impacto? Se mira el estilo ya combinado (`StyleSheet.flatten`), no cada capa por separado.
const modo = jest.mocked(useColorScheme);

describe("Tarjeta", () => {
  beforeEach(() => modo.mockReturnValue("light"));

  it("es una tarjeta rellena de esquinas de 16 y sin borde", async () => {
    await render(
      <Tarjeta accesibilidad="Ficha">
        <Text>Hola</Text>
      </Tarjeta>,
    );

    const estilo = StyleSheet.flatten(screen.getByLabelText("Ficha").props.style);
    expect(estilo.backgroundColor).toBe(Colors.light.card);
    expect(estilo.borderRadius).toBe(Radios.tarjeta);
    expect(estilo.borderWidth).toBeUndefined();
  });

  it("toma el color del modo oscuro y deja cambiar el relleno", async () => {
    modo.mockReturnValue("dark");
    await render(
      <Tarjeta accesibilidad="Aviso" color={Colors.dark.warningSoft}>
        <Text>Hola</Text>
      </Tarjeta>,
    );

    expect(StyleSheet.flatten(screen.getByLabelText("Aviso").props.style).backgroundColor).toBe(
      Colors.dark.warningSoft,
    );
  });

  it("con alPresionar es un botón que responde al toque", async () => {
    const alPresionar = jest.fn();
    await render(
      <Tarjeta accesibilidad="Abrir" alPresionar={alPresionar}>
        <Text>Hola</Text>
      </Tarjeta>,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Abrir" }));

    expect(alPresionar).toHaveBeenCalledTimes(1);
  });

  it("sin alPresionar no es un botón", async () => {
    await render(
      <Tarjeta>
        <Text>Hola</Text>
      </Tarjeta>,
    );

    expect(screen.queryByRole("button")).not.toBeOnTheScreen();
  });
});

describe("Fila", () => {
  it("lleva una línea fina arriba, salvo la primera del grupo", async () => {
    modo.mockReturnValue("light");
    await render(
      <>
        <Fila primera>
          <Text>Uno</Text>
        </Fila>
        <Fila>
          <Text>Dos</Text>
        </Fila>
      </>,
    );

    const uno = StyleSheet.flatten(screen.getByText("Uno").parent?.props.style);
    const dos = StyleSheet.flatten(screen.getByText("Dos").parent?.props.style);
    expect(uno.borderTopWidth).toBeUndefined();
    expect(dos.borderTopWidth).toBe(1);
    expect(dos.borderTopColor).toBe(Colors.light.border);
  });
});
