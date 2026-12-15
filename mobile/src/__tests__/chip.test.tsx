import "@testing-library/react-native/matchers";

import { render, screen } from "@testing-library/react-native";
import { StyleSheet, useColorScheme } from "react-native";

import { Chip } from "@/components/Chip";
import {
  tonoDeEstadoSoporte,
  tonoDePrioridad,
  tonoDeTipoComunicado,
} from "@/components/tonos-de-chip";
import { Colors } from "@/constants/theme";

// ¿Qué? Pruebas del chip común y de la regla que decide su color.
// ¿Para qué? Si «Resuelta» y «Enviada» vuelven a verse igual (el fallo que se vio en el teléfono), esta prueba lo avisa.
// ¿Impacto? Se prueba en modo claro y oscuro: el color sale del tema, no del código.
const modo = jest.mocked(useColorScheme);

function colorDeFondo(texto: string): string {
  const chip = screen.getByText(texto).parent;
  return StyleSheet.flatten(chip?.props.style).backgroundColor as string;
}

describe("Chip", () => {
  beforeEach(() => modo.mockReturnValue("light"));

  it("cada tono tiene su propio color de fondo", async () => {
    await render(
      <>
        <Chip texto="Neutro" />
        <Chip texto="Éxito" tono="exito" />
        <Chip texto="Aviso" tono="aviso" />
        <Chip texto="Peligro" tono="peligro" />
      </>,
    );

    expect(colorDeFondo("Neutro")).toBe(Colors.light.inset);
    expect(colorDeFondo("Éxito")).toBe(Colors.light.exitoSoft);
    expect(colorDeFondo("Aviso")).toBe(Colors.light.warningSoft);
    expect(colorDeFondo("Peligro")).toBe(Colors.light.errorSoft);
  });

  it("en modo oscuro toma los colores oscuros", async () => {
    modo.mockReturnValue("dark");
    await render(<Chip texto="Resuelta" tono="exito" />);

    expect(colorDeFondo("Resuelta")).toBe(Colors.dark.exitoSoft);
  });

  it("muestra siempre el texto, no solo el color", async () => {
    await render(<Chip texto="Prioridad alta" tono="peligro" />);

    expect(screen.getByText("Prioridad alta")).toBeOnTheScreen();
  });
});

describe("tonos de los chips", () => {
  it("el estado de soporte: resuelta verde, en revisión ámbar, lo demás neutro", () => {
    expect(tonoDeEstadoSoporte("RESUELTA")).toBe("exito");
    expect(tonoDeEstadoSoporte("EN_REVISION")).toBe("aviso");
    expect(tonoDeEstadoSoporte("NUEVA")).toBe("neutro");
    expect(tonoDeEstadoSoporte("ALGO_NUEVO_DEL_BACKEND")).toBe("neutro");
  });

  it("la prioridad: alta roja, media ámbar, baja neutra", () => {
    expect(tonoDePrioridad("ALTA")).toBe("peligro");
    expect(tonoDePrioridad("MEDIA")).toBe("aviso");
    expect(tonoDePrioridad("BAJA")).toBe("neutro");
  });

  it("el tipo de comunicado: urgente rojo, convocatoria ámbar, reciclaje verde, lo demás neutro", () => {
    expect(tonoDeTipoComunicado("URGENTE")).toBe("peligro");
    expect(tonoDeTipoComunicado("CONVOCATORIA")).toBe("aviso");
    expect(tonoDeTipoComunicado("RECICLAJE")).toBe("exito");
    expect(tonoDeTipoComunicado("INFORMATIVO")).toBe("neutro");
    expect(tonoDeTipoComunicado("MANTENIMIENTO")).toBe("neutro");
  });
});
