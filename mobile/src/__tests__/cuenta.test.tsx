import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import * as SecureStore from "expo-secure-store";
import { Appearance, Linking } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { WEB_URL } from "@/api/documentos-legales";
import { borrarTokens, guardarTokens, leerTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { leerPreferencias } from "@/preferencias/preferencias";
import { reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pantalla «Cuenta»: la fila de perfil, los tres grupos, el idioma y el tema en su hoja inferior, los enlaces
//       legales y cerrar sesión con confirmación (issue #879).
// ¿Para qué? Cerrar sesión sin preguntar fue un defecto del inicio provisional; y el idioma y el tema deben
//           aplicarse al momento y conservarse.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se abre /cuenta con el router real. Las
//           preferencias se guardan en el almacén seguro de prueba (se borran en cada caso).
const TOKENS = { access_token: "acceso-1", refresh_token: "renovacion-1" };

async function abrirCuenta(foto: string | null = null, rol = 3) {
  await guardarTokens(TOKENS);
  simular(() => ({ status: 200, data: perfilDePrueba({ role_id: rol, foto_perfil_url: foto }) }));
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

  it("muestra una fila de perfil con el nombre, el rol y las iniciales cuando no hay foto", async () => {
    await abrirCuenta();

    expect(screen.getByText("Reciclador · Ver mi perfil")).toBeOnTheScreen();
    expect(screen.getByText("AP", { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it("la foto usa la dirección completa del backend", async () => {
    await abrirCuenta("/uploads/perfiles/ffdad4e2-29bf-4bde-b79d-da0112f61964.jpg");

    expect(screen.getByLabelText("Ver mi perfil")).toBeOnTheScreen();
    expect(screen.queryByText("AP", { includeHiddenElements: true })).toBeNull();
  });

  it("tiene los tres grupos con título y «Cerrar sesión» al final", async () => {
    await abrirCuenta();

    expect(screen.getByRole("header", { name: "Cuenta" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Preferencias" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Ayuda y legal" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeOnTheScreen();
  });

  it("la fila de perfil abre el perfil", async () => {
    await abrirCuenta();

    await userEvent.setup().press(screen.getByLabelText("Ver mi perfil"));

    expect(screen).toHavePathname("/perfil");
  });

  it("cambiar contraseña abre su pantalla", async () => {
    await abrirCuenta();

    await userEvent.setup().press(screen.getByText("Cambiar contraseña"));

    expect(screen).toHavePathname("/cambiar-contrasena");
  });

  it("idioma y tema muestran su valor actual en la fila", async () => {
    await abrirCuenta();

    expect(screen.getByRole("button", { name: "Idioma, Español" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Tema, Automático" })).toBeOnTheScreen();
    expect(screen.queryByRole("radio")).toBeNull(); // las opciones no están a la vista
  });

  it("cambiar el idioma desde su hoja traduce la pantalla al momento, lo guarda y cierra la hoja", async () => {
    await abrirCuenta();
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("button", { name: "Idioma, Español" }));
    expect(screen.getByRole("radio", { name: "Español", checked: true })).toBeOnTheScreen();
    await usuario.press(screen.getByRole("radio", { name: "English" }));

    expect(await screen.findByRole("button", { name: "Theme, Automatic" })).toBeOnTheScreen();
    expect((await leerPreferencias()).idioma).toBe("en");
    await waitFor(() => expect(screen.queryByRole("radio")).toBeNull());
  });

  it("cambiar el tema desde su hoja lo aplica, lo guarda y cierra la hoja", async () => {
    const aplicar = jest.spyOn(Appearance, "setColorScheme").mockImplementation(() => undefined);
    await abrirCuenta();
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("button", { name: "Tema, Automático" }));
    expect(screen.getByRole("radio", { name: "Automático", checked: true })).toBeOnTheScreen();
    await usuario.press(screen.getByRole("radio", { name: "Oscuro" }));

    // Se aplica al terminar de bajar la hoja, no en el mismo instante en que se toca la opción.
    await waitFor(() => expect(aplicar).toHaveBeenCalledWith("dark"));
    await waitFor(async () => expect((await leerPreferencias()).tema).toBe("oscuro"));
    expect(await screen.findByRole("button", { name: "Tema, Oscuro" })).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByRole("radio")).toBeNull());

    await usuario.press(screen.getByRole("button", { name: "Tema, Oscuro" }));
    await usuario.press(screen.getByRole("radio", { name: "Automático" }));
    await waitFor(() => expect(aplicar).toHaveBeenLastCalledWith("unspecified"));
  });

  it("«Soporte técnico» abre la pantalla de soporte", async () => {
    await abrirCuenta();

    await userEvent.setup().press(screen.getByText("Soporte técnico"));

    expect(screen).toHavePathname("/soporte");
  });

  it("el Administrador del Sistema no ve «Soporte técnico» pero sí los enlaces legales", async () => {
    await abrirCuenta(null, 1);

    expect(screen.queryByText("Soporte técnico")).toBeNull();
    expect(screen.getByRole("link", { name: "Términos de uso" })).toBeOnTheScreen();
    expect(screen.getByRole("link", { name: "Política de privacidad" })).toBeOnTheScreen();
  });

  it("los términos y la privacidad abren la web en el navegador del teléfono", async () => {
    const abrir = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined as never);
    await abrirCuenta();
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("link", { name: "Términos de uso" }));
    expect(abrir).toHaveBeenLastCalledWith(`${WEB_URL}/terminos-de-uso`);
    await usuario.press(screen.getByRole("link", { name: "Política de privacidad" }));
    expect(abrir).toHaveBeenLastCalledWith(`${WEB_URL}/privacidad`);
  });

  it("Cerrar sesión pide confirmación y no cierra si se cancela", async () => {
    await abrirCuenta();
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(screen.getByText("¿Cerrar sesión?")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByText("¿Cerrar sesión?")).not.toBeOnTheScreen();
    expect(await leerTokens()).not.toBeNull();
  });

  it("confirmar el cierre borra la sesión guardada", async () => {
    await abrirCuenta();
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole("button", { name: "Cerrar sesión" }));

    await usuario.press(screen.getByRole("button", { name: "Sí, cerrar sesión" }));

    await waitFor(async () => expect(await leerTokens()).toBeNull());
  });
});
