/**
 * Archivo: __tests__/components/SelectorConjunto.test.tsx
 * Descripción: Selector de conjunto compartido — pestañas si caben en el ancho disponible, botón con buscador si no caben,
 *              nada con un solo conjunto (issue #775).
 * ¿Para qué? Es la regla decidida para toda la web (la misma de Material y Adobe Spectrum: las pestañas deben caber, si no
 *           caben pasan a un selector). Si alguien rompe la medición o el filtro sin tildes, estas pruebas fallan.
 * ¿Impacto? Las pantallas que lo usan (panel del Administrador de Conjunto, Agenda, Desempeño y Reciclador) confían en esto.
 */
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { SelectorConjunto } from "@/components/ui/SelectorConjunto";
import { simularAnchoSelectorConjunto } from "../helpers";

const NOMBRES = [
  "Torres de Suba",
  "Villa del Prado",
  "Parques de Bogotá",
  "Mirador del Norte",
  "Altos de Usaquén",
  "Reserva de Fontibón",
  "Portal de Engativá",
  "Bosques de Techo",
];

const conjuntos = (cuantos: number) =>
  NOMBRES.slice(0, cuantos).map((nombre, i) => ({ id: `c${i}`, nombre }));

const pintar = (lista = conjuntos(8), activo = "c0", onCambiar = vi.fn()) =>
  render(
    <SelectorConjunto
      conjuntos={lista}
      activo={activo}
      onCambiar={onCambiar}
      ariaLabel="Conjunto"
    />,
  );

afterEach(() => vi.restoreAllMocks());

