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
// ¿Impacto? Se llega tocando una tarjeta de la lista, como en la app; el backend está simulado y las peticiones se anotan.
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
  await screen.findByText("No puedo iniciar sesión en la app", { exact: false });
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

  it("al tocar la tarjeta abre el detalle con el texto completo y las acciones de una consulta nueva", async () => {
    await abrirDetalle();

    expect(screen).toHavePathname("/admin-sistema/solicitud-soporte");
    expect(screen.getByText("De Laura Gómez")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Responder" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Marcar en revisión" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Marcar como resuelta" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cambiar la prioridad" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reabrir" })).not.toBeOnTheScreen();
  });

  it("una consulta en revisión ofrece resolver pero no marcar en revisión", async () => {
    items = [consulta({ estado: "EN_REVISION" })];
    await abrirDetalle();

    expect(screen.getByRole("button", { name: "Marcar como resuelta" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Marcar en revisión" })).not.toBeOnTheScreen();
  });

  it("una consulta resuelta con respuesta ofrece «Cambiar respuesta» y «Reabrir», y muestra la respuesta", async () => {
    items = [
      consulta({
        estado: "RESUELTA",
        respuesta: "Ya restablecimos tu contraseña.",
        respondida_at: "2026-12-02T10:00:00Z",
      }),
    ];
    await abrirDetalle();

    expect(screen.getByText("Ya restablecimos tu contraseña.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cambiar respuesta" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reabrir" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Responder" })).not.toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Marcar como resuelta" })).not.toBeOnTheScreen();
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

  it("responder avisa que la consulta queda Resuelta antes de enviar, y no envía con la respuesta vacía", async () => {
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Responder" }));

    expect(
      screen.getByText("Al enviar, la novedad queda Resuelta y se avisa al autor."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Enviar respuesta" })).toBeDisabled();
    expect(parches()).toHaveLength(0);
  });

  it("envía la respuesta, deja la consulta Resuelta, baja el número de pendientes y refresca la lista", async () => {
    const usuario = await abrirDetalle();
    expect(await screen.findByText("3")).toBeOnTheScreen();
    const listasAntes = listasPedidas().length;

    await usuario.press(screen.getByRole("button", { name: "Responder" }));
    await usuario.type(
      screen.getByLabelText("Respuesta para quien envió la consulta"),
      "  Ya restablecimos tu contraseña.  ",
    );
    await usuario.press(screen.getByRole("button", { name: "Enviar respuesta" }));

    expect(
      await screen.findByText("Respuesta enviada. La consulta quedó Resuelta."),
    ).toBeOnTheScreen();
    expect(parches()).toHaveLength(1);
    expect(parches()[0].url).toBe("/api/v1/novedades-enviadas/soporte/s-1");
    expect(JSON.parse(parches()[0].data)).toEqual({ respuesta: "Ya restablecimos tu contraseña." });
    expect(screen.getByText("Resuelta")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cambiar respuesta" })).toBeOnTheScreen();
    expect(await screen.findByText("2")).toBeOnTheScreen();
    await waitFor(() => expect(listasPedidas().length).toBeGreaterThan(listasAntes));
  });

  it("«Marcar en revisión» pide confirmación, y cancelar no envía nada", async () => {
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Marcar en revisión" }));
    expect(screen.getByText("¿Marcar en revisión?")).toBeOnTheScreen();
    expect(screen.getByText("La consulta de Laura Gómez pasa a «En revisión».")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(parches()).toHaveLength(0);
    expect(screen.queryByText("¿Marcar en revisión?")).not.toBeOnTheScreen();
  });

  it("confirmar «Marcar en revisión» envía el estado y deja de ofrecerlo", async () => {
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Marcar en revisión" }));
    await usuario.press(screen.getByRole("button", { name: "Sí, marcar en revisión" }));

    expect(await screen.findByText("La consulta pasó a «En revisión».")).toBeOnTheScreen();
    expect(JSON.parse(parches()[0].data)).toEqual({ estado: "EN_REVISION" });
    expect(screen.queryByRole("button", { name: "Marcar en revisión" })).not.toBeOnTheScreen();
  });

  it("«Marcar como resuelta» envía RESUELTA y pasa a ofrecer «Reabrir»", async () => {
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Marcar como resuelta" }));
    await usuario.press(screen.getByRole("button", { name: "Sí, marcar como resuelta" }));

    expect(await screen.findByText("La consulta quedó Resuelta.")).toBeOnTheScreen();
    expect(JSON.parse(parches()[0].data)).toEqual({ estado: "RESUELTA" });
    expect(screen.getByRole("button", { name: "Reabrir" })).toBeOnTheScreen();
  });

  it("«Reabrir» vuelve la consulta a revisión", async () => {
    items = [
      consulta({ estado: "RESUELTA", respuesta: "Listo.", respondida_at: "2026-12-02T10:00:00Z" }),
    ];
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Reabrir" }));
    await usuario.press(screen.getByRole("button", { name: "Sí, reabrir" }));

    expect(
      await screen.findByText("La consulta se reabrió y está «En revisión»."),
    ).toBeOnTheScreen();
    expect(JSON.parse(parches()[0].data)).toEqual({ estado: "EN_REVISION" });
  });

  it("cambiar la prioridad no deja guardar la misma y envía la nueva", async () => {
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Cambiar la prioridad" }));
    expect(screen.getByRole("button", { name: "Guardar prioridad" })).toBeDisabled();
    await usuario.press(screen.getByRole("radio", { name: /Baja/ }));
    await usuario.press(screen.getByRole("button", { name: "Guardar prioridad" }));

    expect(await screen.findByText("Prioridad actualizada.")).toBeOnTheScreen();
    expect(JSON.parse(parches()[0].data)).toEqual({ prioridad: "BAJA" });
    expect(screen.getByText("Prioridad baja")).toBeOnTheScreen();
  });

  it("si el servidor rechaza muestra su motivo dentro de la ventana y conserva lo escrito", async () => {
    rechazo = { status: 400, data: { detail: "La consulta ya fue atendida por otra persona." } };
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Responder" }));
    await usuario.type(screen.getByLabelText("Respuesta para quien envió la consulta"), "Hola");
    await usuario.press(screen.getByRole("button", { name: "Enviar respuesta" }));

    expect(
      await screen.findByText("La consulta ya fue atendida por otra persona."),
    ).toBeOnTheScreen();
    expect(screen.getByDisplayValue("Hola")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();

    rechazo = null;
    await usuario.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(
      await screen.findByText("Respuesta enviada. La consulta quedó Resuelta."),
    ).toBeOnTheScreen();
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
