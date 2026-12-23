import "@testing-library/react-native/matchers";

import { render, screen, userEvent } from "@testing-library/react-native";
import { Text } from "react-native";

import { SelectorConjunto } from "@/components/SelectorConjunto";
import i18n from "@/i18n";

// ¿Qué? Pruebas del selector de conjunto de la app: lo que se ve y se toca para elegir uno.
// ¿Para qué? Es la misma regla de la web (issue #775): nada con un solo conjunto, hoja desde abajo al tocar la fila,
//           buscador solo desde 6 conjuntos que ignora mayúsculas y tildes.
// ¿Impacto? Las pantallas futuras (Residente, Reciclador, Admin de Conjunto) confían en esto. El idioma se fija en español.
const NOMBRES = [
  "Torres de Suba",
  "Villa del Prado",
  "Parques de Bogotá",
  "Mirador del Norte",
  "Altos de Usaquén",
  "Reserva de Fontibón",
  "Portal de Engativá",
];

const conjuntos = (cuantos: number) =>
  NOMBRES.slice(0, cuantos).map((nombre, i) => ({ id: `c${i}`, nombre }));

async function pintar(lista = conjuntos(7), activo = "c0", onCambiar = jest.fn()) {
  await render(
    <SelectorConjunto
      conjuntos={lista}
      activo={activo}
      onCambiar={onCambiar}
      etiqueta="Conjunto"
    />,
  );
  return { usuario: userEvent.setup(), onCambiar };
}

const abrir = (usuario: ReturnType<typeof userEvent.setup>, nombreActual = "Torres de Suba") =>
  usuario.press(screen.getByRole("button", { name: `Conjunto: ${nombreActual}` }));

describe("SelectorConjunto (app)", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  it("con un solo conjunto no dibuja nada", async () => {
    await pintar(conjuntos(1));

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("muestra la fila con el conjunto actual y la hoja cerrada", async () => {
    await pintar(conjuntos(3), "c1");

    expect(screen.getByRole("button", { name: "Conjunto: Villa del Prado" })).toBeOnTheScreen();
    expect(screen.queryByText("Elige un conjunto")).toBeNull();
  });

  it("al tocar la fila abre la hoja con todos los conjuntos y el actual marcado", async () => {
    const { usuario } = await pintar(conjuntos(3), "c2");

    await abrir(usuario, "Parques de Bogotá");

    expect(screen.getByText("Elige un conjunto")).toBeOnTheScreen();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "Parques de Bogotá" })).toBeSelected();
    expect(screen.getByRole("radio", { name: "Torres de Suba" })).not.toBeSelected();
  });

  it("al elegir uno avisa su id y cierra la hoja", async () => {
    const { usuario, onCambiar } = await pintar(conjuntos(3));

    await abrir(usuario);
    await usuario.press(screen.getByRole("radio", { name: "Parques de Bogotá" }));

    expect(onCambiar).toHaveBeenCalledWith("c2");
    expect(screen.queryByText("Elige un conjunto")).toBeNull();
  });

  it("con menos de 6 conjuntos la hoja no trae buscador", async () => {
    const { usuario } = await pintar(conjuntos(5));

    await abrir(usuario);

    expect(screen.queryByPlaceholderText("Buscar conjunto")).toBeNull();
  });

  it("con `sinBuscador` la hoja no trae buscador aunque haya 6 o más opciones (issue #845)", async () => {
    await render(
      <SelectorConjunto
        activo="c0"
        conjuntos={conjuntos(7)}
        etiqueta="Conjunto"
        onCambiar={jest.fn()}
        sinBuscador
      />,
    );
    const usuario = userEvent.setup();

    await abrir(usuario);

    expect(screen.queryByPlaceholderText("Buscar conjunto")).toBeNull();
    // La lista completa se ve y se puede elegir.
    expect(screen.getByRole("radio", { name: "Portal de Engativá" })).toBeOnTheScreen();
  });

  it("desde 6 conjuntos trae el buscador, que ignora mayúsculas y tildes", async () => {
    const { usuario } = await pintar(conjuntos(7));
    await abrir(usuario);

    await usuario.type(screen.getByPlaceholderText("Buscar conjunto"), "USAQUEN");

    const opciones = screen.getAllByRole("radio");
    expect(opciones).toHaveLength(1);
    expect(screen.getByRole("radio", { name: "Altos de Usaquén" })).toBeOnTheScreen();
  });

  it("sin coincidencias muestra «Ningún conjunto coincide» y ninguna opción", async () => {
    const { usuario } = await pintar(conjuntos(7));
    await abrir(usuario);

    await usuario.type(screen.getByPlaceholderText("Buscar conjunto"), "zzz");

    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(screen.getByText("Ningún conjunto coincide con tu búsqueda.")).toBeOnTheScreen();
  });

  it("al cerrar con el fondo y volver a abrir, la búsqueda anterior se borró", async () => {
    const { usuario } = await pintar(conjuntos(7));
    await abrir(usuario);
    await usuario.type(screen.getByPlaceholderText("Buscar conjunto"), "usaquen");

    await usuario.press(screen.getByRole("button", { name: "Cerrar" }));
    await abrir(usuario);

    expect(screen.getByPlaceholderText("Buscar conjunto")).toHaveDisplayValue("");
    expect(screen.getAllByRole("radio")).toHaveLength(7);
  });

  it("muestra la marca dentro de cada opción", async () => {
    const lista = conjuntos(3).map((c) => ({ ...c, marca: <Text>aviso</Text> }));
    const { usuario } = await pintar(lista);

    await abrir(usuario);

    expect(screen.getAllByText("aviso")).toHaveLength(3);
  });
});
