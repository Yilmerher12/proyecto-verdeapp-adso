import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { AccessibilityInfo } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de «Dejar de administrar este conjunto»: el botón apartado al final de «Resumen», la ventana con el motivo opcional, el
//       envío, el aviso de «Solicitud pendiente» y los errores.
// ¿Para qué? Es una acción delicada (RQF-016): debe pedir confirmación siempre, no perder el motivo si falla y no mostrarse dos veces.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado; el servidor marca la solicitud como pendiente al recibirla.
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

let conjunto: Record<string, unknown> = CONJUNTO;
let respuestaPost: { status: number; data?: unknown } = { status: 201, data: {} };

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "post" && esRuta(config, "solicitar-desvinculacion")) {
      if (respuestaPost.status === 201) conjunto = { ...conjunto, tiene_solicitud_pendiente: true };
      return respuestaPost;
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [conjunto] };
    if (esRuta(config, "no-leidas-por-conjunto")) return { status: 200, data: [] };
    if (esRuta(config, "mis-notificaciones")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto" });
  await screen.findByText("Torres del Sol");
}

const envios = () =>
  llamadas.filter((c) => c.method === "post" && esRuta(c, "solicitar-desvinculacion"));

async function abrirVentana() {
  await abrir();
  const usuario = userEvent.setup();
  await usuario.press(screen.getByRole("button", { name: "Dejar de administrar este conjunto" }));
  await screen.findByLabelText("Motivo (opcional)");
  return usuario;
}

describe("Dejar de administrar este conjunto", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.restoreAllMocks();
    conjunto = CONJUNTO;
    respuestaPost = { status: 201, data: {} };
  });

  it("al final de «Resumen» hay una sección apartada con el botón y su aclaración", async () => {
    await abrir();

    expect(screen.getByText("Tu rol como administrador")).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Dejar de administrar este conjunto" }),
    ).toBeOnTheScreen();
    expect(screen.getByText(/Esto envía una solicitud al equipo de VerdeApp/)).toBeOnTheScreen();
  });

  it("el botón abre la ventana con el motivo opcional y no envía nada todavía", async () => {
    await abrirVentana();

    expect(screen.getByRole("button", { name: "Enviar solicitud" })).toBeOnTheScreen();
    expect(screen.getByPlaceholderText("Ej: Fin de contrato")).toBeOnTheScreen();
    expect(screen.getByText("0/1000 caracteres")).toBeOnTheScreen();
    expect(envios()).toHaveLength(0);
  });

  it("«Cancelar» cierra la ventana sin enviar", async () => {
    const usuario = await abrirVentana();

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(screen.queryByLabelText("Motivo (opcional)")).toBeNull());
    expect(envios()).toHaveLength(0);
  });

  it("envía el motivo, avisa y deja el aviso de «Solicitud pendiente» en lugar del botón", async () => {
    const aviso = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    const usuario = await abrirVentana();

    await usuario.type(screen.getByLabelText("Motivo (opcional)"), "Fin de contrato");
    await usuario.press(screen.getByRole("button", { name: "Enviar solicitud" }));

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(envios()[0].url).toContain("/c-a/solicitar-desvinculacion");
    expect(JSON.parse(envios()[0].data as string)).toEqual({ motivo: "Fin de contrato" });
    expect(await screen.findByText("Solicitud de desvinculación pendiente")).toBeOnTheScreen();
    expect(aviso).toHaveBeenCalledWith(
      "Solicitud de desvinculación enviada. Un Administrador del Sistema la revisará.",
    );
    expect(screen.queryByRole("button", { name: "Dejar de administrar este conjunto" })).toBeNull();
    expect(screen.queryByLabelText("Motivo (opcional)")).toBeNull();
  });

  it("sin motivo manda null", async () => {
    const usuario = await abrirVentana();

    await usuario.press(screen.getByRole("button", { name: "Enviar solicitud" }));

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(JSON.parse(envios()[0].data as string)).toEqual({ motivo: null });
  });

  it("con una solicitud ya pendiente muestra el aviso y no el botón", async () => {
    conjunto = { ...CONJUNTO, tiene_solicitud_pendiente: true };
    await abrir();

    expect(screen.getByText("Solicitud de desvinculación pendiente")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Dejar de administrar este conjunto" })).toBeNull();
  });

  it("si el servidor rechaza, dice el motivo en la ventana y conserva lo escrito", async () => {
    respuestaPost = { status: 400, data: { detail: "Ya tienes una solicitud pendiente." } };
    const usuario = await abrirVentana();
    await usuario.type(screen.getByLabelText("Motivo (opcional)"), "Cambio de ciudad");

    await usuario.press(screen.getByRole("button", { name: "Enviar solicitud" }));

    expect(await screen.findByText("Ya tienes una solicitud pendiente.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Motivo (opcional)").props.value).toBe("Cambio de ciudad");
    expect(screen.getByRole("button", { name: "Enviar solicitud" })).toBeOnTheScreen();
  });

  it("con un error sin motivo usa el mensaje de siempre", async () => {
    respuestaPost = { status: 500 };
    const usuario = await abrirVentana();

    await usuario.press(screen.getByRole("button", { name: "Enviar solicitud" }));

    expect(
      await screen.findByText("No se pudo enviar la solicitud. Intenta de nuevo."),
    ).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir();

    expect(screen.getByText("Your role as administrator")).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Stop administering this building" }),
    ).toBeOnTheScreen();
  });
});
