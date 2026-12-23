import "@testing-library/react-native/matchers";

import { act, fireEvent, render, screen, userEvent, waitFor } from "@testing-library/react-native";
import { AxiosError } from "axios";
import { Text } from "react-native";

import { ListaPaginada } from "@/components/ListaPaginada";
import type { Bloque } from "@/hooks/use-paginado";
import i18n from "@/i18n";

// ¿Qué? Pruebas de la lista con scroll infinito: bloques de 20, siguiente bloque al llegar al final, fallo al
//       cargar más sin perder lo visto, reinicio al cambiar de filtro, recarga con el dedo y los estados vacío y error.
// ¿Para qué? Es la lista de todos los feeds, historiales y directorios de la app: si se rompe, se rompen todas.
// ¿Impacto? El servidor se simula con una función que reparte `TOTAL` elementos de a `limit`. «Llegar al final» se
//           simula con el evento onEndReached de la FlatList. El idioma se fija en español para leer los textos.
type Elemento = { id: number };

const VACIO = { titulo: "Aún no hay nada", mensaje: "Cuando haya algo, lo verás aquí." };

function servidor(total: number) {
  return jest.fn(async (limit: number, offset: number): Promise<Bloque<Elemento>> => ({
    items: Array.from({ length: Math.max(0, Math.min(limit, total - offset)) }, (_, i) => ({
      id: offset + i,
    })),
    total,
  }));
}

function lista(pedir: (limit: number, offset: number) => Promise<Bloque<Elemento>>, clave = "a") {
  return (
    <ListaPaginada<Elemento>
      pedir={pedir}
      clave={clave}
      renderItem={({ item }) => <Text>{`Elemento ${item.id}`}</Text>}
      keyExtractor={(item) => String(item.id)}
      vacio={VACIO}
      encabezado={<Text>Filtros</Text>}
    />
  );
}

async function llegarAlFinal() {
  await act(async () => {
    fireEvent(screen.getByTestId("lista-paginada"), "endReached");
  });
}

