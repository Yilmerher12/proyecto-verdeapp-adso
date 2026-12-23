import "@testing-library/react-native/matchers";

import { act, fireEvent, render, screen, userEvent, waitFor } from "@testing-library/react-native";
import { FlatList } from "react-native";

import type { AuditoriaConjunto } from "@/hooks/use-auditorias-semana";
import { PanelDesempeno } from "@/components/PanelDesempeno";
import type { DesempenoConjunto } from "@/desempeno/calculos";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import type { Bloque } from "@/hooks/use-paginado";

// ¿Qué? Cuenta cuántas veces se arma la gráfica (se monta, no se redibuja). ¿Para qué? Cambiar de pestaña no debe volver a armarla:
//       si se arma otra vez, la pantalla da un salto (issue #843).
const mockMontajes = jest.fn();
jest.mock("@/components/GraficaDesempenoSemanal", () => {
  const real = jest.requireActual("@/components/GraficaDesempenoSemanal");
  const { useEffect, createElement } = jest.requireActual("react");
  return {
    ...real,
    GraficaDesempenoSemanal: (props: object) => {
      useEffect(() => {
        mockMontajes();
      }, []);
      return createElement(real.GraficaDesempenoSemanal, props);
    },
  };
});

// ¿Qué? Pruebas del panel de Desempeño: los cuatro números, la gráfica, la semana elegida, «Por tema», la tabla alterna,
//       el caso de pocas auditorías y los errores.
// ¿Para qué? Es la pantalla que más datos junta; si se rompe, el Residente ve números que no cuadran o ninguna gráfica.
// ¿Impacto? Se usa el adaptador falso de axios: nada sale a la red. El idioma se fija en español.
const SEMANAS = [
  { lunes: "2026-11-23", bueno: 2, regular: 0, malo: 0 },
  { lunes: "2026-11-30", bueno: 1, regular: 1, malo: 0 },
  { lunes: "2026-12-07", bueno: 0, regular: 0, malo: 0 },
];

const DESEMPENO: DesempenoConjunto = {
  id_conjunto_residencial: "c-1",
  total: 5,
  semanas: SEMANAS,
  temas: [
    { tema: "Vidrio", bueno: 3, regular: 0, malo: 0 },
    { tema: "Plástico", bueno: 0, regular: 1, malo: 1 },
  ],
};

const auditoria = (id: string, tema: string, nivel: AuditoriaConjunto["nivel_desempeno"]) =>
  ({
    id_auditoria: id,
    id_conjunto_residencial: "c-1",
    nombre_conjunto: "Conjunto Uno",
    nivel_desempeno: nivel,
    tema_educativo: tema,
    created_at: "2026-11-30T15:00:00Z",
    nombre_reciclador: "Luis",
  }) satisfies AuditoriaConjunto;

function simularPanel(desempeno: DesempenoConjunto = DESEMPENO) {
  simular((config) => {
    if (esRuta(config, "desempeno/semana")) {
      return config.params.lunes === "2026-11-30"
        ? {
            status: 200,
            data: [auditoria("a-1", "Plástico", "REGULAR"), auditoria("a-2", "Papel", "BUENA")],
          }
        : { status: 200, data: [auditoria("a-3", "Vidrio", "BUENA")] };
    }
    if (esRuta(config, "auditorias-conjunto/desempeno")) return { status: 200, data: desempeno };
    return { status: 404 };
  });
}

beforeEach(async () => {
  reiniciarLlamadas();
  await i18n.changeLanguage("es");
});

