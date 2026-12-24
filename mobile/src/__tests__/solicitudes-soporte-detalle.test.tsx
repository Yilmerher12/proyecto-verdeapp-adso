import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import * as WebBrowser from "expo-web-browser";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { avisarCambioDeSolicitudes } from "@/solicitudes/estado";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del detalle de una consulta de soporte: abrirla desde la lista, responder (con su aviso antes de enviar), cambiar el
//       estado y la prioridad, y qué pasa si el backend rechaza.
// ¿Para qué? Responder deja la consulta «Resuelta» y le avisa al autor; si la ventana no lo dijera, el administrador podría contestar
//           creyendo que solo guarda un borrador. Y un cambio mal enviado dejaría el número de pendientes de la barra sin bajar.
// ¿Impacto? Se llega tocando una fila de la lista, como en la app; el backend está simulado y las peticiones se anotan.
jest.mock("expo-web-browser", () => ({
  openBrowserAsync: jest.fn(async () => ({ type: "opened" })),
}));

const consulta = (extra: Record<string, unknown> = {}) => ({
  id: "s-1",
  origen: "SOPORTE",
  nombre_autor: "Laura Gómez",
  nombre_conjunto: "Torres del Sol",
  texto: "No puedo iniciar sesión en la app",
  url_imagen: null,
  estado: "NUEVA",
  prioridad: "MEDIA",
  respuesta: null,
  respondida_at: null,
  created_at: "2026-12-01T15:00:00Z",
  ...extra,
});

let items: unknown[] = [consulta()];
let pendientes = 3;
let rechazo: { status: number; data: unknown } | null = null;

async function abrir(url = "/admin-sistema/solicitudes") {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "novedades-enviadas/soporte") && config.method === "patch") {
      if (rechazo) return rechazo;
      pendientes = Math.max(0, pendientes - 1);
      return { status: 200, data: { message: "ok" } };
    }
    if (esRuta(config, "novedades-enviadas/soporte")) {
      return config.params?.limit === 1
        ? { status: 200, data: { items: [], total: pendientes } }
        : { status: 200, data: { items, total: items.length } };
    }
    if (esRuta(config, "solicitudes-desvinculacion")) return { status: 200, data: [] };
    if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
    if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
    return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
  });
  await renderRouter("./src/app", { initialUrl: url });
  return userEvent.setup();
}

const parches = () => llamadas.filter((c) => c.method === "patch");
const listasPedidas = () =>
  llamadas.filter((c) => esRuta(c, "novedades-enviadas/soporte") && c.params?.limit === 20);

async function abrirDetalle() {
  const usuario = await abrir();
  await usuario.press(await screen.findByLabelText(/Laura Gómez/));
  await screen.findByText(/^Laura Gómez · /);
  return usuario;
}

