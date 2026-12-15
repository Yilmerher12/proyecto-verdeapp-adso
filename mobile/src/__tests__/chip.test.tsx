import "@testing-library/react-native/matchers";

import { render, screen } from "@testing-library/react-native";
import { StyleSheet, useColorScheme } from "react-native";

import { Chip } from "@/components/Chip";
import {
  bandaDePrioridad,
  barraDeTipoComunicado,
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
        <Chip texto="Info" tono="info" />
        <Chip texto="Morado" tono="morado" />
        <Chip texto="Peligro" tono="peligro" />
      </>,
    );

    expect(colorDeFondo("Neutro")).toBe(Colors.light.inset);
    expect(colorDeFondo("Éxito")).toBe(Colors.light.exitoSoft);
    expect(colorDeFondo("Aviso")).toBe(Colors.light.warningSoft);
    expect(colorDeFondo("Info")).toBe(Colors.light.infoSoft);
    expect(colorDeFondo("Morado")).toBe(Colors.light.moradoSoft);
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
  it("la banda de la tarjeta: alta roja, media ámbar, baja gris", () => {
    const tema = { peligro: "r", warning: "a", borderControl: "g" };
    expect(bandaDePrioridad("ALTA", tema)).toBe("r");
    expect(bandaDePrioridad("MEDIA", tema)).toBe("a");
    expect(bandaDePrioridad("BAJA", tema)).toBe("g");
  });

  it("el estado de soporte como en la web: nueva ámbar, en revisión azul, resuelta verde, lo demás neutro", () => {
    expect(tonoDeEstadoSoporte("RESUELTA")).toBe("exito");
    expect(tonoDeEstadoSoporte("EN_REVISION")).toBe("info");
    expect(tonoDeEstadoSoporte("NUEVA")).toBe("aviso");
    expect(tonoDeEstadoSoporte("ALGO_NUEVO_DEL_BACKEND")).toBe("neutro");
  });

  it("la prioridad: alta roja, media ámbar, baja neutra", () => {
    expect(tonoDePrioridad("ALTA")).toBe("peligro");
    expect(tonoDePrioridad("MEDIA")).toBe("aviso");
    expect(tonoDePrioridad("BAJA")).toBe("neutro");
  });

  it("el tipo de comunicado como en la web: informativo azul, urgente rojo, convocatoria morado, mantenimiento ámbar, reciclaje verde", () => {
    expect(tonoDeTipoComunicado("INFORMATIVO")).toBe("info");
    expect(tonoDeTipoComunicado("URGENTE")).toBe("peligro");
    expect(tonoDeTipoComunicado("CONVOCATORIA")).toBe("morado");
    expect(tonoDeTipoComunicado("MANTENIMIENTO")).toBe("aviso");
    expect(tonoDeTipoComunicado("RECICLAJE")).toBe("exito");
  });

  it("la barra de la fila de un comunicado lleva el color de su tipo", () => {
    const tema = { info: "i", error: "e", morado: "m", warning: "w", exito: "x" };
    expect(barraDeTipoComunicado("INFORMATIVO", tema)).toBe("i");
    expect(barraDeTipoComunicado("URGENTE", tema)).toBe("e");
    expect(barraDeTipoComunicado("CONVOCATORIA", tema)).toBe("m");
    expect(barraDeTipoComunicado("MANTENIMIENTO", tema)).toBe("w");
    expect(barraDeTipoComunicado("RECICLAJE", tema)).toBe("x");
  });
});
