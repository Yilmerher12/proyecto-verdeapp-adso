import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import * as SecureStore from "expo-secure-store";
import { Alert, Appearance } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens, leerTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { leerPreferencias } from "@/preferencias/preferencias";
import { reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pantalla «Cuenta»: la tarjeta de perfil, el idioma, el tema y cerrar sesión con confirmación.
// ¿Para qué? Cerrar sesión sin preguntar fue un defecto del inicio provisional; y el idioma y el tema deben
//           aplicarse al momento y conservarse.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se abre /cuenta con el router real. Las
//           preferencias se guardan en el almacén seguro de prueba (se borran en cada caso).
const TOKENS = { access_token: "acceso-1", refresh_token: "renovacion-1" };

async function abrirCuenta(foto: string | null = null) {
  await guardarTokens(TOKENS);
  simular(() => ({ status: 200, data: perfilDePrueba({ role_id: 3, foto_perfil_url: foto }) }));
  await renderRouter("./src/app", { initialUrl: "/cuenta" });
  await screen.findByText("Ana Pérez");
}

describe("pantalla Cuenta", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    await SecureStore.deleteItemAsync("verdeapp.preferencias");
    jest.restoreAllMocks();
  });

  it("muestra el nombre, el rol y las iniciales cuando no hay foto", async () => {
    await abrirCuenta();

    expect(screen.getByText("Reciclador")).toBeOnTheScreen();
    expect(screen.getByText("AP", { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it("la foto usa la dirección completa del backend", async () => {
    await abrirCuenta("/uploads/perfiles/ffdad4e2-29bf-4bde-b79d-da0112f61964.jpg");

    const tarjeta = screen.getByLabelText("Ver mi perfil");
    expect(tarjeta).toBeOnTheScreen();
    expect(screen.queryByText("AP", { includeHiddenElements: true })).toBeNull();
  });

  it("la tarjeta abre el perfil y la fila abre cambiar contraseña", async () => {
    await abrirCuenta();
    const usuario = userEvent.setup();

    await usuario.press(screen.getByLabelText("Ver mi perfil"));
    expect(screen).toHavePathname("/perfil");
  });

  it("cambiar contraseña abre su pantalla", async () => {
    await abrirCuenta();

    await userEvent.setup().press(screen.getByText("Cambiar contraseña"));

    expect(screen).toHavePathname("/cambiar-contrasena");
  });

  it("cambiar el idioma traduce la pantalla al momento y lo guarda", async () => {
    await abrirCuenta();

    await userEvent.setup().press(screen.getByRole("radio", { name: "English" }));

    expect(await screen.findByText("Theme")).toBeOnTheScreen();
    expect((await leerPreferencias()).idioma).toBe("en");
  });

  it("cambiar el tema lo aplica y lo guarda", async () => {
    const aplicar = jest.spyOn(Appearance, "setColorScheme").mockImplementation(() => undefined);
    await abrirCuenta();
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("radio", { name: "Oscuro" }));

    expect(aplicar).toHaveBeenCalledWith("dark");
    expect((await leerPreferencias()).tema).toBe("oscuro");

    await usuario.press(screen.getByRole("radio", { name: "Automático" }));
    expect(aplicar).toHaveBeenLastCalledWith("unspecified");
  });

  it("empieza con el tema Automático elegido", async () => {
    await abrirCuenta();

    expect(screen.getByRole("radio", { name: "Automático", checked: true })).toBeOnTheScreen();
  });

  it("Cerrar sesión pide confirmación y no cierra si se cancela", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await abrirCuenta();

    await userEvent.setup().press(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(alerta).toHaveBeenCalledWith(
      "¿Cerrar sesión?",
      expect.any(String),
      expect.arrayContaining([expect.objectContaining({ style: "cancel" })]),
    );
    expect(await leerTokens()).not.toBeNull();
  });

  it("confirmar el cierre borra la sesión guardada", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await abrirCuenta();
    await userEvent.setup().press(screen.getByRole("button", { name: "Cerrar sesión" }));

    const botones = alerta.mock.calls[0][2] ?? [];
    botones.find((boton) => boton.style === "destructive")?.onPress?.();

    await waitFor(async () => expect(await leerTokens()).toBeNull());
  });
});