describe("Detalle de una consulta de soporte", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    items = [consulta()];
    pendientes = 3;
    rechazo = null;
    jest.mocked(WebBrowser.openBrowserAsync).mockClear();
  });

  it("al tocar la fila abre la consulta con sus dos campos y el campo para responder", async () => {
    const usuario = await abrirDetalle();

    expect(screen).toHavePathname("/admin-sistema/solicitud-soporte");
    expect(screen.getByText(/^Laura Gómez · /)).toBeOnTheScreen();
    expect(screen.getByText("Sin respuesta todavía.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Respuesta para quien envió la consulta")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Prioridad: Prioridad media" })).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Estado: Nueva" }));
    expect(screen.getByRole("radio", { name: "En revisión" })).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "Resuelta" })).toBeOnTheScreen();
  });

  it("sin conjunto lo dice en vez de dejar la línea en blanco", async () => {
    items = [consulta({ nombre_conjunto: "" })];
    await abrirDetalle();

    expect(screen.getByText("Sin conjunto")).toBeOnTheScreen();
  });

  it("una consulta resuelta muestra la respuesta, y el campo solo sale al editarla", async () => {
    items = [
      consulta({
        estado: "RESUELTA",
        respuesta: "Ya restablecimos tu contraseña.",
        respondida_at: "2026-12-02T10:00:00Z",
      }),
    ];
    const usuario = await abrirDetalle();
    expect(screen.queryByLabelText("Respuesta para quien envió la consulta")).toBeNull();

    await usuario.press(screen.getByRole("button", { name: "Editar respuesta" }));
    expect(screen.getByDisplayValue("Ya restablecimos tu contraseña.")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByLabelText("Respuesta para quien envió la consulta")).toBeNull();
  });

  it("la foto se ve como miniatura y al tocarla se abre en el visor de la app", async () => {
    items = [consulta({ url_imagen: "/uploads/adjuntos/captura.png" })];
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Ampliar imagen" }));
    expect(screen.queryByRole("button", { name: "Ver foto" })).not.toBeOnTheScreen();

    expect(await screen.findByLabelText("Imagen ampliada")).toBeOnTheScreen();
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
  });

  it("sin foto no muestra miniatura", async () => {
    await abrirDetalle();

    expect(screen.queryByRole("button", { name: "Ampliar imagen" })).not.toBeOnTheScreen();
  });

  async function escribirYEnviar(usuario: Awaited<ReturnType<typeof abrirDetalle>>, texto: string) {
    await usuario.type(screen.getByLabelText("Respuesta para quien envió la consulta"), texto);
    await usuario.press(screen.getByRole("button", { name: "Enviar respuesta" }));
  }
  const confirmarEnvio = (usuario: Awaited<ReturnType<typeof abrirDetalle>>) =>
    usuario.press(screen.getAllByRole("button", { name: "Enviar respuesta" }).at(-1)!);
  const dice = async (texto: string) =>
    expect((await screen.findAllByText(texto)).length).toBeGreaterThan(0);

  it("no deja enviar la respuesta vacía y avisa que queda Resuelta antes de enviar", async () => {
    const usuario = await abrirDetalle();
    expect(screen.getByRole("button", { name: "Enviar respuesta" })).toBeDisabled();

    await escribirYEnviar(usuario, "Hola");

    expect(
      screen.getByText("Al enviar, la novedad queda Resuelta y se avisa al autor."),
    ).toBeOnTheScreen();
    expect(parches()).toHaveLength(0);
  });

  it("envía la respuesta, deja la consulta Resuelta, refresca la lista", async () => {
    const usuario = await abrirDetalle();
    const listasAntes = listasPedidas().length;

    await escribirYEnviar(usuario, "  Ya restablecimos tu contraseña.  ");
    await confirmarEnvio(usuario);

    await dice("Respuesta enviada. La consulta quedó Resuelta.");
    expect(parches()).toHaveLength(1);
    expect(parches()[0].url).toBe("/api/v1/novedades-enviadas/soporte/s-1");
    expect(JSON.parse(parches()[0].data)).toEqual({ respuesta: "Ya restablecimos tu contraseña." });
    expect(screen.getByRole("button", { name: "Estado: Resuelta" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Editar respuesta" })).toBeOnTheScreen();
    await waitFor(() => expect(listasPedidas().length).toBeGreaterThan(listasAntes));
  });

  it("al editar, no deja enviar la misma respuesta", async () => {
    items = [consulta({ estado: "RESUELTA", respuesta: "Listo." })];
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Editar respuesta" }));
    expect(screen.getByRole("button", { name: "Enviar respuesta" })).toBeDisabled();
    await usuario.type(
      screen.getByLabelText("Respuesta para quien envió la consulta"),
      " Ya está.",
    );
    expect(screen.getByRole("button", { name: "Enviar respuesta" })).toBeEnabled();
  });

  it("cambiar el estado pide confirmación, y cancelar no envía nada", async () => {
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: /^Estado:/ }));
    await usuario.press(screen.getByRole("radio", { name: "En revisión" }));
    expect(screen.getByText("La consulta de Laura Gómez pasa a «En revisión».")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(parches()).toHaveLength(0);
  });

  it.each([
    ["NUEVA", "En revisión", "Sí, marcar en revisión", "EN_REVISION"],
    ["EN_REVISION", "Resuelta", "Sí, marcar como resuelta", "RESUELTA"],
    ["RESUELTA", "En revisión", "Sí, reabrir", "EN_REVISION"],
  ])("desde %s se puede pasar a «%s»", async (estado, opcion, si, enviado) => {
    items = [consulta({ estado })];
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: /^Estado:/ }));
    await usuario.press(screen.getByRole("radio", { name: opcion }));
    await usuario.press(screen.getByRole("button", { name: si }));

    await waitFor(() => expect(parches()).toHaveLength(1));
    expect(JSON.parse(parches()[0].data)).toEqual({ estado: enviado });
    expect(await screen.findByRole("button", { name: `Estado: ${opcion}` })).toBeOnTheScreen();
  });

  it("la prioridad se guarda al elegirla, sin ventana, y el aviso se quita solo", async () => {
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: /^Prioridad:/ }));
    await usuario.press(screen.getByRole("radio", { name: "Prioridad baja" }));

    await dice("Prioridad actualizada.");
    expect(JSON.parse(parches()[0].data)).toEqual({ prioridad: "BAJA" });
    expect(screen.getByRole("button", { name: "Prioridad: Prioridad baja" })).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByText("Prioridad actualizada.")).toBeNull(), {
      timeout: 6000,
    });
  }, 15000);

  it("si el servidor rechaza muestra su motivo y conserva lo escrito", async () => {
    rechazo = { status: 400, data: { detail: "La consulta ya fue atendida por otra persona." } };
    const usuario = await abrirDetalle();

    await escribirYEnviar(usuario, "Hola");
    await confirmarEnvio(usuario);

    expect(
      await screen.findByText("La consulta ya fue atendida por otra persona."),
    ).toBeOnTheScreen();
    expect(screen.getByDisplayValue("Hola")).toBeOnTheScreen();
  });

  it("la lista dice qué pasó cuando se vuelve a ella", async () => {
    await abrir();
    await screen.findByLabelText(/Laura Gómez/);

    await act(async () => avisarCambioDeSolicitudes("Prioridad actualizada."));

    expect(await screen.findByText("Prioridad actualizada.")).toBeOnTheScreen();
  });

  it("abierta sin pasar por la lista dice que la consulta ya no está disponible", async () => {
    await abrir("/admin-sistema/solicitud-soporte?id=otra");

    expect(await screen.findByText("Esta consulta ya no está disponible.")).toBeOnTheScreen();
  });
});
