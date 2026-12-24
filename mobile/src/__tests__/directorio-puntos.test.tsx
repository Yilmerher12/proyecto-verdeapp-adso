import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import * as WebBrowser from "expo-web-browser";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { tieneMargenLateral } from "@/test-utils/margenes";
import { perfilDePrueba } from "@/test-utils/perfil";

jest.mock("expo-web-browser", () => ({
  openBrowserAsync: jest.fn(async () => ({ type: "opened" })),
}));

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));

// ¿Qué? Pruebas de la lista de puntos de acopio: la pantalla «Puntos» del Reciclador (buscador, filtro de localidad, ficha al
//       tocar un punto, «¿Qué es una ECA?» con su texto propio, vacío, error).
// ¿Para qué? La misma lista es la pestaña «Puntos de acopio» del Residente (se prueba con su pantalla).
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
const punto = (id: string, extra: Record<string, unknown> = {}) => ({
  id_punto_acopio: id,
  nombre: `ECA ${id}`,
  direccion: `Calle ${id} # 1-23`,
  nombre_localidad: "Kennedy",
  telefono_contacto: null,
  nombre_encargado: null,
  url_foto: null,
  correo_contacto: null,
  ...extra,
});

const LOCALIDADES = [
  { id_localidad: 8, nombre_localidad: "Kennedy" },
  { id_localidad: 10, nombre_localidad: "Engativá" },
];

type Pagina = { items: unknown[]; total: number };

async function abrir(respuesta: Pagina | "error" | ((params: Record<string, unknown>) => Pagina)) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "geography/localidades")) return { status: 200, data: LOCALIDADES };
    if (esRuta(config, "directorio/puntos-acopio")) {
      if (respuesta === "error") return { status: 500 };
      return {
        status: 200,
        data: typeof respuesta === "function" ? respuesta(config.params) : respuesta,
      };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 3 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/reciclador/puntos" });
}

const pedidas = () => llamadas.filter((c) => esRuta(c, "directorio/puntos-acopio"));

describe("Directorio · lista de puntos de acopio (Reciclador)", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    jest.mocked(WebBrowser.openBrowserAsync).mockClear();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("muestra los puntos y pide el primer bloque de 20 sin filtros", async () => {
    await abrir({ items: [punto("Uno"), punto("Dos")], total: 2 });

    expect(await screen.findByText("ECA Uno")).toBeOnTheScreen();
    expect(screen.getByText("Calle Uno # 1-23")).toBeOnTheScreen();
    expect(screen.getAllByText("Mostrando 2 de 2").length).toBeGreaterThan(0);
    expect(pedidas()[0].params).toEqual({ limit: 20, offset: 0 });
  });

  it("no tiene la pestaña de Recicladores", async () => {
    await abrir({ items: [punto("Uno")], total: 1 });
    await screen.findByText("ECA Uno");

    expect(screen.queryByRole("tab")).toBeNull();
  });

  it("espera a que se deje de escribir y busca por nombre o dirección en el servidor", async () => {
    await abrir((params) => ({
      items: params.q ? [punto("Kennedy")] : [punto("Uno"), punto("Dos")],
      total: params.q ? 1 : 2,
    }));
    await screen.findByText("ECA Uno");

    await userEvent.type(screen.getByLabelText("Buscar por nombre o dirección"), " kenn ");

    expect(await screen.findByText("ECA Kennedy")).toBeOnTheScreen();
    expect(screen.queryByText("ECA Uno")).toBeNull();
    const conBusqueda = pedidas().filter((c) => c.params.q !== undefined);
    expect(conBusqueda.map((c) => c.params.q)).toEqual(["kenn"]);
  });

  it("filtra por localidad desde la hoja de localidades", async () => {
    await abrir({ items: [punto("Uno")], total: 1 });
    await screen.findByText("ECA Uno");

    await userEvent.press(screen.getByRole("button", { name: "Localidad: Todas las localidades" }));
    expect(await screen.findByText("Elige una localidad")).toBeOnTheScreen();
    await userEvent.press(await screen.findByText("Engativá"));

    await waitFor(() => expect(pedidas().some((c) => c.params.localidad_id === 10)).toBe(true));
    expect(screen.getByRole("button", { name: "Localidad: Engativá" })).toBeOnTheScreen();
  });

  it("el selector de localidad no llega de borde a borde: tiene margen lateral como el buscador", async () => {
    await abrir({ items: [punto("Uno")], total: 1 });
    await screen.findByText("ECA Uno");

    const selector = screen.getByRole("button", { name: "Localidad: Todas las localidades" });

    expect(tieneMargenLateral(selector)).toBe(true);
  });

  it("el ícono copia la dirección sin abrir la ficha", async () => {
    await abrir({ items: [punto("Uno")], total: 1 });

    await userEvent.press(
      await screen.findByRole("button", { name: "Copiar dirección de ECA Uno" }),
    );

    expect(Clipboard.setStringAsync).toHaveBeenCalledWith("Calle Uno # 1-23");
    expect(screen.getAllByText(/Dirección copiada/).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /Cómo llegar/ })).toBeNull();
  });

  it("al tocar un punto abre su ficha con los datos", async () => {
    await abrir({
      items: [punto("Uno", { telefono_contacto: "601 555 1234", nombre_encargado: "Ana Gómez" })],
      total: 1,
    });

    await userEvent.press(await screen.findByRole("button", { name: /^ECA Uno/ }));

    expect(await screen.findByRole("button", { name: /Cómo llegar a ECA Uno/ })).toBeOnTheScreen();
    expect(screen.getByText("Ana Gómez")).toBeOnTheScreen();
    expect(screen.getByText("601 555 1234")).toBeOnTheScreen();
  });

  it("«¿Qué es una ECA?» empieza plegado y muestra el texto del Reciclador y los enlaces de la fuente", async () => {
    await abrir({ items: [punto("Uno")], total: 1 });
    await screen.findByText("ECA Uno");
    expect(screen.queryByText(/ubicar la más cercana a tu ruta/)).toBeNull();

    await userEvent.press(screen.getByRole("button", { name: /¿Qué es una ECA\?/ }));

    expect(screen.getByText(/ubicar la más cercana a tu ruta/)).toBeOnTheScreen();
    expect(screen.getByText(/no garantiza que una ECA esté abierta hoy/)).toBeOnTheScreen();
    await userEvent.press(
      screen.getByRole("link", { name: "Consulta las organizaciones registradas (RUOR)" }),
    );
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      expect.stringContaining("uaesp.gov.co"),
    );
  });

  it("sin puntos muestra el mensaje amable", async () => {
    await abrir({ items: [], total: 0 });

    expect(
      await screen.findByText("Todavía no hay puntos de acopio registrados en esta localidad."),
    ).toBeOnTheScreen();
  });

  it("una búsqueda sin resultados dice que ningún punto coincide", async () => {
    await abrir((params) =>
      params.q ? { items: [], total: 0 } : { items: [punto("Uno")], total: 1 },
    );
    await screen.findByText("ECA Uno");

    await userEvent.type(screen.getByLabelText("Buscar por nombre o dirección"), "zzz");

    expect(await screen.findByText("Ningún punto coincide con tu búsqueda.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Buscar por nombre o dirección")).toBeOnTheScreen();
  });

  it("si falla el servidor ofrece «Reintentar»", async () => {
    await abrir("error");

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
  });
});
