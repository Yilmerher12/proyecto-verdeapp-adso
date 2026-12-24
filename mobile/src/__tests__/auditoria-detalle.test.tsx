import "@testing-library/react-native/matchers";

import { fireEvent, screen, userEvent, waitFor } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";
import { renderRouter } from "expo-router/testing-library";
import { Dimensions } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { formatearFecha } from "@/fechas/formato";
import { fijarReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import { Colors } from "@/constants/theme";
import i18n from "@/i18n";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

jest.mock("expo-web-browser", () => ({
  openBrowserAsync: jest.fn(async () => ({ type: "opened" })),
}));

// ¿Qué? Pruebas del detalle de una auditoría y de la fila de «Mis auditorías» que lo abre: nivel, tema, conjunto, fecha,
//       descripción, fotos (solo con dirección segura), auditoría que no existe y fallo del servidor.
// ¿Para qué? Es lo único donde el Reciclador revisa lo que ya envió; las fotos no deben abrir direcciones inseguras.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
const creada = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
const auditoria = (extra: Record<string, unknown> = {}) => ({
  id_auditoria: "a-1",
  id_conjunto_residencial: "c-a",
  nombre_conjunto: "Torres del Sol",
  nivel_desempeno: "REGULAR",
  tema_educativo: "Papel",
  descripcion: "Mezclaban cartón mojado con papel limpio.",
  ruta_evidencia: "/uploads/evidencias/uno.jpg",
  ruta_evidencia_2: "/uploads/evidencias/dos.jpg",
  ruta_evidencia_3: null,
  created_at: creada,
  nombre_reciclador: "Carlos Pérez",
  ...extra,
});

async function abrir(
  respuesta: { status: number; data: unknown },
  url = "/auditoria?id=a-1",
  role_id = 3,
) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "auditorias-conjunto/a-1")) return respuesta;
    return { status: 200, data: perfilDePrueba({ role_id }) };
  });
  await renderRouter("./src/app", { initialUrl: url });
}

