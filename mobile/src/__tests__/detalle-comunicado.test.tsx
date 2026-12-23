import "@testing-library/react-native/matchers";

import { screen, userEvent } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { urlDeArchivo } from "@/api/archivos";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { formatearFecha } from "@/fechas/formato";
import i18n from "@/i18n";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

jest.mock("expo-web-browser", () => ({
  openBrowserAsync: jest.fn(async () => ({ type: "opened" })),
}));

// ¿Qué? Pruebas de la pantalla de un comunicado: texto completo, etiqueta del tipo, «Editado», «Ver adjunto» (solo con una
//       ruta segura) y los casos de comunicado que ya no está, error y carga.
// ¿Para qué? Es lo que se abre al tocar una tarjeta de «Avisos»; si el adjunto inseguro se abriera, sería un hueco de seguridad.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
const comunicado = (extra: Record<string, unknown> = {}) => ({
  id_comunicado: "c-1",
  id_conjunto_residencial: "k-1",
  nombre_conjunto: "Torres del Sol",
  destinatarios: "AMBOS",
  tipo: "CONVOCATORIA",
  texto: "Reunión de residentes el viernes a las 7 p. m. en el salón comunal.",
  url_adjunto: "/uploads/adjuntos/acta.pdf",
  fecha_evento: null,
  fecha_expiracion: "2099-12-31T00:00:00Z",
  created_at: "2026-12-10T15:00:00Z",
  editado: true,
  ...extra,
});

async function abrir(feed: unknown[] | "error", rol: 2 | 3 = 2) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "comunicados/feed")) {
      return feed === "error" ? { status: 500 } : { status: 200, data: feed };
    }
    return { status: 200, data: perfilDePrueba({ role_id: rol }) };
  });
  await renderRouter("./src/app", { initialUrl: "/comunicado?id=c-1" });
}

describe("Detalle de un comunicado", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    jest.mocked(WebBrowser.openBrowserAsync).mockClear();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("muestra el tipo, «Editado», el texto completo, cuándo se publicó y cuándo vence", async () => {
    await abrir([comunicado()]);

    expect(await screen.findByText(/Reunión de residentes el viernes/)).toBeOnTheScreen();
    expect(screen.getByText("Convocatoria")).toBeOnTheScreen();
    expect(screen.queryByText("Torres del Sol")).toBeNull();
    expect(screen.getByText("Vence")).toBeOnTheScreen();
    expect(screen.getByText("31 de dic")).toBeOnTheScreen();
    expect(screen.queryByText("Evento")).toBeNull();
    expect(screen.getByText("Editado")).toBeOnTheScreen();
    expect(screen.getByText(formatearFecha("2026-12-10T15:00:00Z"))).toBeOnTheScreen();
  });

  it("al Reciclador le muestra el conjunto, y en una convocatoria el día del evento", async () => {
    await abrir([comunicado({ fecha_evento: "2026-12-28" })], 3);

    expect(await screen.findByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByText("Evento")).toBeOnTheScreen();
    expect(screen.getByText("28 de dic")).toBeOnTheScreen();
  });

  it("«Ver adjunto» abre el archivo con el visor del teléfono", async () => {
    await abrir([comunicado()]);

    await userEvent.press(await screen.findByRole("button", { name: "Ver adjunto" }));

    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      urlDeArchivo("/uploads/adjuntos/acta.pdf"),
    );
  });

  it("una imagen adjunta se ve como miniatura y se abre en el visor, sin botón «Ver adjunto»", async () => {
    await abrir([comunicado({ url_adjunto: "/uploads/adjuntos/foto.png" })]);

    await userEvent.press(await screen.findByRole("button", { name: "Ampliar imagen" }));

    expect(await screen.findByLabelText("Imagen ampliada")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ver adjunto" })).toBeNull();
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
  });

  it.each([
    "/uploads/../secreto.pdf",
    "http://sitio.com/a.pdf",
    "javascript:alert(1)",
    "/uploads/%2e%2e/a",
  ])("no muestra «Ver adjunto» con una ruta no segura (%s)", async (ruta) => {
    await abrir([comunicado({ url_adjunto: ruta })]);
    await screen.findByText(/Reunión de residentes el viernes/);

    expect(screen.queryByRole("button", { name: "Ver adjunto" })).toBeNull();
  });

  it("sin adjunto ni edición no muestra «Ver adjunto» ni «Editado»", async () => {
    await abrir([comunicado({ url_adjunto: null, editado: false })]);
    await screen.findByText(/Reunión de residentes el viernes/);

    expect(screen.queryByRole("button", { name: "Ver adjunto" })).toBeNull();
    expect(screen.queryByText("Editado")).toBeNull();
  });

  it("un comunicado urgente lleva la palabra «Urgente», no solo el color", async () => {
    await abrir([comunicado({ tipo: "URGENTE" })]);

    expect(await screen.findByText("Urgente")).toBeOnTheScreen();
  });

  it("si el comunicado ya no está activo avisa que no está disponible", async () => {
    await abrir([comunicado({ id_comunicado: "otro" })]);

    expect(await screen.findByText("Este comunicado ya no está disponible")).toBeOnTheScreen();
  });

  it("si falla el servidor ofrece «Reintentar»", async () => {
    await abrir("error");

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir([comunicado()]);

    expect(await screen.findByText("Meeting/Event")).toBeOnTheScreen();
    expect(screen.getByText("Edited")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "View attachment" })).toBeOnTheScreen();
  });
});
