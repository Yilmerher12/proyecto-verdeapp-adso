import "@testing-library/react-native/matchers";

import { render, screen } from "@testing-library/react-native";
import { StyleSheet, Text, useColorScheme } from "react-native";

import { AvisoExito } from "@/components/AvisoExito";
import { Colors } from "@/constants/theme";

// ¿Qué? Pruebas del aviso de éxito común.
// ¿Para qué? Que el mensaje de «se guardó» se vea con su fondo y se anuncie a los lectores de pantalla, y no vuelva a ser un texto
//           pequeño suelto (el fallo que se vio en el teléfono).
// ¿Impacto? Se prueba en modo claro y oscuro: los colores salen del tema.
const modo = jest.mocked(useColorScheme);

describe("AvisoExito", () => {
  beforeEach(() => modo.mockReturnValue("light"));

  it("muestra el texto con el fondo de éxito y se anuncia como alerta", async () => {
    await render(<AvisoExito texto="Auditoría enviada." />);

    const aviso = screen.getByRole("alert");
    expect(screen.getByText("Auditoría enviada.")).toBeOnTheScreen();
    expect(StyleSheet.flatten(aviso.props.style).backgroundColor).toBe(Colors.light.exitoSoft);
  });

  it("en modo oscuro toma el fondo oscuro", async () => {
    modo.mockReturnValue("dark");
    await render(<AvisoExito texto="Guardado." />);

    expect(StyleSheet.flatten(screen.getByRole("alert").props.style).backgroundColor).toBe(
      Colors.dark.exitoSoft,
    );
  });

  it("deja poner una acción al lado del texto", async () => {
    await render(
      <AvisoExito texto="Tema archivado.">
        <Text>Deshacer</Text>
      </AvisoExito>,
    );

    expect(screen.getByText("Deshacer")).toBeOnTheScreen();
  });
});
