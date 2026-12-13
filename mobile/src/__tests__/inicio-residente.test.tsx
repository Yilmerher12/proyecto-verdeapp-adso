import "@testing-library/react-native/matchers";

import { screen } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del Inicio del Residente. Se van sumando con cada tarjeta del issue #788.
// ¿Para qué? Que el saludo use el nombre de la cuenta y siga el idioma de la app.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular(() => ({ status: 200, data: perfilDePrueba({ role_id: 2, first_name: "Ana" }) }));
  await renderRouter("./src/app", { initialUrl: "/residente" });
}

describe("Inicio del Residente", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("saluda con el nombre de la cuenta", async () => {
    await abrir();

    expect(await screen.findByRole("header", { name: "Hola, Ana" })).toBeOnTheScreen();
  });

  it("saluda en inglés cuando la app está en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir();

    expect(await screen.findByRole("header", { name: "Hi, Ana" })).toBeOnTheScreen();
  });
});
