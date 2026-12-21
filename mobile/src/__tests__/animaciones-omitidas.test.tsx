import "@testing-library/react-native/matchers";

import { render, screen, waitFor } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";

import { GraficaDesempenoSemanal } from "@/components/GraficaDesempenoSemanal";
import { ListaPaginada } from "@/components/ListaPaginada";
import { ContenidoDePestana } from "@/components/Pestanas";
import { MAX_TARJETAS_ANIMADAS } from "@/constants/animaciones";
import type { SemanaDesempeno } from "@/desempeno/calculos";
import type { Bloque } from "@/hooks/use-paginado";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import i18n from "@/i18n";

// ¿Qué? Pruebas de que las animaciones se piden cuando se puede y se omiten con «Reducir movimiento» activado.
// ¿Para qué? Quien activó esa opción no debe ver ningún movimiento; si un componente olvida consultar el hook, nadie lo nota hasta
//           probarlo en un teléfono con el ajuste puesto (issue #860).
// ¿Impacto? En Jest las animaciones terminan al instante; aquí se mira si el componente PIDE animarse (`entering`) o si deja la barra
//           en su tamaño final. Cómo se ve el movimiento de verdad se prueba en el teléfono.
jest.mock("@/hooks/use-reducir-movimiento");
const reducir = jest.mocked(useReducirMovimiento);

const semana = (lunes: string, bueno: number): SemanaDesempeno => ({
  lunes,
  bueno,
  regular: 0,
  malo: 0,
});

beforeAll(async () => {
  await i18n.changeLanguage("es");
});

describe("ContenidoDePestana", () => {
  it("se desvanece al cambiar de pestaña, y con «Reducir movimiento» no", async () => {
    reducir.mockReturnValue(false);
    const { unmount } = await render(
      <ContenidoDePestana clave="a">
        <Text>Uno</Text>
      </ContenidoDePestana>,
    );
    expect(screen.getByTestId("contenido-de-pestana").props.entering).toBeDefined();
    await unmount();

    reducir.mockReturnValue(true);
    await render(
      <ContenidoDePestana clave="a">
        <Text>Uno</Text>
      </ContenidoDePestana>,
    );
    expect(screen.getByTestId("contenido-de-pestana").props.entering).toBeUndefined();
  });
});

describe("barras del desempeño", () => {
  const SEMANAS = [semana("2026-12-07", 4), semana("2026-12-14", 2)];
  const escalaDe = (indice: number) =>
    StyleSheet.flatten(
      screen.getAllByTestId("barra-semana", { includeHiddenElements: true })[indice].props.style,
    ).transform;

  it("con «Reducir movimiento» salen ya crecidas, a su tamaño final", async () => {
    reducir.mockReturnValue(true);
    await render(
      <GraficaDesempenoSemanal
        semanas={SEMANAS}
        seleccionada={null}
        alSeleccionar={() => undefined}
      />,
    );

    expect(escalaDe(0)).toEqual([{ scaleY: 1 }]);
    expect(escalaDe(1)).toEqual([{ scaleY: 1 }]);
  });

  it("sin ese ajuste empiezan en cero para crecer desde abajo", async () => {
    reducir.mockReturnValue(false);
    await render(
      <GraficaDesempenoSemanal
        semanas={SEMANAS}
        seleccionada={null}
        alSeleccionar={() => undefined}
      />,
    );

    expect(escalaDe(0)).toEqual([{ scaleY: 0 }]);
  });
});

describe("filas de una lista", () => {
  const pedir = async (): Promise<Bloque<{ id: number }>> => ({
    items: Array.from({ length: 10 }, (_, id) => ({ id })),
    total: 10,
  });
  const lista = (
    <ListaPaginada<{ id: number }>
      clave="a"
      keyExtractor={(item) => String(item.id)}
      pedir={pedir}
      renderItem={({ item }) => <Text>{`Fila ${item.id}`}</Text>}
      vacio={{ titulo: "Nada", mensaje: "Nada" }}
    />
  );

  it("solo se animan las primeras 6", async () => {
    reducir.mockReturnValue(false);
    await render(lista);

    await waitFor(() => expect(screen.getByText("Fila 9")).toBeOnTheScreen());
    expect(screen.getAllByTestId("fila-animada")).toHaveLength(MAX_TARJETAS_ANIMADAS);
  });

  it("con «Reducir movimiento» no se anima ninguna", async () => {
    reducir.mockReturnValue(true);
    await render(lista);

    await waitFor(() => expect(screen.getByText("Fila 9")).toBeOnTheScreen());
    expect(screen.queryAllByTestId("fila-animada")).toHaveLength(0);
  });
});