describe("lista con scroll infinito", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  it("muestra la silueta mientras espera el primer bloque", async () => {
    await render(lista(() => new Promise<Bloque<Elemento>>(() => undefined)));

    expect(screen.getByRole("progressbar")).toBeOnTheScreen();
    expect(screen.getByText("Filtros")).toBeOnTheScreen();
  });

  it("pide el primer bloque de 20 y lo muestra", async () => {
    const pedir = servidor(45);
    await render(lista(pedir));

    expect(await screen.findByText("Elemento 0")).toBeOnTheScreen();
    expect(pedir).toHaveBeenCalledWith(20, 0);
  });

  it("al llegar al final pide el siguiente bloque y al terminar dice cuántos hay", async () => {
    const pedir = servidor(45);
    await render(lista(pedir));
    await screen.findByText("Elemento 0");

    await llegarAlFinal();
    await waitFor(() => expect(pedir).toHaveBeenCalledWith(20, 20));
    await llegarAlFinal();
    await waitFor(() => expect(pedir).toHaveBeenCalledWith(20, 40));

    expect(await screen.findByText("Mostrando 45 de 45")).toBeOnTheScreen();
  });

  it("cuando ya cargó todo no pide más", async () => {
    const pedir = servidor(5);
    await render(lista(pedir));
    await screen.findByText("Mostrando 5 de 5");

    await llegarAlFinal();

    expect(pedir).toHaveBeenCalledTimes(1);
  });

  it("si falla cargar más conserva lo visto, avisa y permite reintentar", async () => {
    const pedir = servidor(45);
    await render(lista(pedir));
    await screen.findByText("Elemento 0");

    pedir.mockRejectedValueOnce(new AxiosError("sin red", "ERR_NETWORK"));
    await llegarAlFinal();

    expect(await screen.findByText("No se pudo cargar más.")).toBeOnTheScreen();
    expect(screen.getByText("Elemento 0")).toBeOnTheScreen();

    await userEvent.setup().press(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() => expect(screen.queryByText("No se pudo cargar más.")).toBeNull());
    expect(pedir).toHaveBeenLastCalledWith(20, 20);
  });

  it("al cambiar el filtro se reinicia desde el principio", async () => {
    const pedir = servidor(45);
    await render(lista(pedir, "a"));
    await screen.findByText("Elemento 0");
    await llegarAlFinal();
    await waitFor(() => expect(pedir).toHaveBeenCalledWith(20, 20));

    pedir.mockClear();
    await screen.rerender(lista(pedir, "b"));

    await waitFor(() => expect(pedir).toHaveBeenCalledWith(20, 0));
    expect(pedir).not.toHaveBeenCalledWith(20, 20);
    expect(await screen.findByText("Elemento 0")).toBeOnTheScreen();
  });

  it("al bajar mucho aparece la flecha «Volver arriba» y al tocarla la lista sube al inicio", async () => {
    await render(lista(servidor(45)));
    await screen.findByText("Elemento 0");
    expect(screen.queryByRole("button", { name: "Volver arriba" })).toBeNull();

    await act(async () => {
      fireEvent.scroll(screen.getByTestId("lista-paginada"), {
        nativeEvent: { contentOffset: { y: 900 } },
      });
    });

    const flecha = screen.getByRole("button", { name: "Volver arriba" });
    expect(flecha).toBeOnTheScreen();
    await userEvent.setup().press(flecha);

    await act(async () => {
      fireEvent.scroll(screen.getByTestId("lista-paginada"), {
        nativeEvent: { contentOffset: { y: 0 } },
      });
    });
    expect(screen.queryByRole("button", { name: "Volver arriba" })).toBeNull();
  });

  it.each(["momentumScrollEnd", "scrollEndDrag"])(
    "la flecha «Volver arriba» también aparece si la última posición llega solo con %s (issue #843)",
    async (evento) => {
      await render(lista(servidor(45)));
      await screen.findByText("Elemento 0");

      await act(async () => {
        fireEvent(screen.getByTestId("lista-paginada"), evento, {
          nativeEvent: { contentOffset: { y: 900 } },
        });
      });

      expect(screen.getByRole("button", { name: "Volver arriba" })).toBeOnTheScreen();
    },
  );

  it("deslizar hacia abajo recarga desde el principio", async () => {
    const pedir = servidor(45);
    await render(lista(pedir));
    await screen.findByText("Elemento 0");
    pedir.mockClear();

    await act(async () => {
      screen.getByTestId("lista-paginada").props.refreshControl.props.onRefresh();
    });

    await waitFor(() => expect(pedir).toHaveBeenCalledWith(20, 0));
  });

  it("si falla al deslizar con datos en pantalla conserva la lista y avisa que no se actualizó", async () => {
    const pedir = servidor(5);
    await render(lista(pedir));
    await screen.findByText("Elemento 0");
    expect(screen.queryByText(/No se pudo actualizar/)).not.toBeOnTheScreen();
    pedir.mockRejectedValueOnce(new AxiosError("sin red", "ERR_NETWORK"));

    await act(async () => {
      screen.getByTestId("lista-paginada").props.refreshControl.props.onRefresh();
    });

    expect(await screen.findByText(/No se pudo actualizar/)).toBeOnTheScreen();
    expect(screen.getByText("Elemento 0")).toBeOnTheScreen();
  });

  it("el aviso de «no se pudo actualizar» se quita cuando una actualización sale bien", async () => {
    const pedir = servidor(5);
    await render(lista(pedir));
    await screen.findByText("Elemento 0");
    pedir.mockRejectedValueOnce(new AxiosError("sin red", "ERR_NETWORK"));
    await act(async () => {
      screen.getByTestId("lista-paginada").props.refreshControl.props.onRefresh();
    });
    await screen.findByText(/No se pudo actualizar/);

    await act(async () => {
      screen.getByTestId("lista-paginada").props.refreshControl.props.onRefresh();
    });

    await waitFor(() => expect(screen.queryByText(/No se pudo actualizar/)).not.toBeOnTheScreen());
    expect(screen.getByText("Elemento 0")).toBeOnTheScreen();
  });

  it("sin datos muestra el mensaje amable y deja ver los filtros", async () => {
    await render(lista(servidor(0)));

    expect(await screen.findByText("Aún no hay nada")).toBeOnTheScreen();
    expect(screen.getByText("Cuando haya algo, lo verás aquí.")).toBeOnTheScreen();
    expect(screen.getByText("Filtros")).toBeOnTheScreen();
  });

  it("si falla el primer bloque muestra el error con «Reintentar» que vuelve a pedir", async () => {
    const pedir = servidor(5);
    pedir.mockRejectedValueOnce(new AxiosError("sin red", "ERR_NETWORK"));
    await render(lista(pedir));

    expect(await screen.findByText("No se pudo cargar")).toBeOnTheScreen();

    await userEvent.setup().press(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("Elemento 0")).toBeOnTheScreen();
  });

  it("en un directorio muestra el contador arriba desde el primer bloque", async () => {
    await render(
      <ListaPaginada<Elemento>
        pedir={servidor(45)}
        clave="a"
        renderItem={({ item }) => <Text>{`Elemento ${item.id}`}</Text>}
        keyExtractor={(item) => String(item.id)}
        vacio={VACIO}
        directorio
      />,
    );

    expect(await screen.findByText("Mostrando 20 de 45")).toBeOnTheScreen();
  });

  it("un bloque vacío con «faltan» no entra en un ciclo sin fin", async () => {
    const pedir = jest.fn(async (limit: number, offset: number): Promise<Bloque<Elemento>> => {
      return offset === 0
        ? { items: Array.from({ length: limit }, (_, i) => ({ id: i })), total: 99 }
        : { items: [], total: 99 };
    });
    await render(lista(pedir));
    await screen.findByText("Elemento 0");

    await llegarAlFinal();
    await screen.findByText("Mostrando 20 de 20");
    await llegarAlFinal();

    expect(pedir).toHaveBeenCalledTimes(2);
  });
});

