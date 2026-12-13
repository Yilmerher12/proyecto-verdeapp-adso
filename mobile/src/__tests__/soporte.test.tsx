import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { formatearFecha } from "@/fechas/formato";
import i18n from "@/i18n";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de «Soporte técnico»: la fila en «Cuenta», las pestañas y «Mis novedades».
// ¿Para qué? Que cada rol (menos el Administrador del Sistema) llegue a la pantalla y que el estado, la prioridad y la
//           respuesta de cada consulta se lean con texto, no solo con color.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
type Novedad = components["schemas"]["NovedadEnviadaResponse"];

function novedad(cambios: Partial<Novedad> = {}): Novedad {
  return {
    id: "s-1",
    texto: "Mi reporte de SHUT lleno o libre no se registró bien",
    estado: "NUEVA",
    prioridad: "MEDIA",
    created_at: "2026-12-10T15:00:00Z",
    ...cambios,
  };
}

async function abrir(url: string, rol: number, mias: Novedad[] | "error" = []) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "novedades-enviadas/mias")) {
      return mias === "error"
        ? { status: 500 }
        : { status: 200, data: { items: mias, total: mias.length } };
    }
    return { status: 200, data: perfilDePrueba({ role_id: rol }) };
  });
  await renderRouter("./src/app", { initialUrl: url });
}

describe("Soporte técnico", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it.each([2, 3, 4])("el rol %i ve la fila en «Cuenta» y abre Soporte técnico", async (rol) => {
    await abrir("/cuenta", rol);

    await userEvent.setup().press(await screen.findByText("Soporte técnico"));

    expect(screen).toHavePathname("/soporte");
    expect(screen.getByRole("tab", { name: "Escribir" })).toBeOnTheScreen();
  });

  it("el Administrador del Sistema no ve la fila", async () => {
    await abrir("/cuenta", 1);
    await screen.findByText("Cambiar contraseña");

    expect(screen.queryByText("Soporte técnico")).toBeNull();
  });

  it("las pestañas cambian de vista y marcan la elegida", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();
    expect(screen.getByRole("tab", { name: "Escribir" })).toBeSelected();

    await usuario.press(screen.getByRole("tab", { name: "Mis novedades" }));

    expect(screen.getByRole("tab", { name: "Mis novedades" })).toBeSelected();
    expect(screen.getByRole("tab", { name: "Escribir" })).not.toBeSelected();
  });

  it("Mis novedades muestra el estado, la prioridad, la fecha y la respuesta", async () => {
    await abrir("/soporte", 2, [
      novedad({
        estado: "RESUELTA",
        prioridad: "ALTA",
        respuesta: "Ya corregimos tu reporte.",
        respondida_at: "2026-12-11T10:00:00Z",
      }),
    ]);

    await userEvent.setup().press(screen.getByRole("tab", { name: "Mis novedades" }));

    expect(await screen.findByText("Resuelta")).toBeOnTheScreen();
    expect(screen.getByText("Prioridad alta")).toBeOnTheScreen();
    expect(screen.getByText("Ya corregimos tu reporte.")).toBeOnTheScreen();
    expect(
      screen.getByText(
        `Respuesta del Administrador del Sistema (${formatearFecha("2026-12-11T10:00:00Z", "es")})`,
      ),
    ).toBeOnTheScreen();
  });

  it("sin consultas enviadas muestra el mensaje amable", async () => {
    await abrir("/soporte", 3, []);

    await userEvent.setup().press(screen.getByRole("tab", { name: "Mis novedades" }));

    expect(await screen.findByText("Todavía no has enviado ninguna novedad.")).toBeOnTheScreen();
  });

  it("si el servidor falla ofrece «Reintentar»", async () => {
    await abrir("/soporte", 4, "error");

    await userEvent.setup().press(screen.getByRole("tab", { name: "Mis novedades" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen(),
    );
  });
});

describe("formatearFecha", () => {
  it("usa día/mes/año en español y mes/día/año en inglés", () => {
    expect(formatearFecha("2026-12-13T15:00:00Z", "es")).toBe("13/12/2026");
    expect(formatearFecha("2026-12-13T15:00:00Z", "en")).toBe("12/13/2026");
  });
});
