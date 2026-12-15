import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de «Invitar reciclador»: el campo de correo, su validación, el envío y los errores del servidor.
// ¿Para qué? Una invitación mal enviada (correo sin validar o error sin explicar) deja al administrador sin saber si la persona la
//           recibió; y el formulario no debe perder lo escrito si el servidor rechaza.
// ¿Impacto? Se entra desde el botón de la pestaña «Recicladores» con una sesión guardada y el backend simulado.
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

let respuestaInvitar: { status: number; data?: unknown } = {
  status: 201,
  data: { id: "i-1", estado: "PENDIENTE", message: "ok" },
};
let invitaciones: unknown[] = [];

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "post" && esRuta(config, "reciclador-conjunto/invitar")) {
      if (respuestaInvitar.status === 201) {
        invitaciones = [
          {
            id: "i-1",
            nombre_reciclador: "Luis",
            apellidos_reciclador: "Pérez",
            correo_reciclador: "luis@correo.co",
            nombre_conjunto: "Torres del Sol",
            estado: "PENDIENTE",
            created_at: null,
          },
        ];
      }
      return respuestaInvitar;
    }
    if (esRuta(config, "/autorizados")) return { status: 200, data: [] };
    if (esRuta(config, "/invitaciones")) return { status: 200, data: invitaciones };
    if (esRuta(config, "no-leidas-por-conjunto")) return { status: 200, data: [] };
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [CONJUNTO] };
    if (esRuta(config, "mis-notificaciones")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto" });
  await screen.findByText("Torres del Sol");
  const usuario = userEvent.setup();
  await usuario.press(screen.getByRole("tab", { name: /^Recicladores/ }));
  await usuario.press(await screen.findByRole("button", { name: "+ Invitar reciclador" }));
  await screen.findByLabelText("Correo electrónico");
  return usuario;
}

describe("Invitar reciclador", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    invitaciones = [];
    respuestaInvitar = { status: 201, data: { id: "i-1", estado: "PENDIENTE", message: "ok" } };
  });

  it("invita con el correo sin espacios, vuelve y muestra la invitación pendiente", async () => {
    const usuario = await abrir();

    await usuario.type(screen.getByLabelText("Correo electrónico"), "  luis@correo.co  ");
    await usuario.press(screen.getByRole("button", { name: "Invitar" }));

    const envio = llamadas.find((c) => c.method === "post" && String(c.url).endsWith("/invitar"));
    expect(JSON.parse(String(envio?.data))).toEqual({
      correo_reciclador: "luis@correo.co",
      id_conjunto_residencial: "c-a",
    });
    expect(await screen.findByLabelText("Luis Pérez. luis@correo.co. Pendiente")).toBeOnTheScreen();
    // ¿Qué? Además de la fila pendiente, la lista dice con un aviso visible que la invitación salió (issue #826).
    expect(
      screen.getByText("Invitación enviada. Cuando la acepte, podrá auditar este conjunto."),
    ).toBeOnTheScreen();
  });

  it("sin correo o con uno mal escrito, lo explica y no envía nada", async () => {
    const usuario = await abrir();

    await usuario.press(screen.getByRole("button", { name: "Invitar" }));
    expect(await screen.findByText("Escribe el correo del reciclador.")).toBeOnTheScreen();

    await usuario.type(screen.getByLabelText("Correo electrónico"), "no-es-correo");
    expect(await screen.findByText("El formato del correo no es válido.")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Invitar" }));

    expect(llamadas.some((c) => c.method === "post")).toBe(false);
  });

  it("si el servidor rechaza, muestra el motivo y conserva el correo", async () => {
    respuestaInvitar = { status: 400, data: { detail: "Ese correo no es de un reciclador." } };
    const usuario = await abrir();

    await usuario.type(screen.getByLabelText("Correo electrónico"), "ana@correo.co");
    await usuario.press(screen.getByRole("button", { name: "Invitar" }));

    expect(await screen.findByText("Ese correo no es de un reciclador.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Correo electrónico")).toHaveDisplayValue("ana@correo.co");
  });

  it("si falla sin detalle, usa el mensaje por defecto", async () => {
    respuestaInvitar = { status: 500 };
    const usuario = await abrir();

    await usuario.type(screen.getByLabelText("Correo electrónico"), "ana@correo.co");
    await usuario.press(screen.getByRole("button", { name: "Invitar" }));

    expect(
      await screen.findByText("No se pudo enviar la invitación. Verifica el correo."),
    ).toBeOnTheScreen();
  });

  it("Cancelar vuelve sin enviar", async () => {
    const usuario = await abrir();

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(screen.getByText("Autorizados")).toBeOnTheScreen());
    expect(llamadas.some((c) => c.method === "post")).toBe(false);
  });
});
