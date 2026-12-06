/**
 * Archivo: __tests__/components/SelectorConjunto.test.tsx
 * Descripción: Selector de conjunto compartido — pestañas con 4 conjuntos o menos, lista con buscador con 5 o más,
 *              nada con uno solo (issue #775).
 * ¿Para qué? Es la regla decidida para toda la web: si alguien cambia el corte o rompe el filtro sin tildes, fallan.
 * ¿Impacto? Las pantallas que lo usan (panel del Administrador de Conjunto, Agenda, Desempeño y Reciclador) confían en esto.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { MAX_PESTANAS_CONJUNTO, SelectorConjunto } from "@/components/ui/SelectorConjunto";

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

describe("SelectorConjunto", () => {
  it("el corte entre pestañas y lista es de 4 conjuntos", () => {
    expect(MAX_PESTANAS_CONJUNTO).toBe(4);
  });

  it("con un solo conjunto no dibuja nada", () => {
    const { container } = render(
      <SelectorConjunto
        conjuntos={conjuntos(1)}
        activo="c0"
        onCambiar={() => {}}
        ariaLabel="Conjunto"
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("con 4 conjuntos dibuja pestañas y marca la activa", () => {
    render(
      <SelectorConjunto
        conjuntos={conjuntos(4)}
        activo="c1"
        onCambiar={() => {}}
        ariaLabel="Conjunto"
      />,
    );

    expect(screen.getByRole("tablist", { name: "Conjunto" })).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(4);
    expect(screen.getByRole("tab", { name: "Villa del Prado" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("al tocar una pestaña avisa el id del conjunto", async () => {
    const user = userEvent.setup();
    const onCambiar = vi.fn();
    render(
      <SelectorConjunto
        conjuntos={conjuntos(3)}
        activo="c0"
        onCambiar={onCambiar}
        ariaLabel="Conjunto"
      />,
    );

    await user.click(screen.getByRole("tab", { name: "Parques de Bogotá" }));

    expect(onCambiar).toHaveBeenCalledWith("c2");
  });

  it("muestra la marca junto al nombre de la pestaña", () => {
    const lista = conjuntos(2).map((c, i) => ({ ...c, marca: i === 1 ? <b>5</b> : undefined }));
    render(
      <SelectorConjunto conjuntos={lista} activo="c0" onCambiar={() => {}} ariaLabel="Conjunto" />,
    );

    expect(screen.getByRole("tab", { name: "Villa del Prado 5" })).toBeInTheDocument();
  });

  it("con 5 conjuntos o más dibuja el campo con buscador, con el nombre actual y la cantidad", () => {
    render(
      <SelectorConjunto
        conjuntos={conjuntos(8)}
        activo="c3"
        onCambiar={() => {}}
        ariaLabel="Conjunto"
      />,
    );

    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Conjunto" })).toHaveValue("Mirador del Norte");
    expect(screen.getByText("8 conjuntos")).toBeInTheDocument();
  });

  it("al abrir muestra todos los conjuntos y al elegir uno avisa su id", async () => {
    const user = userEvent.setup();
    const onCambiar = vi.fn();
    render(
      <SelectorConjunto
        conjuntos={conjuntos(8)}
        activo="c0"
        onCambiar={onCambiar}
        ariaLabel="Conjunto"
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "Conjunto" }));
    expect(screen.getAllByRole("option")).toHaveLength(8);

    await user.click(screen.getByRole("option", { name: "Portal de Engativá" }));
    expect(onCambiar).toHaveBeenCalledWith("c6");
  });

  it("el buscador ignora mayúsculas y tildes", async () => {
    const user = userEvent.setup();
    render(
      <SelectorConjunto
        conjuntos={conjuntos(8)}
        activo="c0"
        onCambiar={() => {}}
        ariaLabel="Conjunto"
      />,
    );

    const campo = screen.getByRole("combobox", { name: "Conjunto" });
    await user.click(campo);
    await user.clear(campo);
    await user.type(campo, "USAQUEN");

    const opciones = screen.getAllByRole("option");
    expect(opciones).toHaveLength(1);
    expect(opciones[0]).toHaveTextContent("Altos de Usaquén");
  });

  it("sin coincidencias muestra «Sin resultados» y ninguna opción", async () => {
    const user = userEvent.setup();
    render(
      <SelectorConjunto
        conjuntos={conjuntos(8)}
        activo="c0"
        onCambiar={() => {}}
        ariaLabel="Conjunto"
      />,
    );

    const campo = screen.getByRole("combobox", { name: "Conjunto" });
    await user.click(campo);
    await user.clear(campo);
    await user.type(campo, "zzz");

    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("Ningún conjunto coincide con tu búsqueda.")).toBeInTheDocument();
  });

  it("se maneja con teclado: flecha abajo y Enter eligen, Escape cierra", async () => {
    const user = userEvent.setup();
    const onCambiar = vi.fn();
    render(
      <SelectorConjunto
        conjuntos={conjuntos(8)}
        activo="c0"
        onCambiar={onCambiar}
        ariaLabel="Conjunto"
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "Conjunto" }));
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onCambiar).toHaveBeenCalledTimes(1);

    // ¿Qué? El campo sigue enfocado tras elegir, así que la lista se vuelve a abrir con la flecha, no con otro clic.
    await user.keyboard("{ArrowDown}");
    expect(screen.getAllByRole("option").length).toBeGreaterThan(0);
    await user.keyboard("{Escape}");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("muestra la marca dentro de cada opción de la lista", async () => {
    const user = userEvent.setup();
    const lista = conjuntos(5).map((c) => ({ ...c, marca: <i data-testid="marca">!</i> }));
    render(
      <SelectorConjunto conjuntos={lista} activo="c0" onCambiar={() => {}} ariaLabel="Conjunto" />,
    );

    await user.click(screen.getByRole("combobox", { name: "Conjunto" }));

    expect(screen.getAllByTestId("marca")).toHaveLength(5);
  });
});
