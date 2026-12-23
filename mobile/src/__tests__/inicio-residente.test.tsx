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
  conjunto: { total: number; buenas: number; ultima: "BUENA" | "REGULAR" | "error" } = {
    total: 12,
    buenas: 9,
    ultima: "BUENA",
  },
  avisos: { mensaje: string; leida?: boolean }[] | "error" = [
    { mensaje: "Corte de agua el jueves" },
    { mensaje: "Nueva auditoría", leida: true },
    { mensaje: "Aviso antiguo" },
  ],
) {
  let estado = shut;
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "estado-shut")) {
      return errorAlCargar ? { status: 500 } : { status: 200, data: estado };
    }
    // ¿Qué? La pantalla de Desempeño, al abrirse, pide las auditorías de la semana: una lista (vacía aquí).
    if (esRuta(config, "desempeno/semana")) return { status: 200, data: [] };
    if (esRuta(config, "auditorias-conjunto/desempeno")) {
      if (conjunto.ultima === "error") return { status: 500 };
      // ¿Qué? Las buenas se reparten en dos semanas; hay una semana mixta (sale Regular) y una sin auditorías.
      const primera = Math.floor(conjunto.buenas / 2);
      const semanas = [
        { lunes: "2026-11-17", bueno: primera, regular: 0, malo: 0 },
        { lunes: "2026-11-24", bueno: conjunto.buenas - primera, regular: 1, malo: 0 },
        { lunes: "2026-12-01", bueno: 0, regular: 0, malo: 0 },
        { lunes: "2026-12-08", bueno: 0, regular: 1, malo: 1 },
      ];
      return {
        status: 200,
        data: {
          id_conjunto_residencial: "c-1",
          total: conjunto.total,
          semanas,
          temas: [{ tema: "Papel", bueno: 1, regular: 2, malo: 0 }],
        },
      };
    }
    // La pestaña Avisos, al abrirse, pide la lista de comunicados.
    if (esRuta(config, "comunicados")) return { status: 200, data: [] };
    if (esRuta(config, "mis-notificaciones")) {
      if (avisos === "error") return { status: 500 };
      return {
        status: 200,
        data: avisos.map((n, i) => ({
          id: `n-${i}`,
          tipo: "COMUNICADO_NUEVO",
          mensaje: n.mensaje,
          nombre_conjunto: "Conjunto Prueba",
          leida: n.leida ?? false,
          created_at: new Date().toISOString(),
        })),
      };
    }
    if (esRuta(config, "auditorias-conjunto/historial")) {
      const items =
        conjunto.total > 0 && conjunto.ultima !== "error"
          ? [{ id: "a-1", nivel_desempeno: conjunto.ultima }]
          : [];
      return { status: 200, data: { items, total: conjunto.total } };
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

    it("al volver a primer plano vuelve a pedir el estado del SHUT y el resumen", async () => {
      // ¿Qué? Cada tarjeta se suscribe por su cuenta a los cambios de AppState: se guardan todas para avisarles.
      const oyentes: ((estado: string) => void)[] = [];
      jest.spyOn(AppState, "addEventListener").mockImplementation(((
        _: string,
        fn: (e: string) => void,
      ) => {
        oyentes.push(fn);
        return { remove: jest.fn() };
      }) as never);
      await abrir();
      await screen.findByText("9 de 12 Bueno");
      const cuantas = (ruta: string) => llamadas.filter((c) => esRuta(c, ruta)).length;
      const antesShut = cuantas("estado-shut");
      const antesResumen = cuantas("auditorias-conjunto/desempeno");

      await act(async () => {
        oyentes.forEach((avisar) => avisar("active"));
      });

      await waitFor(() => expect(cuantas("estado-shut")).toBeGreaterThan(antesShut));
      await waitFor(() =>
        expect(cuantas("auditorias-conjunto/desempeno")).toBeGreaterThan(antesResumen),
      );
    });
  });

  describe("tarjeta de desempeño", () => {
    it("muestra el conjunto, las buenas, la última, el tema y el peor nivel de cada semana", async () => {
      await abrir();

      expect(await screen.findByText("9 de 12 Bueno")).toBeOnTheScreen();
      expect(screen.getByText("Conjunto Prueba")).toBeOnTheScreen();
      expect(screen.getByText("Última: Bueno")).toBeOnTheScreen();
      expect(screen.getByText("Tema a reforzar: Papel")).toBeOnTheScreen();
      expect(screen.getByText("–")).toBeOnTheScreen();
      expect(
        screen.getByRole("button", {
          name: /de la más antigua a la actual: Bueno, Regular, sin auditorías, Malo/,
        }),
      ).toBeOnTheScreen();
    });

    it("pide las últimas 8 semanas y la auditoría más reciente", async () => {
      await abrir();
      await screen.findByText("9 de 12 Bueno");

      const desempeno = llamadas.find((c) => esRuta(c, "auditorias-conjunto/desempeno"));
      expect(desempeno?.params).toEqual({ semanas: 8 });
      const historial = llamadas.find((c) => esRuta(c, "auditorias-conjunto/historial"));
      expect(historial?.params).toEqual({ limit: 1, offset: 0 });
    });

    it("sin auditorías lo dice y no dibuja puntos", async () => {
      await abrir({ lleno: false }, { status: 201 }, false, {
        total: 0,
        buenas: 0,
        ultima: "BUENA",
      });

      expect(await screen.findByText("Aún no hay auditorías en tu conjunto")).toBeOnTheScreen();
      expect(screen.queryByText(/Última:/)).toBeNull();
      expect(screen.queryByText("–")).toBeNull();
    });

    it("al tocarla abre Desempeño", async () => {
      await abrir();
      const usuario = userEvent.setup();

      await usuario.press(await screen.findByRole("button", { name: /^Conjunto Prueba\. / }));

      await waitFor(() => expect(screen).toHavePathname("/residente/desempeno"));
    });

    it("si falla avisa, «Reintentar» lo vuelve a pedir y los avisos siguen", async () => {
      await abrir({ lleno: false }, { status: 201 }, false, {
        total: 12,
        buenas: 9,
        ultima: "error",
      });
      const usuario = userEvent.setup();

      expect(
        await screen.findByText("No se pudo cargar el resumen de tu conjunto."),
      ).toBeOnTheScreen();
      expect(screen.getByText("Corte de agua el jueves")).toBeOnTheScreen();
      const antes = llamadas.filter((c) => esRuta(c, "auditorias-conjunto/desempeno")).length;

      await usuario.press(screen.getByRole("button", { name: "Reintentar" }));

      await waitFor(() =>
        expect(
          llamadas.filter((c) => esRuta(c, "auditorias-conjunto/desempeno")).length,
        ).toBeGreaterThan(antes),
      );
    });
  });

  describe("tarjeta «Avisos recientes»", () => {
    it("muestra solo los dos últimos y al tocarla abre Avisos", async () => {
      await abrir();
      const usuario = userEvent.setup();

      expect(await screen.findByText("Corte de agua el jueves")).toBeOnTheScreen();
      expect(screen.getByText("Nueva auditoría")).toBeOnTheScreen();
      expect(screen.queryByText("Aviso antiguo")).toBeNull();
      // Solo el aviso sin leer lleva «Nueva».
      expect(screen.getAllByText("Nueva")).toHaveLength(1);

      await usuario.press(screen.getByRole("button", { name: /^Avisos recientes/ }));

      await waitFor(() => expect(screen).toHavePathname("/residente/avisos"));
    });

    it("sin avisos muestra el estado vacío", async () => {
      await abrir(undefined, undefined, undefined, undefined, []);

      expect(await screen.findByText("Aún no hay avisos")).toBeOnTheScreen();
    });

    it("si falla muestra «Reintentar» y la tarjeta de desempeño sigue funcionando", async () => {
      await abrir(undefined, undefined, undefined, undefined, "error");
      const usuario = userEvent.setup();

      expect(await screen.findByText("No se pudieron cargar los avisos.")).toBeOnTheScreen();
      expect(screen.getByText("9 de 12 Bueno")).toBeOnTheScreen();
      const cuantas = () => llamadas.filter((c) => esRuta(c, "mis-notificaciones")).length;
      const antes = cuantas();

      await usuario.press(screen.getByRole("button", { name: "Reintentar" }));

      await waitFor(() => expect(cuantas()).toBeGreaterThan(antes));
    });
  });
});
