import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de «Desempeño» del Administrador de Conjunto: el panel con el selector de conjunto y las pastillas de período
//       (4, 8 o 12 semanas), qué conjunto y qué período se piden, y los estados de vacío y de error.
// ¿Para qué? Un administrador con varios conjuntos que ve el desempeño del conjunto equivocado, o un período que el backend rechaza
//           (422), toma decisiones con datos que no son.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado; las peticiones se anotan para revisar `id_conjunto` y `semanas`.
const CONJUNTO_A = {
  id_conjunto_residencial: "c-a",
  nombre_conjunto: "Torres del Sol",
  nit: null,
  direccion: "Cra 80 # 12-20",
  nombre_localidad: "Kennedy",
  tiene_solicitud_pendiente: false,
  codigo_acceso: "K7M2QX",
  total_apartamentos: 100,
  apartamentos_registrados: 58,
  residentes_registrados: 70,
};
const CONJUNTO_B = {
  ...CONJUNTO_A,
  id_conjunto_residencial: "c-b",
  nombre_conjunto: "Villa Verde",
};

const SEMANAS = [
  { lunes: "2026-12-01", bueno: 3, regular: 1, malo: 0 },
  { lunes: "2026-12-08", bueno: 2, regular: 0, malo: 1 },
];

let conjuntos: (typeof CONJUNTO_A)[] = [];
let respuestaDesempeno: { status: number; data?: unknown } = { status: 200 };
let pedidos: { semanas?: number; id_conjunto?: string }[] = [];
let totalAuditorias = 7;

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "auditorias-conjunto/desempeno/semana")) return { status: 200, data: [] };
    if (esRuta(config, "auditorias-conjunto/desempeno")) {
      const params = (config.params ?? {}) as { semanas?: number; id_conjunto?: string };
      pedidos.push(params);
      if (respuestaDesempeno.status !== 200) return respuestaDesempeno;
      return {
        status: 200,
        data: {
          id_conjunto_residencial: params.id_conjunto,
          total: totalAuditorias,
          semanas: SEMANAS,
          temas: [],
        },
      };
    }
    if (esRuta(config, "auditorias-conjunto/historial")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: conjuntos };
    if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
      return { status: 200, data: [] };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto/desempeno" });
}

