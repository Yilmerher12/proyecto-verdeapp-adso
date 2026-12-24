import "@testing-library/react-native/matchers";

import { render, screen, userEvent } from "@testing-library/react-native";

import { GraficaDesempenoSemanal } from "@/components/GraficaDesempenoSemanal";
import type { SemanaDesempeno } from "@/desempeno/calculos";
import i18n from "@/i18n";

// ¿Qué? Pruebas de la gráfica de barras apiladas y su franja de la semana elegida.
// ¿Para qué? Que cada semana sea un botón con su descripción hablada, que tocarlo la seleccione y que la franja diga
//           cuántas salieron de cada nivel.
// ¿Impacto? Las barras son un dibujo (react-native-svg) y se ocultan a los lectores de pantalla; lo que se prueba es lo que
//           una persona usa: los rótulos y la franja.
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

  it("la última semana se anuncia como en curso", async () => {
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

  it("la franja dice cuántas salieron de cada nivel en la semana elegida", async () => {
    const { rerender } = await render(
      <GraficaDesempenoSemanal
        semanas={OCHO}
        seleccionada="2026-11-16"
        alSeleccionar={() => undefined}
      />,
    );
    expect(screen.getByLabelText(/^Del .*: Bueno 0, Regular 2, Malo 1$/)).toBeOnTheScreen();

    await rerender(
      <GraficaDesempenoSemanal
        semanas={OCHO}
        seleccionada="2026-11-23"
        alSeleccionar={() => undefined}
      />,
    );
    expect(screen.getByLabelText(/^Del .*: Bueno 3, Regular 0, Malo 0$/)).toBeOnTheScreen();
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