describe("SelectorConjunto", () => {
  it("con un solo conjunto no dibuja nada", () => {
    const { container } = pintar(conjuntos(1));
    expect(container).toBeEmptyDOMElement();
  });

  describe("cuando las pestañas caben", () => {
    beforeEach(() => simularAnchoSelectorConjunto(true));

    it("dibuja una pestaña por conjunto y marca la activa", () => {
      pintar(conjuntos(8), "c1");

      expect(screen.getByRole("tablist", { name: "Conjunto" })).toBeInTheDocument();
      expect(screen.getAllByRole("tab")).toHaveLength(8);
      expect(screen.getByRole("tab", { name: "Villa del Prado" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      expect(screen.queryByRole("button", { name: /^Conjunto:/ })).not.toBeInTheDocument();
    });

    it("al tocar una pestaña avisa el id del conjunto", async () => {
      const user = userEvent.setup();
      const onCambiar = vi.fn();
      pintar(conjuntos(3), "c0", onCambiar);

      await user.click(screen.getByRole("tab", { name: "Parques de Bogotá" }));

      expect(onCambiar).toHaveBeenCalledWith("c2");
    });

    it("muestra la marca junto al nombre de la pestaña", () => {
      const lista = conjuntos(2).map((c, i) => ({ ...c, marca: i === 1 ? <b>5</b> : undefined }));
      pintar(lista);

      expect(screen.getByRole("tab", { name: "Villa del Prado 5" })).toBeInTheDocument();
    });

    it("la fila invisible que mide no repite los nombres en la página", () => {
      pintar(conjuntos(3));

      // ¿Qué? Cada nombre sale una sola vez (en su pestaña): la medida lo lleva en un atributo, no como texto.
      expect(screen.getAllByText("Torres de Suba")).toHaveLength(1);
    });
  });

  describe("cuando las pestañas no caben", () => {
    beforeEach(() => simularAnchoSelectorConjunto(false));

    it("dibuja un botón con el conjunto actual y la cantidad, sin pestañas", () => {
      pintar(conjuntos(8), "c3");

      expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Conjunto: Mirador del Norte" }),
      ).toBeInTheDocument();
      expect(screen.getByText("8 conjuntos")).toBeInTheDocument();
    });

    it("el botón no es un campo de texto: no se escribe sobre el nombre actual", () => {
      pintar();

      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });

    it("también pasa a selector con solo 2 conjuntos si el espacio no alcanza", () => {
      pintar(conjuntos(2));

      expect(screen.getByRole("button", { name: "Conjunto: Torres de Suba" })).toBeInTheDocument();
      expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    });

    it("al abrir muestra el buscador vacío y todos los conjuntos, con el actual marcado", async () => {
      const user = userEvent.setup();
      pintar(conjuntos(8), "c2");

      await user.click(screen.getByRole("button", { name: /^Conjunto:/ }));

      expect(screen.getByRole("combobox", { name: "Buscar conjunto" })).toHaveValue("");
      expect(screen.getAllByRole("option")).toHaveLength(8);
      expect(screen.getByRole("option", { name: /Parques de Bogotá/ })).toHaveAttribute(
        "aria-selected",
        "true",
      );
    });

    it("con menos de 6 conjuntos el panel es solo la lista, sin buscador visible", async () => {
      const user = userEvent.setup();
      pintar(conjuntos(5));

      await user.click(screen.getByRole("button", { name: /^Conjunto:/ }));

      expect(screen.queryByPlaceholderText("Buscar conjunto")).not.toBeInTheDocument();
      expect(screen.getAllByRole("option")).toHaveLength(5);
    });

    it("desde 6 conjuntos el panel trae el buscador", async () => {
      const user = userEvent.setup();
      pintar(conjuntos(6));

      await user.click(screen.getByRole("button", { name: /^Conjunto:/ }));

      expect(screen.getByPlaceholderText("Buscar conjunto")).toBeInTheDocument();
    });

    it("el botón ocupa todo el ancho solo en pantallas angostas", () => {
      pintar();

      const envoltorio = screen.getByRole("button", { name: /^Conjunto:/ }).parentElement;
      expect(envoltorio).toHaveClass("w-full", "sm:w-fit", "sm:max-w-[min(100%,28rem)]");
    });

    it("al elegir un conjunto avisa su id y cierra el panel", async () => {
      const user = userEvent.setup();
      const onCambiar = vi.fn();
      pintar(conjuntos(8), "c0", onCambiar);

      await user.click(screen.getByRole("button", { name: /^Conjunto:/ }));
      await user.click(screen.getByRole("option", { name: "Portal de Engativá" }));

      expect(onCambiar).toHaveBeenCalledWith("c6");
      expect(screen.queryAllByRole("option")).toHaveLength(0);
    });

    it("el buscador ignora mayúsculas y tildes", async () => {
      const user = userEvent.setup();
      pintar();

      await user.click(screen.getByRole("button", { name: /^Conjunto:/ }));
      await user.type(screen.getByRole("combobox", { name: "Buscar conjunto" }), "USAQUEN");

      const opciones = screen.getAllByRole("option");
      expect(opciones).toHaveLength(1);
      expect(opciones[0]).toHaveTextContent("Altos de Usaquén");
    });

    it("sin coincidencias muestra «Sin resultados» y ninguna opción", async () => {
      const user = userEvent.setup();
      pintar();

      await user.click(screen.getByRole("button", { name: /^Conjunto:/ }));
      await user.type(screen.getByRole("combobox", { name: "Buscar conjunto" }), "zzz");

      expect(screen.queryAllByRole("option")).toHaveLength(0);
      expect(screen.getByText("Ningún conjunto coincide con tu búsqueda.")).toBeInTheDocument();
    });

    it("al cerrar y volver a abrir, la búsqueda anterior se borró", async () => {
      const user = userEvent.setup();
      pintar();

      await user.click(screen.getByRole("button", { name: /^Conjunto:/ }));
      await user.type(screen.getByRole("combobox", { name: "Buscar conjunto" }), "usaquen");
      await user.keyboard("{Escape}");
      expect(screen.queryAllByRole("option")).toHaveLength(0);
      screen.getByRole("button", { name: /^Conjunto:/ }).focus();
      await user.keyboard("{Enter}");

      expect(screen.getByRole("combobox", { name: "Buscar conjunto" })).toHaveValue("");
      expect(screen.getAllByRole("option")).toHaveLength(8);
    });

    it("se maneja con teclado: Enter abre, flechas y Enter eligen, Escape cierra", async () => {
      const user = userEvent.setup();
      const onCambiar = vi.fn();
      pintar(conjuntos(8), "c0", onCambiar);

      screen.getByRole("button", { name: /^Conjunto:/ }).focus();
      await user.keyboard("{Enter}");
      expect(screen.getAllByRole("option")).toHaveLength(8);

      await user.keyboard("{ArrowDown}{Enter}");
      expect(onCambiar).toHaveBeenCalledTimes(1);

      await user.keyboard("{Enter}");
      expect(screen.getAllByRole("option").length).toBeGreaterThan(0);
      await user.keyboard("{Escape}");
      expect(screen.queryAllByRole("option")).toHaveLength(0);
    });

    it("muestra la marca dentro de cada opción de la lista", async () => {
      const user = userEvent.setup();
      const lista = conjuntos(5).map((c) => ({ ...c, marca: <i data-testid="marca">!</i> }));
      pintar(lista);

      await user.click(screen.getByRole("button", { name: /^Conjunto:/ }));

      expect(screen.getAllByTestId("marca")).toHaveLength(5);
    });
  });

  it("cambia entre pestañas y selector cuando el ancho cambia, sin recargar", () => {
    const avisar: Array<() => void> = [];
    // ¿Qué? El setup global define un ResizeObserver que no hace nada; aquí uno que guarda su función para llamarla a mano.
    const original = window.ResizeObserver;
    window.ResizeObserver = class {
      constructor(cb: () => void) {
        avisar.push(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    simularAnchoSelectorConjunto(true);
    pintar(conjuntos(3));
    expect(screen.getByRole("tablist")).toBeInTheDocument();

    // ¿Qué? La ventana se achica: ahora las pestañas ocupan más de lo que hay.
    vi.restoreAllMocks();
    simularAnchoSelectorConjunto(false);
    act(() => avisar.forEach((cb) => cb()));

    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Conjunto:/ })).toBeInTheDocument();
    window.ResizeObserver = original;
  });
});