describe("Desempeño del Administrador de Conjunto", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    conjuntos = [CONJUNTO_A];
    respuestaDesempeno = { status: 200 };
    pedidos = [];
    totalAuditorias = 7;
  });

  it("pide el conjunto y 8 semanas, y con un solo conjunto no hay selector", async () => {
    await abrir();

    expect(await screen.findByText("Auditorías que salieron Bueno")).toBeOnTheScreen();
    expect(pedidos[0]).toMatchObject({ id_conjunto: "c-a", semanas: 8 });
    expect(screen.queryByRole("button", { name: /Conjunto: / })).not.toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: /Últimas 8 semanas/ })).toBeSelected();
  });

  it("con auditorías en el período, el botón «Descargar desempeño» se puede usar", async () => {
    await abrir();

    await screen.findByText("Auditorías que salieron Bueno");

    expect(screen.getByRole("button", { name: "Descargar desempeño" })).toBeEnabled();
    expect(screen.queryByText("No hay auditorías en este período para descargar.")).toBeNull();
  });

  it("sin auditorías en el período, «Descargar desempeño» está apagado y explica por qué", async () => {
    totalAuditorias = 0;
    await abrir();

    expect(
      await screen.findByText("No hay auditorías en este período para descargar."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Descargar desempeño" })).toBeDisabled();
  });

  it("mientras carga el desempeño, «Descargar desempeño» está apagado y sin nota", async () => {
    respuestaDesempeno = { status: 500 };
    await abrir();

    expect(await screen.findByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Descargar desempeño" })).toBeDisabled();
    expect(screen.queryByText("No hay auditorías en este período para descargar.")).toBeNull();
  });

  it("al elegir 12 semanas vuelve a pedir con 12", async () => {
    await abrir();
    const usuario = userEvent.setup();
    await screen.findByText("Auditorías que salieron Bueno");

    await usuario.press(screen.getByRole("radio", { name: /Últimas 12 semanas/ }));

    await waitFor(() => expect(pedidos.at(-1)).toMatchObject({ id_conjunto: "c-a", semanas: 12 }));
    expect(screen.getByRole("radio", { name: /Últimas 12 semanas/ })).toBeSelected();
  });

  it("ofrece 4, 8 y 12 semanas", async () => {
    await abrir();

    await screen.findByText("Auditorías que salieron Bueno");
    expect(screen.getByRole("radio", { name: /Últimas 4 semanas/ })).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: /Últimas 8 semanas/ })).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: /Últimas 12 semanas/ })).toBeOnTheScreen();
  });

  it("con varios conjuntos muestra el selector y al cambiar de conjunto vuelve a pedir", async () => {
    conjuntos = [CONJUNTO_A, CONJUNTO_B];
    await abrir();
    const usuario = userEvent.setup();
    await screen.findByText("Auditorías que salieron Bueno");
    expect(pedidos[0]).toMatchObject({ id_conjunto: "c-a" });

    await usuario.press(screen.getByRole("button", { name: "Conjunto: Torres del Sol" }));
    await usuario.press(screen.getByRole("radio", { name: "Villa Verde" }));

    await waitFor(() => expect(pedidos.at(-1)).toMatchObject({ id_conjunto: "c-b", semanas: 8 }));
    expect(screen.getByRole("button", { name: "Conjunto: Villa Verde" })).toBeOnTheScreen();
  });

  it("«Todas» pide el historial solo del conjunto elegido", async () => {
    conjuntos = [CONJUNTO_A, CONJUNTO_B];
    await abrir();
    const usuario = userEvent.setup();
    await screen.findByText("Auditorías que salieron Bueno");
    const delHistorial = () => llamadas.filter((c) => esRuta(c, "auditorias-conjunto/historial"));
    expect(delHistorial()).toHaveLength(0);

    await usuario.press(screen.getByRole("tab", { name: "Todas" }));
    await waitFor(() =>
      expect(delHistorial().at(-1)?.params).toMatchObject({ id_conjunto: "c-a" }),
    );

    await usuario.press(screen.getByRole("button", { name: "Conjunto: Torres del Sol" }));
    await usuario.press(screen.getByRole("radio", { name: "Villa Verde" }));
    await waitFor(() =>
      expect(delHistorial().at(-1)?.params).toMatchObject({ id_conjunto: "c-b" }),
    );
  });

  it("sin conjuntos asignados lo dice", async () => {
    conjuntos = [];
    await abrir();

    expect(await screen.findByText("Todavía no tienes conjuntos asignados.")).toBeOnTheScreen();
  });

  it("si el desempeño falla, ofrece «Reintentar» y los selectores siguen ahí", async () => {
    respuestaDesempeno = { status: 500, data: { detail: "falló" } };
    await abrir();
    const usuario = userEvent.setup();

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: /Últimas 4 semanas/ })).toBeOnTheScreen();

    respuestaDesempeno = { status: 200 };
    await usuario.press(screen.getByText("Reintentar"));
    expect(await screen.findByText("Auditorías que salieron Bueno")).toBeOnTheScreen();
  });

  it("si fallan los conjuntos, ofrece «Reintentar»", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "conjunto-panel/mis-conjuntos")) return "sin-conexion";
      if (esRuta(config, "no-leidas-por-conjunto")) return { status: 200, data: [] };
      return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
    });
    await renderRouter("./src/app", { initialUrl: "/admin-conjunto/desempeno" });

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir();

    expect(await screen.findByRole("radio", { name: /Last 8 weeks/ })).toBeOnTheScreen();
  });
});
