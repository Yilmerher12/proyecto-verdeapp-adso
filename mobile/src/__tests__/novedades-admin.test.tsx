import "@testing-library/react-native/matchers";

import { screen, userEvent } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de «Novedades» del Administrador de Conjunto: la lista de avisos de VerdeApp, sin pestañas y sin pedir comunicados.
// ¿Para qué? Este rol publica comunicados, no los lee: si la pantalla mostrara la pestaña «Comunicados» (o los pidiera), ensuciaría el botón.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado; la lista y sus estados son los de `ListaNovedades` (issue #790).
const novedad = (id: string) => ({
  id_novedad: id,
  alcance: "TODOS",
  texto: `Aviso del sistema ${id}`,
  url_adjunto: null,
  url_video: null,
  conjuntos: [],
  fecha_expiracion: "2099-12-31T00:00:00Z",
  created_at: "2026-12-10T15:00:00Z",
  editado: false,
  archivada: false,
});

let respuesta: { items: unknown[]; total: number } | "error" = { items: [], total: 0 };

async function abrir(inicial: typeof respuesta) {
  respuesta = inicial;
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "novedades/feed")) {
      return respuesta === "error" ? { status: 500 } : { status: 200, data: respuesta };
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [] };
    if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
      return { status: 200, data: [] };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto/novedades" });
}

describe("Novedades del Administrador de Conjunto", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("muestra los avisos del sistema, sin pestañas y sin pedir comunicados", async () => {
    await abrir({ items: [novedad("a"), novedad("b")], total: 2 });

    expect(await screen.findByText("Aviso del sistema a")).toBeOnTheScreen();
    expect(screen.getByText("Aviso del sistema b")).toBeOnTheScreen();
    expect(screen.queryByRole("tab")).not.toBeOnTheScreen();
    expect(llamadas.some((c) => esRuta(c, "comunicados/feed"))).toBe(false);
    expect(llamadas.find((c) => esRuta(c, "novedades/feed"))?.params).toEqual({
      limit: 20,
      offset: 0,
    });
  });

  it("sin avisos lo dice", async () => {
    await abrir({ items: [], total: 0 });

    expect(await screen.findByText("No hay novedades activas por ahora.")).toBeOnTheScreen();
  });

  it("si el servidor falla, ofrece «Reintentar»", async () => {
    await abrir("error");
    const usuario = userEvent.setup();

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();

    respuesta = { items: [novedad("a")], total: 1 };
    await usuario.press(screen.getByText("Reintentar"));
    expect(await screen.findByText("Aviso del sistema a")).toBeOnTheScreen();
  });
});
