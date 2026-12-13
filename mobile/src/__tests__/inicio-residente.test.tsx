import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { AppState } from "react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del Inicio del Residente. Se van sumando con cada tarjeta del issue #788.
// ¿Para qué? Que el saludo use el nombre de la cuenta y que «Reportar SHUT lleno» pase por sus tres estados (normal,
//           confirmación y ya reportado), con su error visible y el botón disponible si algo falla.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
type EstadoShut = { lleno: boolean; created_at?: string | null };

// ¿Qué? `lleno` es lo que dice el backend en este momento; al reportar bien pasa a true, como pasa en la realidad.
async function abrir(
  shut: EstadoShut = { lleno: false },
  respuestaEnvio: { status: number; detail?: string } = { status: 201 },
  errorAlCargar = false,
) {
  let estado = shut;
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "estado-shut")) {
      return errorAlCargar ? { status: 500 } : { status: 200, data: estado };
    }
    if (config.method === "post" && esRuta(config, "notificaciones/enviar")) {
      if (respuestaEnvio.status === 201) {
        estado = { lleno: true, created_at: new Date().toISOString() };
        return { status: 201, data: { id: "n-1" } };
      }
      return { status: respuestaEnvio.status, data: { detail: respuestaEnvio.detail } };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 2, first_name: "Ana" }) };
  });
  await renderRouter("./src/app", { initialUrl: "/residente" });
}

const envios = () =>
  llamadas.filter((c) => c.method === "post" && esRuta(c, "notificaciones/enviar"));

describe("Inicio del Residente", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.restoreAllMocks();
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

  describe("tarjeta «Reportar SHUT lleno»", () => {
    it("con el SHUT libre muestra la explicación y el botón para reportar", async () => {
      await abrir();

      expect(await screen.findByRole("button", { name: "Reportar SHUT lleno" })).toBeEnabled();
      expect(
        screen.getByText(
          /Avisa al reciclador y al administrador que el cuarto de basuras está lleno/,
        ),
      ).toBeOnTheScreen();
    });

    it("el botón abre la confirmación con el nombre del conjunto y «Cancelar» no envía nada", async () => {
      await abrir();
      const usuario = userEvent.setup();

      await usuario.press(await screen.findByRole("button", { name: "Reportar SHUT lleno" }));

      expect(screen.getByText("¿Reportar que el SHUT está lleno?")).toBeOnTheScreen();
      expect(
        screen.getByText("Se notificará al reciclador y al administrador de Conjunto Prueba."),
      ).toBeOnTheScreen();
      expect(screen.getByText("Tu reporte es anónimo.")).toBeOnTheScreen();

      await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

      expect(screen.queryByText("¿Reportar que el SHUT está lleno?")).toBeNull();
      expect(envios()).toHaveLength(0);
    });

    it("al confirmar envía SHUT_LLENO y la tarjeta pasa a «Ya reportado»", async () => {
      await abrir();
      const usuario = userEvent.setup();

      await usuario.press(await screen.findByRole("button", { name: "Reportar SHUT lleno" }));
      await usuario.press(screen.getByRole("button", { name: "Reportar" }));

      expect(await screen.findByText("El SHUT está lleno")).toBeOnTheScreen();
      expect(JSON.parse(String(envios()[0].data))).toEqual({ tipo: "SHUT_LLENO" });
      expect(screen.getByRole("button", { name: "Ya reportado" })).toBeDisabled();
      expect(screen.queryByText("¿Reportar que el SHUT está lleno?")).toBeNull();
    });

    it("si ya está reportado muestra cuánto hace, la advertencia y el botón apagado", async () => {
      const haceVeinteMinutos = new Date(Date.now() - 20 * 60_000).toISOString();
      await abrir({ lleno: true, created_at: haceVeinteMinutos });

      expect(await screen.findByText("El SHUT está lleno")).toBeOnTheScreen();
      expect(screen.getByText("Reportado hace 20 min")).toBeOnTheScreen();
      expect(screen.getByText(/No bajes más material reciclable/)).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Ya reportado" })).toBeDisabled();
    });

    it("si el servidor rechaza el reporte muestra el motivo en la ventana y deja reintentar", async () => {
      await abrir(
        { lleno: false },
        { status: 400, detail: "El SHUT ya fue reportado como lleno." },
      );
      const usuario = userEvent.setup();

      await usuario.press(await screen.findByRole("button", { name: "Reportar SHUT lleno" }));
      await usuario.press(screen.getByRole("button", { name: "Reportar" }));

      expect(await screen.findByText("El SHUT ya fue reportado como lleno.")).toBeOnTheScreen();
      expect(screen.getByText("¿Reportar que el SHUT está lleno?")).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Reportar" })).toBeEnabled();
    });

    it("si se pasa del límite de peticiones lo explica", async () => {
      await abrir({ lleno: false }, { status: 429 });
      const usuario = userEvent.setup();

      await usuario.press(await screen.findByRole("button", { name: "Reportar SHUT lleno" }));
      await usuario.press(screen.getByRole("button", { name: "Reportar" }));

      expect(
        await screen.findByText(
          "Hiciste demasiadas peticiones. Espera un momento e intenta de nuevo.",
        ),
      ).toBeOnTheScreen();
    });

    it("si falla cargar el estado avisa, ofrece «Reintentar» y deja reportar igual", async () => {
      await abrir({ lleno: false }, { status: 201 }, true);

      expect(await screen.findByText("No se pudo cargar el estado del SHUT.")).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Reportar SHUT lleno" })).toBeEnabled();
    });

    it("al volver a primer plano vuelve a pedir el estado", async () => {
      let alCambiar: ((estado: string) => void) | undefined;
      jest.spyOn(AppState, "addEventListener").mockImplementation(((
        _: string,
        fn: (e: string) => void,
      ) => {
        alCambiar = fn;
        return { remove: jest.fn() };
      }) as never);
      await abrir();
      await screen.findByRole("button", { name: "Reportar SHUT lleno" });
      const antes = llamadas.filter((c) => esRuta(c, "estado-shut")).length;

      await act(async () => {
        alCambiar?.("active");
      });

      await waitFor(() =>
        expect(llamadas.filter((c) => esRuta(c, "estado-shut")).length).toBeGreaterThan(antes),
      );
    });
  });
});
