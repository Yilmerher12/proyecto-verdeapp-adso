import "@testing-library/react-native/matchers";

import { screen, userEvent } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { Linking } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { WEB_URL } from "@/api/documentos-legales";
import { borrarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas de la bienvenida (issue #876): es la primera pantalla sin sesión, sus dos botones llevan al registro y al login,
//       y sus dos enlaces abren la web.
// ¿Para qué? Que quien es nuevo o cerró sesión vea la bienvenida y quien ya tenía sesión guardada no. Se usa el router real
//           sobre src/app. El idioma se fija en español para leer los textos.
// ¿Impacto? Los enlaces legales se comprueban contra `Linking.openURL` simulado: el navegador del teléfono no existe en Jest.
async function abrirApp() {
  simular(() => ({ status: 200, data: [] }));
  await renderRouter("./src/app", { initialUrl: "/" });
  return userEvent.setup();
}

describe("pantalla de bienvenida", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });
  beforeEach(async () => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.spyOn(Linking, "openURL").mockResolvedValue(undefined as never);
  });

  it("sin sesión es la primera pantalla: marca, frase, dos botones y dos enlaces", async () => {
    await abrirApp();

    expect(await screen.findByRole("button", { name: "Unirme a VerdeApp" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Ya tengo una cuenta" })).toBeOnTheScreen();
    expect(screen.getByLabelText("VerdeApp")).toBeOnTheScreen();
    expect(
      screen.getByText("Gestiona el reciclaje y los reportes de tu comunidad."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("link", { name: "Términos de uso" })).toBeOnTheScreen();
    expect(screen.getByRole("link", { name: "Política de privacidad" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Iniciar Sesión" })).toBeNull();
  });

  it("«Unirme a VerdeApp» lleva a elegir el rol del registro", async () => {
    const usuario = await abrirApp();
    await usuario.press(await screen.findByRole("button", { name: "Unirme a VerdeApp" }));
    expect(
      await screen.findByText("Elige tu rol para mostrarte lo que necesitas"),
    ).toBeOnTheScreen();
  });

  it("«Ya tengo una cuenta» lleva al login", async () => {
    const usuario = await abrirApp();
    await usuario.press(await screen.findByRole("button", { name: "Ya tengo una cuenta" }));
    expect(await screen.findByRole("button", { name: "Iniciar Sesión" })).toBeOnTheScreen();
    expect(screen).toHavePathname("/login");
  });

  it("los enlaces abren los términos y la privacidad en el navegador del teléfono", async () => {
    const usuario = await abrirApp();
    await usuario.press(await screen.findByRole("link", { name: "Términos de uso" }));
    expect(Linking.openURL).toHaveBeenCalledWith(`${WEB_URL}/terminos-de-uso`);
    await usuario.press(screen.getByRole("link", { name: "Política de privacidad" }));
    expect(Linking.openURL).toHaveBeenCalledWith(`${WEB_URL}/privacidad`);
  });
});
