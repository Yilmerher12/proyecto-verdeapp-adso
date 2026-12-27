import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pestaña «Avisos» del detalle de un conjunto: la lista, marcar como leído, el contador, «Ver más avisos» y
//       los estados vacío, error y sin conexión.
// ¿Para qué? Es donde el administrador se entera de lo que pasa en su conjunto; un aviso que no se marca o un contador que no baja
//           lo deja con avisos «nuevos» que ya leyó.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado. El conjunto es único, así que el Inicio muestra su detalle.
const CONJUNTO = {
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

function aviso(n: number, leida = false, tipo = "SHUT_LLENO") {
  return {
    id: `n-${n}`,
    tipo,
    mensaje: `Aviso número ${n}`,
    id_referencia: null,
    nombre_conjunto: "Torres del Sol",
    id_conjunto_residencial: "c-a",
    leida,
    created_at: new Date(Date.now() - 5 * 60_000).toISOString(),
  };
}

let avisos: ReturnType<typeof aviso>[] = [];
let respuestaAvisos: "ok" | "error" | "sin-conexion" = "ok";
let respuestaLeer: { status: number } = { status: 200 };
let sinLeer = 0;

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "post" && esRuta(config, "/leer")) {
      if (respuestaLeer.status === 200) {
        const id = String(config.url).split("/").at(-2);
        avisos = avisos.map((a) => (a.id === id ? { ...a, leida: true } : a));
        sinLeer = avisos.filter((a) => !a.leida).length;
      }
      return respuestaLeer;
    }
    if (esRuta(config, "notificaciones/por-conjunto/c-a")) {
      if (respuestaAvisos === "sin-conexion") return "sin-conexion";
      if (respuestaAvisos === "error") return { status: 500, data: { detail: "falló" } };
      const { limit = 20, offset = 0 } = (config.params ?? {}) as {
        limit?: number;
        offset?: number;
      };
      return {
        status: 200,
        data: { items: avisos.slice(offset, offset + limit), total: avisos.length },
      };
    }
    if (esRuta(config, "no-leidas-por-conjunto")) {
      return {
        status: 200,
        data: sinLeer > 0 ? [{ id_conjunto_residencial: "c-a", count: sinLeer }] : [],
      };
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [CONJUNTO] };
    if (esRuta(config, "mis-notificaciones")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto" });
  await screen.findByText("Torres del Sol");
}

async function irAAvisos() {
  const usuario = userEvent.setup();
  await usuario.press(screen.getByRole("tab", { name: /^Avisos/ }));
  return usuario;
}

describe("Detalle del conjunto · Avisos", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    avisos = [aviso(1), aviso(2, true)];
    sinLeer = 1;
    respuestaAvisos = "ok";
    respuestaLeer = { status: 200 };
  });

  it("lista los avisos del conjunto con «Nueva» y «Leída»", async () => {
    await abrir();
    await irAAvisos();

    expect(await screen.findByText("Aviso número 1")).toBeOnTheScreen();
    expect(screen.getByText("Aviso número 2")).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Nueva\. /)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Leída\. /)).toBeOnTheScreen();
    expect(screen.getByText("Mostrando 2 de 2")).toBeOnTheScreen();
    expect(screen.queryByText("Ver más avisos")).not.toBeOnTheScreen();
  });

  it("cada aviso lleva el título de su tipo, y uno desconocido sale como «Aviso»", async () => {
    avisos = [
      aviso(1),
      aviso(2, false, "SHUT_LIBRE"),
      aviso(3, false, "LLEGADA_RECICLADOR"),
      aviso(4, true, "OTRO_TIPO"),
    ];
    await abrir();
    await irAAvisos();

    expect(await screen.findByText("SHUT lleno")).toBeOnTheScreen();
    expect(screen.getByText("SHUT disponible")).toBeOnTheScreen();
    expect(screen.getByText("Reciclador en el conjunto")).toBeOnTheScreen();
    expect(screen.getByText("Aviso")).toBeOnTheScreen();
  });

  it("tocar un aviso nuevo lo marca leído y baja el contador de la pestaña", async () => {
    await abrir();
    const usuario = await irAAvisos();
    expect(screen.getByRole("tab", { name: "Avisos (1)" })).toBeOnTheScreen();

    await usuario.press(await screen.findByLabelText(/Nueva\. SHUT lleno\. Aviso número 1/));

    await waitFor(() => expect(screen.queryByLabelText(/^Nueva\. /)).not.toBeOnTheScreen());
    expect(llamadas.some((c) => c.method === "post" && String(c.url).endsWith("/n-1/leer"))).toBe(
      true,
    );
    await waitFor(() => expect(screen.getByRole("tab", { name: "Avisos" })).toBeOnTheScreen());
  });

  it("si marcar como leído falla, el aviso sigue nuevo y se explica", async () => {
    respuestaLeer = { status: 500 };
    await abrir();
    const usuario = await irAAvisos();

    await usuario.press(await screen.findByLabelText(/Nueva\. SHUT lleno\. Aviso número 1/));

    expect(
      await screen.findByText("No se pudo marcar como leída. Intenta de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Nueva\. /)).toBeOnTheScreen();
  });

  it("sin avisos dice que todavía no hay", async () => {
    avisos = [];
    sinLeer = 0;
    await abrir();
    await irAAvisos();

    expect(await screen.findByText("Todavía no hay avisos de este conjunto.")).toBeOnTheScreen();
  });

  it("con más de 20 avisos, «Ver más avisos» trae el siguiente bloque", async () => {
    avisos = Array.from({ length: 25 }, (_, i) => aviso(i + 1, true));
    sinLeer = 0;
    await abrir();
    const usuario = await irAAvisos();

    expect(await screen.findByText("Mostrando 20 de 25")).toBeOnTheScreen();
    expect(screen.queryByText("Aviso número 21")).not.toBeOnTheScreen();

    await usuario.press(screen.getByText("Ver más avisos"));

    expect(await screen.findByText("Aviso número 25")).toBeOnTheScreen();
    expect(screen.getByText("Mostrando 25 de 25")).toBeOnTheScreen();
    expect(screen.queryByText("Ver más avisos")).not.toBeOnTheScreen();
  });

  it("si el servidor falla, muestra el error con «Reintentar»", async () => {
    respuestaAvisos = "error";
    await abrir();
    const usuario = await irAAvisos();

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();

    respuestaAvisos = "ok";
    await usuario.press(screen.getByText("Reintentar"));
    expect(await screen.findByText("Aviso número 1")).toBeOnTheScreen();
  });

  it("sin conexión, muestra el error con «Reintentar»", async () => {
    respuestaAvisos = "sin-conexion";
    await abrir();
    await irAAvisos();

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    avisos = [];
    sinLeer = 0;
    await abrir();
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole("tab", { name: /^Notices/ }));

    expect(
      await screen.findByText("There are no notices for this building yet."),
    ).toBeOnTheScreen();
  });
});