describe("PanelDesempeno", () => {
  it("muestra los cuatro números y la gráfica con una semana por botón", async () => {
    simularPanel();
    await render(<PanelDesempeno semanas={8} />);

    expect(await screen.findByText("Auditorías del período")).toBeOnTheScreen();
    expect(screen.getByLabelText("Auditorías del período, 5")).toBeOnTheScreen();
    expect(screen.getByLabelText("Calificadas Bueno, 60%, 3 de 5")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Tema a reforzar, Plástico, Regular o Malo: 2 de 2"),
    ).toBeOnTheScreen();
    expect(screen.getAllByRole("button", { name: /^Semana/ })).toHaveLength(3);
  });

  it("abre sola la semana más reciente con auditorías y la marca como elegida", async () => {
    simularPanel();
    await render(<PanelDesempeno semanas={8} />);

    expect(await screen.findByText("Papel")).toBeOnTheScreen();
    expect(screen.getAllByRole("button", { selected: true })).toHaveLength(1);
    expect(screen.getByLabelText(/^Última auditoría/)).toBeOnTheScreen();
    await waitFor(() => {
      const pedidas = llamadas
        .filter((c) => esRuta(c, "desempeno/semana"))
        .map((c) => c.params.lunes);
      expect(pedidas).toContain("2026-11-30");
    });
  });

  it("tocar otra semana pide sus auditorías y las muestra", async () => {
    simularPanel();
    await render(<PanelDesempeno semanas={8} />);
    await screen.findByText("Papel");

    await userEvent.press(screen.getAllByRole("button", { name: /^Semana/ })[0]);

    expect(await screen.findByText("Vidrio")).toBeOnTheScreen();
  });

  it("la pestaña «Por tema» muestra el ranking y puede verse como tabla", async () => {
    simularPanel();
    await render(<PanelDesempeno semanas={8} />);
    await screen.findByText("Papel");

    await userEvent.press(screen.getByRole("tab", { name: "Por tema" }));

    expect(await screen.findByText("Temas del período")).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Plástico: Regular o Malo 2 de 2/)).toBeOnTheScreen();
    // ¿Qué? Los números «1 · 2 · 1» de cada tema se explican con el orden Bueno · Regular · Malo.
    expect(
      screen.getByText(
        "Los tres números de cada tema son cuántas auditorías salieron, en este orden:",
      ),
    ).toBeOnTheScreen();

    // ¿Qué? Hay dos botones «Ver como tabla»: el de la gráfica (arriba) y el del ranking (abajo).
    await userEvent.press(screen.getAllByRole("button", { name: "Ver como tabla" })[1]);
    expect(screen.getByRole("button", { name: "Ver como lista" })).toBeOnTheScreen();
    // ¿Qué? En la tabla las columnas ya llevan el nombre del nivel, así que la explicación sobra.
    expect(screen.queryByText(/Los tres números de cada tema/)).toBeNull();
  });

  it("«Ver como tabla» cambia la gráfica por la tabla de semanas", async () => {
    simularPanel();
    await render(<PanelDesempeno semanas={8} />);
    await screen.findByText("Papel");

    await userEvent.press(screen.getByRole("button", { name: "Ver como tabla" }));

    expect(screen.getByRole("button", { name: "Ver como gráfica" })).toBeOnTheScreen();
    expect(screen.getByText("Total")).toBeOnTheScreen();
  });

  it("con menos de 4 auditorías no dibuja la gráfica: avisa y lista las del período", async () => {
    simularPanel({ ...DESEMPENO, total: 3, semanas: [SEMANAS[0], SEMANAS[1]] });
    await render(<PanelDesempeno semanas={8} />);

    expect(await screen.findByText(/Todavía no hay suficientes auditorías/)).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Semana/ })).toBeNull();
    expect(await screen.findByText("Papel")).toBeOnTheScreen();
  });

  it("sin auditorías muestra el aviso y guiones en los números", async () => {
    simularPanel({ ...DESEMPENO, total: 0, semanas: [SEMANAS[2]], temas: [] });
    await render(<PanelDesempeno semanas={8} />);

    expect(await screen.findByText(/Todavía no hay suficientes auditorías/)).toBeOnTheScreen();
    expect(screen.getByLabelText("Calificadas Bueno, —")).toBeOnTheScreen();
    expect(await screen.findByText("Todavía no hay auditorías en este período.")).toBeOnTheScreen();
  });

  it("si falla el servidor ofrece «Reintentar» y vuelve a pedir", async () => {
    simular(() => ({ status: 500 }));
    await render(<PanelDesempeno semanas={8} />);

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
    simularPanel();
    await userEvent.press(screen.getByText("Reintentar"));

    expect(await screen.findByText("Auditorías del período")).toBeOnTheScreen();
  });

  it("sin permiso muestra el estado de acceso denegado", async () => {
    simular(() => ({ status: 403 }));
    await render(<PanelDesempeno semanas={8} />);

    expect(await screen.findByText("No tienes acceso a esta pantalla")).toBeOnTheScreen();
  });

  it("manda el conjunto y el período cuando se los pasan", async () => {
    simularPanel();
    await render(<PanelDesempeno idConjunto="c-9" semanas={12} />);
    await screen.findByText("Auditorías del período");

    const primera = llamadas.find((c) => esRuta(c, "auditorias-conjunto/desempeno"));
    expect(primera?.params).toEqual({ semanas: 12, id_conjunto: "c-9" });
  });

  it("si falla al deslizar en «Todas las auditorías», conserva la lista y avisa que no se actualizó (issue #873)", async () => {
    simularPanel();
    const cargar = jest
      .fn<Promise<Bloque<AuditoriaConjunto>>, [number, number]>()
      .mockResolvedValueOnce({ items: [auditoria("h-0", "Tema 0", "BUENA")], total: 1 })
      .mockRejectedValueOnce(new Error("sin red"));
    await render(<PanelDesempeno semanas={8} cargarHistorial={cargar} />);
    await userEvent.press(await screen.findByRole("tab", { name: "Todas las auditorías" }));
    await screen.findByText("Tema 0");
    expect(screen.queryByText(/No se pudo actualizar/)).toBeNull();

    await act(async () => {
      screen.getByTestId("panel-desempeno").props.refreshControl.props.onRefresh();
    });

    expect(await screen.findByText(/No se pudo actualizar/)).toBeOnTheScreen();
    expect(screen.getByText("Tema 0")).toBeOnTheScreen();
  });

  it("el control de «deslizar para recargar» está siempre, aunque la pestaña no recargue (issue #843)", async () => {
    // ¿Qué? En Android, si ese control aparece y desaparece al cambiar de pestaña, toda la lista se arma otra vez y la pantalla salta.
    simularPanel();
    await render(
      <PanelDesempeno
        semanas={8}
        cargarHistorial={async () => ({ items: [auditoria("h-0", "Tema 0", "BUENA")], total: 1 })}
      />,
    );
    await screen.findByText("Papel");
    const control = () => screen.getByTestId("panel-desempeno").props.refreshControl;

    expect(control()).toBeTruthy();
    expect(control().props.enabled).toBe(false);

    await userEvent.press(screen.getByRole("tab", { name: "Todas las auditorías" }));
    await screen.findByText("Tema 0");
    expect(control()).toBeTruthy();
    expect(control().props.enabled).toBe(true);

    await userEvent.press(screen.getByRole("tab", { name: "Por tema" }));
    await screen.findByText("Temas del período");
    expect(control()).toBeTruthy();
    expect(control().props.enabled).toBe(false);
  });

  describe("flecha «Volver arriba» (issue #843)", () => {
    const desplazar = (y: number) =>
      fireEvent.scroll(screen.getByTestId("panel-desempeno"), {
        nativeEvent: { contentOffset: { y } },
      });

    it.each(["Semana elegida", "Por tema"])(
      "aparece al bajar más de 600 px en «%s», se esconde arriba y sube al tocarla",
      async (pestana) => {
        simularPanel();
        const alSubir = jest.spyOn(FlatList.prototype, "scrollToOffset");
        await render(<PanelDesempeno semanas={8} />);
        await screen.findByText("Papel");
        await userEvent.press(screen.getByRole("tab", { name: pestana }));
        expect(screen.queryByRole("button", { name: "Volver arriba" })).toBeNull();

        desplazar(601);
        await userEvent.press(await screen.findByRole("button", { name: "Volver arriba" }));
        expect(alSubir).toHaveBeenCalledWith({ offset: 0, animated: true });

        desplazar(100);
        await waitFor(() =>
          expect(screen.queryByRole("button", { name: "Volver arriba" })).toBeNull(),
        );
        alSubir.mockRestore();
      },
    );

    it.each(["momentumScrollEnd", "scrollEndDrag"])(
      "aparece si la última posición llega solo con %s (Android puede no avisarla con onScroll)",
      async (evento) => {
        simularPanel();
        await render(<PanelDesempeno semanas={8} />);
        await screen.findByText("Papel");

        fireEvent(screen.getByTestId("panel-desempeno"), evento, {
          nativeEvent: { contentOffset: { y: 900 } },
        });

        expect(await screen.findByRole("button", { name: "Volver arriba" })).toBeOnTheScreen();
      },
    );

    it("también aparece en «Todas las auditorías» y sigue al cambiar de pestaña sin volver a armarse", async () => {
      simularPanel();
      await render(
        <PanelDesempeno
          semanas={8}
          cargarHistorial={async () => ({ items: [auditoria("h-0", "Tema 0", "BUENA")], total: 1 })}
        />,
      );
      await screen.findByText("Papel");
      await userEvent.press(screen.getByRole("tab", { name: "Todas las auditorías" }));
      await screen.findByText("Tema 0");

      desplazar(900);

      expect(await screen.findByRole("button", { name: "Volver arriba" })).toBeOnTheScreen();
    });
  });

  describe("con historial completo (el Residente)", () => {
    const historial = (total: number) =>
      jest.fn(async (limit: number, offset: number): Promise<Bloque<AuditoriaConjunto>> => ({
        items: Array.from({ length: Math.max(0, Math.min(limit, total - offset)) }, (_, i) =>
          auditoria(`h-${offset + i}`, `Tema ${offset + i}`, "BUENA"),
        ),
        total,
      }));

    it("agrega la pestaña «Todas las auditorías» y la lista pide el primer bloque al abrirla", async () => {
      simularPanel();
      const cargar = historial(3);
      await render(<PanelDesempeno semanas={8} cargarHistorial={cargar} />);
      await screen.findByText("Papel");
      expect(cargar).not.toHaveBeenCalled();

      await userEvent.press(screen.getByRole("tab", { name: "Todas las auditorías" }));

      expect(await screen.findByText("Tema 0")).toBeOnTheScreen();
      expect(cargar).toHaveBeenCalledWith(20, 0);
      // ¿Qué? Con la pestaña «Todas» abierta, los números y la gráfica siguen arriba como cabecera de la lista.
      expect(screen.getByText("Auditorías del período")).toBeOnTheScreen();
      expect(screen.getAllByRole("button", { name: /^Semana/ })).toHaveLength(3);
    });

    it("al cambiar de pestaña la lista es la misma, así que se queda donde estaba (issue #843)", async () => {
      // ¿Qué? Antes cada pestaña tenía su propio contenedor y había que devolver a la persona a donde estaba. Ahora el contenedor
      //       no se reemplaza: si sigue siendo el mismo elemento, la posición se conserva sola.
      simularPanel();
      await render(<PanelDesempeno semanas={8} cargarHistorial={historial(3)} />);
      await screen.findByText("Papel");
      const lista = screen.getByTestId("panel-desempeno");
      fireEvent.scroll(lista, { nativeEvent: { contentOffset: { y: 320 } } });

      await userEvent.press(screen.getByRole("tab", { name: "Todas las auditorías" }));
      await screen.findByText("Tema 0");
      expect(screen.getByTestId("panel-desempeno")).toBe(lista);

      await userEvent.press(screen.getByRole("tab", { name: "Por tema" }));
      await screen.findByText("Temas del período");
      expect(screen.getByTestId("panel-desempeno")).toBe(lista);
    });

    it("al cambiar de pestaña la gráfica no se vuelve a armar (issue #843)", async () => {
      simularPanel();
      mockMontajes.mockClear();
      await render(<PanelDesempeno semanas={8} cargarHistorial={historial(3)} />);
      await screen.findByText("Papel");
      expect(mockMontajes).toHaveBeenCalledTimes(1);

      for (const nombre of [
        "Todas las auditorías",
        "Por tema",
        "Semana elegida",
        "Todas las auditorías",
      ]) {
        await userEvent.press(screen.getByRole("tab", { name: nombre }));
      }
      await screen.findByText("Tema 0");

      expect(mockMontajes).toHaveBeenCalledTimes(1);
    });

    it("volver a «Todas» no vuelve a pedir el historial: se queda lo ya cargado (issue #843)", async () => {
      simularPanel();
      const cargar = historial(3);
      await render(<PanelDesempeno semanas={8} cargarHistorial={cargar} />);
      await screen.findByText("Papel");

      await userEvent.press(screen.getByRole("tab", { name: "Todas las auditorías" }));
      await screen.findByText("Tema 0");
      await userEvent.press(screen.getByRole("tab", { name: "Semana elegida" }));
      await userEvent.press(screen.getByRole("tab", { name: "Todas las auditorías" }));

      expect(screen.getByText("Tema 0")).toBeOnTheScreen();
      expect(cargar).toHaveBeenCalledTimes(1);
    });

    it("«Todas» sin auditorías muestra el aviso de vacío, con la cabecera arriba", async () => {
      simularPanel();
      await render(<PanelDesempeno semanas={8} cargarHistorial={historial(0)} />);
      await screen.findByText("Papel");

      await userEvent.press(screen.getByRole("tab", { name: "Todas las auditorías" }));

      expect(
        await screen.findByText("Todavía no hay auditorías en tu conjunto."),
      ).toBeOnTheScreen();
      expect(screen.getAllByRole("button", { name: /^Semana/ })).toHaveLength(3);
    });

    it("si falla el historial ofrece «Reintentar» sin perder la cabecera y vuelve a pedirlo", async () => {
      simularPanel();
      const cargar = jest
        .fn<Promise<Bloque<AuditoriaConjunto>>, [number, number]>()
        .mockRejectedValueOnce(new Error("sin red"))
        .mockResolvedValue({ items: [auditoria("h-0", "Tema 0", "BUENA")], total: 1 });
      await render(<PanelDesempeno semanas={8} cargarHistorial={cargar} />);
      await screen.findByText("Papel");

      await userEvent.press(screen.getByRole("tab", { name: "Todas las auditorías" }));
      await userEvent.press(await screen.findByText("Reintentar"));

      expect(await screen.findByText("Tema 0")).toBeOnTheScreen();
      expect(cargar).toHaveBeenCalledTimes(2);
    });

    it("se puede volver a «Semana elegida» desde «Todas»", async () => {
      simularPanel();
      await render(<PanelDesempeno semanas={8} cargarHistorial={historial(2)} />);
      await screen.findByText("Papel");
      await userEvent.press(screen.getByRole("tab", { name: "Todas las auditorías" }));
      await screen.findByText("Tema 0");

      await userEvent.press(screen.getByRole("tab", { name: "Semana elegida" }));

      expect(await screen.findByText("Papel")).toBeOnTheScreen();
    });

    it("con pocas auditorías muestra el aviso y debajo el historial completo", async () => {
      simularPanel({ ...DESEMPENO, total: 2, semanas: [SEMANAS[1]] });
      await render(<PanelDesempeno semanas={8} cargarHistorial={historial(2)} />);

      expect(await screen.findByText(/Todavía no hay suficientes auditorías/)).toBeOnTheScreen();
      expect(await screen.findByText("Tema 1")).toBeOnTheScreen();
      expect(screen.queryByRole("tab")).toBeNull();
    });

    it("sin historial no hay pestaña «Todas las auditorías»", async () => {
      simularPanel();
      await render(<PanelDesempeno semanas={8} />);
      await screen.findByText("Papel");

      expect(screen.queryByRole("tab", { name: "Todas las auditorías" })).toBeNull();
    });
  });
});