describe("Detalle de una auditoría", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.mocked(WebBrowser.openBrowserAsync).mockClear();
  });

  it("muestra nivel, tema, quién auditó, conjunto, fecha y descripción", async () => {
    await abrir({ status: 200, data: auditoria() });

    expect(await screen.findByText("Papel")).toBeOnTheScreen();
    expect(screen.getByText("Regular")).toBeOnTheScreen();
    expect(screen.getByText("Carlos Pérez")).toBeOnTheScreen();
    expect(await screen.findByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByText(formatearFecha(creada))).toBeOnTheScreen();
    expect(screen.getByText("Mezclaban cartón mojado con papel limpio.")).toBeOnTheScreen();
  });

  it.each([
    ["BUENA", "Bueno", "nivelBueno", "onNivelBueno"],
    ["REGULAR", "Regular", "nivelRegular", "onNivelRegular"],
    ["DEFICIENTE", "Malo", "nivelMalo", "onNivelMalo"],
  ] as const)(
    "el nivel %s se pinta con el relleno y el texto de la gráfica de desempeño (issue #842)",
    async (nivel, nombre, relleno, numero) => {
      await abrir({ status: 200, data: auditoria({ nivel_desempeno: nivel }) });

      const recuadro = await screen.findByLabelText(`${nombre}. Papel`);
      expect(recuadro).toHaveStyle({ backgroundColor: Colors.light[relleno] });
      expect(screen.getByText(nombre)).toHaveStyle({ color: Colors.light[numero] });
    },
  );

  it("al abrir destella el borde con el color del nivel", async () => {
    await abrir({ status: 200, data: auditoria() });

    expect(await screen.findByTestId("destello", { includeHiddenElements: true })).toHaveStyle({
      borderColor: Colors.light.nivelRegular,
    });
  });

  it("con «Reducir movimiento» no hay destello", async () => {
    fijarReducirMovimiento(true);
    await abrir({ status: 200, data: auditoria() });

    expect(await screen.findByText("Papel")).toBeOnTheScreen();
    expect(screen.queryByTestId("destello", { includeHiddenElements: true })).toBeNull();
    fijarReducirMovimiento(false);
  });

  it("el Residente no ve el conjunto", async () => {
    await abrir({ status: 200, data: auditoria() }, undefined, 2);

    expect(await screen.findByText("Carlos Pérez")).toBeOnTheScreen();
    expect(screen.queryByText("Torres del Sol")).toBeNull();
  });

  it("al deslizar cambia el contador y al cerrar el visor la galería sigue en esa foto", async () => {
    await abrir({ status: 200, data: auditoria() });
    expect(await screen.findByText("1 / 2")).toBeOnTheScreen();
    const ancho = Dimensions.get("window").width - 32;

    await fireEvent(screen.getByTestId("galeria"), "momentumScrollEnd", {
      nativeEvent: { contentOffset: { x: ancho, y: 0 } },
    });
    expect(screen.getByText("2 / 2")).toBeOnTheScreen();

    await userEvent.press(screen.getByRole("button", { name: /Foto de evidencia 2/ }));
    await userEvent.press(await screen.findByRole("button", { name: "Cerrar imagen" }));
    expect(screen.getByText("2 / 2")).toBeOnTheScreen();
  });

  it("con una sola foto no hay contador", async () => {
    await abrir({ status: 200, data: auditoria({ ruta_evidencia_2: null }) });

    expect(await screen.findByRole("button", { name: /Foto de evidencia 1/ })).toBeOnTheScreen();
    expect(screen.queryByText("1 / 1")).toBeNull();
  });

  it("sin descripción lo dice", async () => {
    await abrir({ status: 200, data: auditoria({ descripcion: null }) });

    expect(await screen.findByText("Sin descripción.")).toBeOnTheScreen();
  });

  it("cada foto se abre completa al tocarla", async () => {
    await abrir({ status: 200, data: auditoria() });

    await userEvent.press(
      await screen.findByRole("button", { name: "Foto de evidencia 2. Toca para abrirla" }),
    );

    expect(
      screen.getByRole("button", { name: "Foto de evidencia 1. Toca para abrirla" }),
    ).toBeOnTheScreen();
    expect(await screen.findByLabelText("Imagen ampliada")).toBeOnTheScreen();
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();

    await userEvent.press(screen.getByRole("button", { name: "Cerrar imagen" }));
    await waitFor(() => expect(screen.queryByLabelText("Imagen ampliada")).toBeNull());
  });

  it("no muestra una foto con dirección insegura", async () => {
    await abrir({
      status: 200,
      data: auditoria({ ruta_evidencia: "http://sitio-raro.com/x.jpg", ruta_evidencia_2: null }),
    });

    expect(await screen.findByText("La foto ya no está disponible.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Foto de evidencia/ })).toBeNull();
  });

  it("una auditoría que no existe dice que no está disponible", async () => {
    await abrir({ status: 404, data: { detail: "No encontrada" } });

    expect(await screen.findByText("Esta auditoría no está disponible")).toBeOnTheScreen();
  });

  it("si falla el servidor ofrece reintentar", async () => {
    await abrir({ status: 500, data: { detail: "Falló" } });

    expect(await screen.findByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir({ status: 200, data: auditoria() });

    expect(await screen.findByText("Audited by")).toBeOnTheScreen();
    expect(screen.getByText("Fair")).toBeOnTheScreen();
  });

  it("desde «Mis auditorías», tocar una fila abre su detalle", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "mis-conjuntos-autorizados")) return { status: 200, data: [] };
      if (esRuta(config, "mias/ultimas")) return { status: 200, data: [] };
      if (esRuta(config, "auditorias-conjunto/mias")) {
        return { status: 200, data: { items: [auditoria()], total: 1 } };
      }
      if (esRuta(config, "auditorias-conjunto/a-1")) return { status: 200, data: auditoria() };
      return { status: 200, data: perfilDePrueba({ role_id: 3 }) };
    });
    await renderRouter("./src/app", { initialUrl: "/reciclador/auditorias" });

    await userEvent.press(await screen.findByRole("tab", { name: "Historial" }));
    await userEvent.press(await screen.findByRole("button", { name: /Papel/ }));

    expect(await screen.findByText("Mezclaban cartón mojado con papel limpio.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/auditoria");
    expect(screen).toHaveSearchParams({ id: "a-1" });
  });
});
