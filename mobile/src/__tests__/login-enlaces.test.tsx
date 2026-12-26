import "@testing-library/react-native/matchers";

import { act, screen, userEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas de los enlaces del login: «¿Olvidaste tu contraseña?» y «¿No tienes cuenta? Regístrate», y de que sea solo el formulario.
// ¿Para qué? Que las dos pantallas nuevas se alcancen desde el login SIN sesión, con el router real sobre src/app, y que se
//           pueda volver. Si alguien las dejara fuera del grupo «sin sesión» de _layout.tsx, estas pruebas fallarían.
// ¿Impacto? No hay tokens guardados, así que la app abre el login. El idioma se fija en español para leer los textos.
async function abrirLogin() {
  await borrarTokens();
  simular(() => ({ status: 200, data: [] }));
  await renderRouter("./src/app", { initialUrl: "/login" });
  await screen.findByRole("button", { name: "Iniciar sesión" });
  return userEvent.setup();
}

describe("enlaces del login", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });
  beforeEach(() => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
  });

  it("tiene título propio, sin logo ni enlaces legales", async () => {
    await abrirLogin();
    expect(screen.getByRole("header", { name: "Inicia sesión" })).toBeTruthy();
    expect(screen.queryByLabelText("VerdeApp")).toBeNull();
    expect(screen.queryByText("Ingresa a VerdeApp")).toBeNull();
    expect(screen.queryByText("Gestiona el reciclaje y los reportes de tu comunidad.")).toBeNull();
    expect(screen.queryByRole("link", { name: "Términos de uso" })).toBeNull();
  });

  it("«¿Olvidaste tu contraseña?» abre la pantalla de recuperación", async () => {
    const usuario = await abrirLogin();
    await usuario.press(screen.getByRole("link", { name: "¿Olvidaste tu contraseña?" }));
    expect(await screen.findByRole("button", { name: "Enviar enlace" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Iniciar sesión" })).toBeNull();
  });

  it("tras pedir el enlace, «Volver a iniciar sesión» regresa al login", async () => {
    const usuario = await abrirLogin();
    await usuario.press(screen.getByRole("link", { name: "¿Olvidaste tu contraseña?" }));
    await usuario.type(await screen.findByLabelText("Correo electrónico"), "ana@correo.com");
    await usuario.press(screen.getByRole("button", { name: "Enviar enlace" }));
    await usuario.press(await screen.findByRole("button", { name: "Volver a iniciar sesión" }));

    expect(await screen.findByRole("button", { name: "Iniciar sesión" })).toBeTruthy();
    expect(screen).toHavePathname("/login");
  });

  it("«Regístrate» abre el registro, que empieza pidiendo el rol", async () => {
    const usuario = await abrirLogin();
    await usuario.press(screen.getByRole("link", { name: "Regístrate" }));
    expect(await screen.findByText("Elige tu rol para mostrarte lo que necesitas")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Residente/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Reciclador/ })).toBeTruthy();
  });

  it("el error de un intento fallido se borra al ir a «Regístrate» y volver", async () => {
    const usuario = await abrirLogin();
    simular((config) =>
      esRuta(config, "/auth/login") ? { status: 401 } : { status: 200, data: [] },
    );
    await usuario.type(screen.getByLabelText("Correo electrónico"), "ana@correo.com");
    await usuario.type(screen.getByLabelText("Contraseña"), "mala");
    await usuario.press(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(await screen.findByText(/Credenciales incorrectas/)).toBeTruthy();

    await usuario.press(screen.getByRole("link", { name: "Regístrate" }));
    await act(async () => router.back());
    expect(screen).toHavePathname("/login");
    expect(screen.queryByText(/Credenciales incorrectas/)).toBeNull();
  });

  it("escribir en un campo borra el error del intento anterior", async () => {
    const usuario = await abrirLogin();
    simular((config) =>
      esRuta(config, "/auth/login") ? { status: 401 } : { status: 200, data: [] },
    );
    await usuario.type(screen.getByLabelText("Correo electrónico"), "ana@correo.com");
    await usuario.type(screen.getByLabelText("Contraseña"), "mala");
    await usuario.press(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(await screen.findByText(/Credenciales incorrectas/)).toBeTruthy();

    await usuario.type(screen.getByLabelText("Contraseña"), "x");
    expect(screen.queryByText(/Credenciales incorrectas/)).toBeNull();
  });
});