describe("lista con cabecera", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
  });

  // ¿Qué? Cada caso usa su propia `clave`: cambiarla es lo que reinicia la lista con otro servidor.
  function conCabecera(
    pedir: (limit: number, offset: number) => Promise<Bloque<Elemento>>,
    clave = "a",
  ) {
    return (
      <ListaPaginada<Elemento>
        pedir={pedir}
        clave={clave}
        renderItem={({ item }) => <Text>{`Elemento ${item.id}`}</Text>}
        keyExtractor={(item) => String(item.id)}
        vacio={VACIO}
        cabecera={<Text>Resumen y gráfica</Text>}
      />
    );
  }

  it("con elementos la cabecera va arriba de la lista", async () => {
    await render(conCabecera(servidor(3)));

    expect(await screen.findByText("Elemento 0")).toBeOnTheScreen();
    expect(screen.getByText("Resumen y gráfica")).toBeOnTheScreen();
  });

  it("mientras carga, sin elementos y con error la cabecera sigue a la vista", async () => {
    const { rerender } = await render(conCabecera(() => new Promise(() => undefined)));
    expect(screen.getByText("Resumen y gráfica")).toBeOnTheScreen();

    await rerender(conCabecera(servidor(0), "b"));
    expect(await screen.findByText(VACIO.titulo)).toBeOnTheScreen();
    expect(screen.getByText("Resumen y gráfica")).toBeOnTheScreen();

    await rerender(
      conCabecera(async () => {
        throw new AxiosError("falló", "500");
      }, "c"),
    );
    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
    expect(screen.getByText("Resumen y gráfica")).toBeOnTheScreen();
  });
});
