import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { avisarCambioDeComunicados } from "@/comunicados/admin";
import i18n from "@/i18n";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la lista «Comunicados» del Administrador de Conjunto: pestañas Vigentes y Vencidos, tarjetas con sus fechas,
//       estados vacío y de error, y que la lista se renueve cuando el formulario o el detalle avisan de un cambio.
// ¿Para qué? Es donde el administrador ve lo que publicó; una tarjeta que dice «Expira» cuando ya venció, o una lista que no se
//           actualiza al publicar, lo deja sin saber si su aviso salió.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado; las peticiones se anotan para revisar la vigencia y el offset.
function comunicado(n: number, extra: Record<string, unknown> = {}) {
  return {
    id_comunicado: `c-${n}`,
    id_conjunto_residencial: "c-a",
    nombre_conjunto: "Torres del Sol",
    destinatarios: "AMBOS",
    tipo: "INFORMATIVO",
    texto: `Texto del comunicado ${n}`,
    url_adjunto: null,
    fecha_evento: null,
    fecha_expiracion: "2999-12-31T23:59:59Z",
    created_at: "2026-12-02T15:00:00Z",
    editado: false,
    ...extra,
  };
}

let vigentes: ReturnType<typeof comunicado>[] = [];
let vencidos: ReturnType<typeof comunicado>[] = [];
let respuesta: "ok" | "error" | "sin-conexion" = "ok";
let pedidos: { vigencia?: string; limit?: number; offset?: number }[] = [];

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "comunicados/mis-comunicados")) {
      if (respuesta === "sin-conexion") return "sin-conexion";
      if (respuesta === "error") return { status: 500, data: { detail: "falló" } };
      const params = (config.params ?? {}) as {
        vigencia?: string;
        limit?: number;
        offset?: number;
      };
      pedidos.push(params);
      const lista = params.vigencia === "VENCIDOS" ? vencidos : vigentes;
      const { limit = 20, offset = 0 } = params;
      return {
        status: 200,
        data: { items: lista.slice(offset, offset + limit), total: lista.length },
      };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto/comunicados" });
}

describe("Comunicados del administrador · lista", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    vigentes = [comunicado(1), comunicado(2, { tipo: "URGENTE", destinatarios: "RESIDENTES" })];
    vencidos = [comunicado(3, { fecha_expiracion: "2026-11-30T23:59:59Z" })];
    respuesta = "ok";
    pedidos = [];
  });

  it("muestra los vigentes con tipo, vencimiento, destinatarios y conjunto", async () => {
    await abrir();

    expect(await screen.findByText("Texto del comunicado 1")).toBeOnTheScreen();
    expect(screen.getByText("Texto del comunicado 2")).toBeOnTheScreen();
    expect(screen.getByText("Urgente")).toBeOnTheScreen();
    expect(screen.getByText("Residentes · Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByText("Ambos · Torres del Sol")).toBeOnTheScreen();
    expect(screen.getAllByText(/Vence el 31 de dic/)).toHaveLength(2);
    expect(screen.queryByText(/Creado el/)).not.toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Vigentes" })).toBeSelected();
    expect(pedidos[0]).toMatchObject({ vigencia: "VIGENTES", limit: 20, offset: 0 });
  });

  it("«Vencidos» pide los vencidos y dice «Venció el»", async () => {
    await abrir();
    const usuario = userEvent.setup();
    await screen.findByText("Texto del comunicado 1");

    await usuario.press(screen.getByRole("tab", { name: "Vencidos" }));

    expect(await screen.findByText("Texto del comunicado 3")).toBeOnTheScreen();
    expect(screen.queryByText("Texto del comunicado 1")).not.toBeOnTheScreen();
    expect(screen.getByText(/Venció el 30 de nov/)).toBeOnTheScreen();
    expect(pedidos.at(-1)).toMatchObject({ vigencia: "VENCIDOS" });
  });

  it("la tarjeta de una Convocatoria no repite la fecha del evento", async () => {
    vigentes = [comunicado(1, { tipo: "CONVOCATORIA", fecha_evento: "2026-12-12" })];
    await abrir();

    expect(await screen.findByText("Convocatoria")).toBeOnTheScreen();
    expect(screen.queryByText(/Evento/)).not.toBeOnTheScreen();
  });

  it("sin vigentes ni vencidos, lo explica en cada pestaña", async () => {
    vigentes = [];
    vencidos = [];
    await abrir();
    const usuario = userEvent.setup();

    expect(await screen.findByText(/Todavía no tienes comunicados vigentes/)).toBeOnTheScreen();
    await usuario.press(screen.getByRole("tab", { name: "Vencidos" }));
    expect(await screen.findByText("Todavía no tienes comunicados vencidos.")).toBeOnTheScreen();
  });

  it("si el servidor falla, ofrece «Reintentar»", async () => {
    respuesta = "error";
    await abrir();
    const usuario = userEvent.setup();

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();

    respuesta = "ok";
    await usuario.press(screen.getByText("Reintentar"));
    expect(await screen.findByText("Texto del comunicado 1")).toBeOnTheScreen();
  });

  it("sin conexión, ofrece «Reintentar»", async () => {
    respuesta = "sin-conexion";
    await abrir();

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
  });

  it("cuando algo cambia, vuelve a pedir desde el principio y muestra el aviso", async () => {
    await abrir();
    await screen.findByText("Texto del comunicado 1");
    const antes = pedidos.length;

    vigentes = [comunicado(9), ...vigentes];
    await act(async () => avisarCambioDeComunicados("Comunicado publicado."));

    expect(await screen.findByText("Comunicado publicado.")).toBeOnTheScreen();
    expect(await screen.findByText("Texto del comunicado 9")).toBeOnTheScreen();
    await waitFor(() => expect(pedidos.length).toBeGreaterThan(antes));
    expect(pedidos.at(-1)).toMatchObject({ offset: 0 });
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    vigentes = [comunicado(1, { destinatarios: "RECICLADORES" })];
    await abrir();

    expect(await screen.findByText("Recyclers · Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Active" })).toBeOnTheScreen();
  });
});
