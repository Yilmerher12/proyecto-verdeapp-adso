import "@testing-library/react-native/matchers";

import { screen, userEvent } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { renderRouter } from "expo-router/testing-library";
import { Linking } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn().mockResolvedValue(true) }));

// ¿Qué? Pruebas de «Solicitar otro conjunto»: se llega desde el Inicio, explica qué se necesita, copia el correo y abre la app de correo con el
//       asunto escrito (o avisa si no hay una).
// ¿Para qué? Es el único camino para pedir otro conjunto; si el botón no abre el correo o no se llega a la pantalla, la persona no
//           sabe cómo seguir.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado. `Linking` y el portapapeles se simulan.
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

let abrirEnlace: jest.SpyInstance;

async function abrir(conjuntos: unknown[] = [CONJUNTO]) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "no-leidas-por-conjunto")) return { status: 200, data: [] };
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: conjuntos };
    if (esRuta(config, "mis-notificaciones")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto" });
}

describe("Solicitar otro conjunto", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    abrirEnlace = jest.spyOn(Linking, "openURL").mockResolvedValue();
  });

  afterEach(() => abrirEnlace.mockRestore());

  it("se llega desde el Inicio, también con un solo conjunto, y explica los pasos", async () => {
    await abrir();
    await screen.findByText("Torres del Sol");
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("button", { name: "Solicitar otro conjunto" }));

    expect(await screen.findByText("Prepara dos documentos")).toBeOnTheScreen();
    expect(screen.getByText("administradorverdeapp@gmail.com")).toBeOnTheScreen();
    expect(screen.getByText("Envía el correo")).toBeOnTheScreen();
    expect(screen.getByText("Recibe la confirmación")).toBeOnTheScreen();
    expect(screen.getByText("Certificado de Representación Legal")).toBeOnTheScreen();
    expect(screen.getByText("Copia de tu cédula")).toBeOnTheScreen();
    expect(screen.getByText(/nunca se suben a VerdeApp/)).toBeOnTheScreen();
  });

  it("sin conjuntos asignados no ofrece el botón (la pantalla ya dice que hable con el equipo)", async () => {
    await abrir([]);

    expect(await screen.findByText(/equipo de VerdeApp/i)).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Solicitar otro conjunto" })).toBeNull();
  });

  it("el botón abre el correo con el asunto «Otro conjunto» ya escrito", async () => {
    await abrir();
    await screen.findByText("Torres del Sol");
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole("button", { name: "Solicitar otro conjunto" }));

    await usuario.press(
      await screen.findByRole("button", { name: "Escribir al equipo de VerdeApp" }),
    );

    expect(abrirEnlace).toHaveBeenCalledTimes(1);
    const enlace = String(abrirEnlace.mock.calls[0][0]);
    expect(enlace.startsWith("mailto:administradorverdeapp@gmail.com?subject=")).toBe(true);
    expect(decodeURIComponent(enlace)).toContain("subject=Otro conjunto");
    expect(decodeURIComponent(enlace)).toContain("Nombre del conjunto que quiero administrar:");
  });

  it("si no hay app de correo, lo dice", async () => {
    abrirEnlace.mockRejectedValue(new Error("sin app"));
    await abrir();
    await screen.findByText("Torres del Sol");
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole("button", { name: "Solicitar otro conjunto" }));

    await usuario.press(
      await screen.findByRole("button", { name: "Escribir al equipo de VerdeApp" }),
    );

    expect(await screen.findByText(/No se encontró una app de correo/)).toBeOnTheScreen();
  });

  it("«Copiar correo» deja la dirección en el portapapeles", async () => {
    await abrir();
    await screen.findByText("Torres del Sol");
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole("button", { name: "Solicitar otro conjunto" }));

    await usuario.press(await screen.findByRole("button", { name: "Copiar correo" }));

    expect(Clipboard.setStringAsync).toHaveBeenCalledWith("administradorverdeapp@gmail.com");
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir();
    await screen.findByText("Torres del Sol");
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("button", { name: "Request another complex" }));

    expect(await screen.findByText("Prepare two documents")).toBeOnTheScreen();
  });
});
