import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pantalla «Desempeño» del Residente: se abre desde la tarjeta de desempeño, muestra el panel de su
//       conjunto con 8 semanas, carga el historial al abrir «Todas» y la flecha vuelve al Inicio.
// ¿Para qué? Es la pantalla interna del issue #789; que la ruta, la flecha y los datos queden bien conectados.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
const SEMANAS = [
  { lunes: "2026-12-01", bueno: 3, regular: 1, malo: 0 },
  { lunes: "2026-12-08", bueno: 2, regular: 0, malo: 1 },
];

const AUDITORIA = {
  id_auditoria: "a-1",
  id_conjunto_residencial: "c-1",
  nombre_conjunto: "Conjunto Uno",
  nivel_desempeno: "BUENA",
  tema_educativo: "Separar el papel",
  created_at: "2026-12-10T15:00:00Z",
  nombre_reciclador: "Luis",
};

async function abrir(url = "/residente") {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "auditorias-conjunto/a-1")) {
      return {
        status: 200,
        data: {
          ...AUDITORIA,
          descripcion: "Mezclaban cartón mojado con papel limpio.",
          ruta_evidencia: null,
          ruta_evidencia_2: null,
          ruta_evidencia_3: null,
        },
      };
    }
    if (esRuta(config, "estado-shut")) return { status: 200, data: { lleno: false } };
    if (esRuta(config, "mis-notificaciones")) return { status: 200, data: [] };
    if (esRuta(config, "desempeno/semana")) return { status: 200, data: [AUDITORIA] };
    if (esRuta(config, "auditorias-conjunto/desempeno")) {
      return {
        status: 200,
        data: { id_conjunto_residencial: "c-1", total: 7, semanas: SEMANAS, temas: [] },
      };
    }
    if (esRuta(config, "auditorias-conjunto/historial")) {
      return { status: 200, data: { items: [AUDITORIA], total: 7 } };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 2, first_name: "Ana" }) };
  });
  await renderRouter("./src/app", { initialUrl: url });
}

describe("Desempeño del Residente", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("se abre desde la tarjeta de desempeño y pide el desempeño de 8 semanas sin mandar conjunto", async () => {
    await abrir();
    await userEvent.press(await screen.findByLabelText(/^Conjunto Prueba\. /));

    expect(await screen.findByText("Auditorías que salieron Bueno")).toBeOnTheScreen();
    const pedida = llamadas.filter(
      (c) =>
        esRuta(c, "auditorias-conjunto/desempeno") &&
        !esRuta(c, "desempeno/semana") &&
        (c.params as { semanas?: number } | undefined)?.semanas === 8,
    );
    expect(pedida.length).toBeGreaterThan(0);
    expect(
      pedida.every((c) => !("id_conjunto" in c.params) || c.params.id_conjunto === undefined),
    ).toBe(true);
  });

  it("muestra la gráfica de las semanas y la pestaña «Todas» con el historial", async () => {
    await abrir("/residente/desempeno");

    expect(await screen.findByText("Auditorías que salieron Bueno")).toBeOnTheScreen();
    expect(screen.getAllByRole("button", { name: /^Semana/ })).toHaveLength(2);
    expect(screen.getByText("Últimas 8 semanas de Conjunto Prueba")).toBeOnTheScreen();

    await userEvent.press(screen.getByRole("tab", { name: "Todas" }));

    expect(await screen.findByText("Separar el papel")).toBeOnTheScreen();
    const historial = llamadas.find((c) => esRuta(c, "auditorias-conjunto/historial"));
    expect(historial?.params).toEqual({ limit: 20, offset: 0 });
  });

  it("tocar una auditoría del período abre su detalle y atrás vuelve a Desempeño (issue #842)", async () => {
    await abrir("/residente/desempeno");

    await userEvent.press(await screen.findByText("Separar el papel"));

    await waitFor(() => expect(screen).toHavePathname("/auditoria"));
    expect(screen).toHaveSearchParams({ id: "a-1" });
    expect(await screen.findByText("Mezclaban cartón mojado con papel limpio.")).toBeOnTheScreen();
    await act(async () => router.back());
    await waitFor(() => expect(screen).toHavePathname("/residente/desempeno"));
  });

  it("tocar una auditoría de «Todas» abre su detalle (issue #842)", async () => {
    await abrir("/residente/desempeno");
    await userEvent.press(await screen.findByRole("tab", { name: "Todas" }));

    await userEvent.press(await screen.findByText("Separar el papel"));

    await waitFor(() => expect(screen).toHavePathname("/auditoria"));
    expect(screen).toHaveSearchParams({ id: "a-1" });
    expect(await screen.findByText("Mezclaban cartón mojado con papel limpio.")).toBeOnTheScreen();
  });

  it("la flecha del encabezado regresa al Inicio", async () => {
    // ¿Qué? Como en la app: se llega desde el Inicio (la tarjeta de desempeño) y «atrás» vuelve ahí.
    await abrir("/residente");
    await userEvent.press(await screen.findByRole("button", { name: /^Conjunto Prueba\. / }));
    await screen.findByText("Auditorías que salieron Bueno");

    await userEvent.press(screen.getByRole("button", { name: "Volver" }));

    await waitFor(() => expect(screen).toHavePathname("/residente"));
  });
});
