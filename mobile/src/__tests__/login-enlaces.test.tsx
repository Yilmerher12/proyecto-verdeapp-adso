import "@testing-library/react-native/matchers";

import { screen, userEvent } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas de los enlaces del login: «¿Olvidaste tu contraseña?» y «¿No tienes cuenta? Regístrate», y de la marca.
// ¿Para qué? Que las dos pantallas nuevas se alcancen desde el login SIN sesión, con el router real sobre src/app, y que se
//           pueda volver. Si alguien las dejara fuera del grupo «sin sesión» de _layout.tsx, estas pruebas fallarían.
// ¿Impacto? No hay tokens guardados, así que la app abre el login. El idioma se fija en español para leer los textos.
async function abrirLogin() {
  await borrarTokens();
  simular(() => ({ status: 200, data: [] }));
  await renderRouter("./src/app", { initialUrl: "/" });
  await screen.findByRole("button", { name: "Iniciar Sesión" });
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

  it("muestra la marca de VerdeApp", async () => {
    await abrirLogin();
    expect(screen.getByLabelText("VerdeApp")).toBeTruthy();
  });

  it("«¿Olvidaste tu contraseña?» abre la pantalla de recuperación", async () => {
    const usuario = await abrirLogin();
    await usuario.press(screen.getByRole("link", { name: "¿Olvidaste tu contraseña?" }));
    expect(await screen.findByRole("button", { name: "Enviar enlace" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Iniciar Sesión" })).toBeNull();
  });

  it("«Regístrate» abre el registro, que empieza pidiendo el rol", async () => {
    const usuario = await abrirLogin();
    await usuario.press(screen.getByRole("link", { name: "Regístrate" }));
    expect(await screen.findByText("Elige tu rol para mostrarte lo que necesitas")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Residente/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Reciclador/ })).toBeTruthy();
  });
});
