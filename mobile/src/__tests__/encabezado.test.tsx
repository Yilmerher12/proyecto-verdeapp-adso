import "@testing-library/react-native/matchers";

import { screen, userEvent } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del encabezado con sesión: la campana con su número, la foto o iniciales, y a dónde llevan.
// ¿Para qué? Es la entrada común de los cuatro roles a sus notificaciones y a «Cuenta».
// ¿Impacto? Se entra con una sesión guardada y el backend simulado. Los textos se leen en español.
const TOKENS = { access_token: "acceso-1", refresh_token: "renovacion-1" };

async function abrirApp(cantidad: number | "sin-conexion", foto: string | null = null) {
  await guardarTokens(TOKENS);
  simular((config) => {
    if (esRuta(config, "no-leidas-count")) {
      return cantidad === "sin-conexion"
        ? "sin-conexion"
        : { status: 200, data: { count: cantidad } };
    }
    // La pantalla de Notificaciones pide su lista: se responde una lista vacía, no el perfil.
    if (esRuta(config, "mis-notificaciones")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 2, foto_perfil_url: foto }) };
  });
  await renderRouter("./src/app", { initialUrl: "/" });
  await screen.findByLabelText("Mi cuenta");
}

describe("encabezado", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(async () => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("muestra la campana con el número de notificaciones sin leer", async () => {
    await abrirApp(3);

    expect(await screen.findByLabelText("Notificaciones, 3 sin leer")).toBeOnTheScreen();
    expect(screen.getByText("3")).toBeOnTheScreen();
  });

  it("con más de 99 muestra «99+»", async () => {
    await abrirApp(150);

    expect(await screen.findByText("99+")).toBeOnTheScreen();
  });

  it("sin notificaciones no muestra ningún número", async () => {
    await abrirApp(0);

    expect(screen.getByLabelText("Notificaciones")).toBeOnTheScreen();
    expect(screen.queryByLabelText(/sin leer/)).toBeNull();
  });

  it("si falla el contador no rompe el encabezado ni muestra un número", async () => {
    await abrirApp("sin-conexion");

    expect(screen.getByLabelText("Notificaciones")).toBeOnTheScreen();
    expect(screen.queryByLabelText(/sin leer/)).toBeNull();
  });

  it("sin foto muestra las iniciales de la persona", async () => {
    await abrirApp(0, null);

    expect(screen.getByText("AP")).toBeOnTheScreen();
  });

  it("tocar la foto abre Cuenta", async () => {
    await abrirApp(0);

    await userEvent.setup().press(screen.getByLabelText("Mi cuenta"));

    expect(screen).toHavePathname("/cuenta");
  });

  it("tocar la campana abre Notificaciones", async () => {
    await abrirApp(0);

    await userEvent.setup().press(screen.getByLabelText("Notificaciones"));

    expect(screen).toHavePathname("/notificaciones");
  });
});
