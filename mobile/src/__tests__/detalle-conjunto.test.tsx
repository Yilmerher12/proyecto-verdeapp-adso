import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { renderRouter } from "expo-router/testing-library";
import { Alert } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn().mockResolvedValue(true) }));

// ¿Qué? Pruebas del detalle de un conjunto (pestaña «Resumen»): la cobertura con su barra, el código de acceso con «Copiar» y
//       «Regenerar» (con su confirmación), y las pestañas con el contador de avisos.
// ¿Para qué? Es lo que el administrador comparte con los residentes: copiar mal el código, o regenerarlo sin querer, deja gente sin
//           poder registrarse.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado. El código nuevo se simula cambiando la respuesta de la lista.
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
let respuestaRegenerar: { status: number; data?: unknown } = {
  status: 200,
  data: { codigo_acceso: "NUEVO99" },
};
let sinLeer: unknown[] = [];

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "post" && esRuta(config, "regenerar-codigo-acceso")) {
      if (respuestaRegenerar.status === 200) conjunto = { ...conjunto, codigo_acceso: "NUEVO99" };
      return respuestaRegenerar;
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [conjunto] };
    if (esRuta(config, "/autorizados") || esRuta(config, "/invitaciones")) {
      return { status: 200, data: [] };
    }
    if (esRuta(config, "no-leidas-por-conjunto")) return { status: 200, data: sinLeer };
    if (esRuta(config, "mis-notificaciones")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto" });
  await screen.findByText("Torres del Sol");
}

// ¿Qué? Toca el botón de la confirmación nativa (`Alert.alert`) con ese texto.
async function responderAlerta(alerta: jest.SpyInstance, texto: string) {
  const botones = (alerta.mock.calls.at(-1)?.[2] ?? []) as {
    text?: string;
    onPress?: () => void;
  }[];
  await act(async () => botones.find((b) => b.text === texto)?.onPress?.());
}

describe("Detalle del conjunto · Resumen", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    conjunto = CONJUNTO;
    respuestaRegenerar = { status: 200, data: { codigo_acceso: "NUEVO99" } };
    sinLeer = [];
  });

  it("muestra la cobertura: registrados, total, barra, faltan y residentes", async () => {
    await abrir();

    expect(screen.getByText("Apartamentos registrados en VerdeApp")).toBeOnTheScreen();
    expect(screen.getByText("58")).toBeOnTheScreen();
    expect(screen.getByText("de 100 apartamentos")).toBeOnTheScreen();
    expect(screen.getByLabelText("58 de 100 apartamentos registrados")).toBeOnTheScreen();
    expect(screen.getByText("42")).toBeOnTheScreen();
    expect(screen.getByText("apartamentos por registrar")).toBeOnTheScreen();
    expect(screen.getByText("70")).toBeOnTheScreen();
    expect(screen.getByText("residentes con cuenta")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Un apartamento cuenta como registrado si tiene al menos un residente con cuenta.",
      ),
    ).toBeOnTheScreen();
  });

  it("sin total definido no hay barra ni «faltan», y explica cómo definirlo", async () => {
    conjunto = { ...CONJUNTO, total_apartamentos: null, apartamentos_registrados: 12 };
    await abrir();

    expect(screen.getByText("apartamentos ya tienen residentes")).toBeOnTheScreen();
    expect(screen.queryByText("apartamentos por registrar")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.getByText(/Define los apartamentos del conjunto/)).toBeOnTheScreen();
  });

  it("muestra el código de acceso y «Copiar» lo manda al portapapeles y avisa", async () => {
    await abrir();
    const usuario = userEvent.setup();

    expect(screen.getByText("K7M2QX")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Copiar código de acceso" }));

    expect(Clipboard.setStringAsync).toHaveBeenCalledWith("K7M2QX");
    expect(await screen.findByText("Copiado")).toBeOnTheScreen();
    expect(screen.getByText("Código copiado")).toBeOnTheScreen();
  });

  it("«Regenerar» pide confirmación y, si se cancela, no hace nada", async () => {
    await abrir();
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("button", { name: "Regenerar" }));

    expect(alerta).toHaveBeenCalledWith(
      "¿Regenerar el código de acceso?",
      expect.stringContaining("dejará de funcionar de inmediato"),
      expect.any(Array),
    );
    await responderAlerta(alerta, "Cancelar");
    expect(llamadas.filter((c) => c.method === "post" && esRuta(c, "regenerar"))).toHaveLength(0);
    expect(screen.getByText("K7M2QX")).toBeOnTheScreen();
    alerta.mockRestore();
  });

  it("al confirmar, regenera y muestra el código nuevo", async () => {
    await abrir();
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole("button", { name: "Regenerar" }));

    await responderAlerta(alerta, "Sí, regenerar");

    expect(await screen.findByText("NUEVO99")).toBeOnTheScreen();
    expect(screen.queryByText("K7M2QX")).toBeNull();
    const envios = llamadas.filter((c) => c.method === "post" && esRuta(c, "regenerar"));
    expect(envios).toHaveLength(1);
    expect(envios[0].url).toContain("/c-a/regenerar-codigo-acceso");
    alerta.mockRestore();
  });

  it("si regenerar falla, dice el motivo y conserva el código", async () => {
    respuestaRegenerar = { status: 400, data: { detail: "No puedes regenerar el código ahora." } };
    await abrir();
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole("button", { name: "Regenerar" }));

    await responderAlerta(alerta, "Sí, regenerar");

    expect(await screen.findByText("No puedes regenerar el código ahora.")).toBeOnTheScreen();
    expect(screen.getByText("K7M2QX")).toBeOnTheScreen();
    alerta.mockRestore();
  });

  it("con un error sin motivo usa el mensaje de siempre", async () => {
    respuestaRegenerar = { status: 500 };
    await abrir();
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole("button", { name: "Regenerar" }));

    await responderAlerta(alerta, "Sí, regenerar");

    expect(
      await screen.findByText("No se pudo regenerar el código. Intenta de nuevo."),
    ).toBeOnTheScreen();
    alerta.mockRestore();
  });

  it("las pestañas muestran los avisos nuevos y cambian el contenido", async () => {
    sinLeer = [{ id_conjunto_residencial: "c-a", count: 3 }];
    await abrir();
    const usuario = userEvent.setup();

    expect(screen.getByRole("tab", { name: "Avisos (3)" })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Resumen" })).toBeSelected();

    await usuario.press(screen.getByRole("tab", { name: "Recicladores" }));

    expect(await screen.findByText("Autorizados")).toBeOnTheScreen();
    expect(screen.queryByText("K7M2QX")).toBeNull();
    await usuario.press(screen.getByRole("tab", { name: "Resumen" }));
    await waitFor(() => expect(screen.getByText("K7M2QX")).toBeOnTheScreen());
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir();

    expect(screen.getByText("Apartments registered on VerdeApp")).toBeOnTheScreen();
    expect(screen.getByText("Access code")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Copy access code" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Regenerate" })).toBeOnTheScreen();
  });
});
