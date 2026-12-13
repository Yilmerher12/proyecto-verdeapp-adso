import "@testing-library/react-native/matchers";

import { render, screen, userEvent } from "@testing-library/react-native";

import { GraficaDesempenoSemanal } from "@/components/GraficaDesempenoSemanal";
import { LeyendaNiveles } from "@/components/LeyendaNiveles";
import { TablaDesempenoSemanal } from "@/components/TablaDesempenoSemanal";
import type { SemanaDesempeno } from "@/desempeno/calculos";
import i18n from "@/i18n";

// ¿Qué? Pruebas de la gráfica de barras apiladas, su leyenda y la tabla alterna.
// ¿Para qué? Que cada semana sea un botón con su descripción hablada, que tocarlo la seleccione y que la tabla muestre
//           los mismos números que la gráfica.
// ¿Impacto? Las barras son un dibujo (react-native-svg) y se ocultan a los lectores de pantalla; lo que se prueba es lo que
//           una persona usa: los rótulos y las filas.
const semana = (lunes: string, bueno = 0, regular = 0, malo = 0): SemanaDesempeno => ({
  lunes,
  bueno,
  regular,
  malo,
});

const OCHO = [
  semana("2026-10-26", 1, 0, 0),
  semana("2026-11-02", 2, 1, 0),
  semana("2026-11-09"),
  semana("2026-11-16", 0, 2, 1),
  semana("2026-11-23", 3, 0, 0),
  semana("2026-11-30", 1, 1, 1),
  semana("2026-12-07", 4, 0, 0),
  semana("2026-12-14", 2, 1, 0),
];

beforeEach(async () => {
  await i18n.changeLanguage("es");
});

describe("GraficaDesempenoSemanal", () => {
  it("dibuja un botón por semana, con su descripción hablada", async () => {
    await render(
      <GraficaDesempenoSemanal
        semanas={OCHO}
        seleccionada={null}
        alSeleccionar={() => undefined}
      />,
    );

    expect(screen.getAllByRole("button")).toHaveLength(8);
    expect(
      screen.getByRole("button", { name: /^Semana del .*: Bueno 3, Regular 0, Malo 0$/ }),
    ).toBeOnTheScreen();
  });

  it("marca la última semana como «en curso»", async () => {
    await render(
      <GraficaDesempenoSemanal
        semanas={OCHO}
        seleccionada={null}
        alSeleccionar={() => undefined}
      />,
    );

    expect(
      screen.getByRole("button", { name: /^Semana en curso, del .*: Bueno 2, Regular 1, Malo 0$/ }),
    ).toBeOnTheScreen();
    expect(screen.getAllByText("en curso")).toHaveLength(1);
  });

  it("tocar una semana la selecciona y la semana elegida queda marcada", async () => {
    const alSeleccionar = jest.fn();
    await render(
      <GraficaDesempenoSemanal
        semanas={OCHO}
        seleccionada="2026-11-23"
        alSeleccionar={alSeleccionar}
      />,
    );

    expect(screen.getAllByRole("button", { selected: true })).toHaveLength(1);

    await userEvent.press(screen.getAllByRole("button")[1]);

    expect(alSeleccionar).toHaveBeenCalledWith("2026-11-02");
  });

  it("funciona con tres semanas y con una sola", async () => {
    const { rerender } = await render(
      <GraficaDesempenoSemanal
        semanas={OCHO.slice(0, 3)}
        seleccionada={null}
        alSeleccionar={() => undefined}
      />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(3);

    await rerender(
      <GraficaDesempenoSemanal
        semanas={OCHO.slice(0, 1)}
        seleccionada={null}
        alSeleccionar={() => undefined}
      />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("no se rompe sin ninguna semana ni con todas en cero", async () => {
    const { rerender } = await render(
      <GraficaDesempenoSemanal semanas={[]} seleccionada={null} alSeleccionar={() => undefined} />,
    );
    expect(screen.queryAllByRole("button")).toHaveLength(0);

    await rerender(
      <GraficaDesempenoSemanal
        semanas={[semana("2026-12-07"), semana("2026-12-14")]}
        seleccionada={null}
        alSeleccionar={() => undefined}
      />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("en inglés usa los nombres Good, Fair y Poor", async () => {
    await i18n.changeLanguage("en");
    await render(
      <GraficaDesempenoSemanal
        semanas={OCHO.slice(0, 2)}
        seleccionada={null}
        alSeleccionar={() => undefined}
      />,
    );

    expect(screen.getByRole("button", { name: /Good 1, Fair 0, Poor 0/ })).toBeOnTheScreen();
  });
});

describe("LeyendaNiveles", () => {
  it("nombra los tres niveles y se lee como un grupo", async () => {
    await render(<LeyendaNiveles />);

    expect(screen.getByLabelText("Niveles de desempeño")).toBeOnTheScreen();
    expect(screen.getByText("Bueno")).toBeOnTheScreen();
    expect(screen.getByText("Regular")).toBeOnTheScreen();
    expect(screen.getByText("Malo")).toBeOnTheScreen();
  });
});

describe("TablaDesempenoSemanal", () => {
  it("muestra una fila por semana con sus números y el total", async () => {
    await render(
      <TablaDesempenoSemanal
        semanas={OCHO.slice(0, 2)}
        seleccionada={null}
        alSeleccionar={() => undefined}
      />,
    );

    expect(screen.getByText("Total")).toBeOnTheScreen();
    expect(
      screen.getByRole("button", {
        name: /^Semana del .*: Bueno 2, Regular 1, Malo 0, Total 3$/,
      }),
    ).toBeOnTheScreen();
  });

  it("tocar el rótulo de una semana la selecciona", async () => {
    const alSeleccionar = jest.fn();
    await render(
      <TablaDesempenoSemanal
        semanas={OCHO.slice(0, 2)}
        seleccionada="2026-10-26"
        alSeleccionar={alSeleccionar}
      />,
    );

    expect(screen.getAllByRole("button", { selected: true })).toHaveLength(1);
    await userEvent.press(screen.getAllByRole("button")[1]);

    expect(alSeleccionar).toHaveBeenCalledWith("2026-11-02");
  });
});
