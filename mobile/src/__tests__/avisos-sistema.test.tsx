import "@testing-library/react-native/matchers";

import { act, fireEvent, screen, userEvent } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { urlDeArchivo } from "@/api/archivos";
import { enlaceDeVideo } from "@/api/youtube";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

jest.mock("expo-web-browser", () => ({
  openBrowserAsync: jest.fn(async () => ({ type: "opened" })),
}));

// ¿Qué? Pruebas de la pestaña «Avisos del sistema» de Avisos: lista paginada de novedades, hoja con el aviso completo, «Ver adjunto» y «Ver
//       video» solo con enlaces seguros, estados vacío y error, y apertura directa desde un aviso de la campana.
// ¿Para qué? Es la lista que el Administrador de Conjunto reutilizará en «Novedades»; los enlaces inseguros no deben abrirse.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
const novedad = (id: string, extra: Record<string, unknown> = {}) => ({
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
  ...extra,
});

type Pagina = { items: unknown[]; total: number };

async function abrir(
  respuesta: Pagina | "error" | ((offset: number) => Pagina),
  url = "/residente/avisos?vista=sistema",
) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "comunicados/feed")) return { status: 200, data: [] };
    if (esRuta(config, "novedades/feed")) {
      if (respuesta === "error") return { status: 500 };
      const data = typeof respuesta === "function" ? respuesta(config.params.offset) : respuesta;
      return { status: 200, data };
    }
    return {
      status: 200,
      data: perfilDePrueba({ role_id: url.startsWith("/reciclador") ? 3 : 2 }),
    };
  });
  await renderRouter("./src/app", { initialUrl: url });
}

describe("Avisos · Avisos del sistema", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    jest.mocked(WebBrowser.openBrowserAsync).mockClear();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  const abrirHoja = async (id = "a") =>
    userEvent.press(
      await screen.findByRole("button", { name: new RegExp(`Aviso del sistema ${id}`) }),
    );

  it("muestra los avisos como «Novedad», sin burbujas, y pide el primer bloque de 20", async () => {
    await abrir({ items: [novedad("a", { alcance: "RESIDENTES" }), novedad("b")], total: 2 });

    expect(await screen.findByText("Aviso del sistema a")).toBeOnTheScreen();
    expect(screen.getAllByText("Novedad")).toHaveLength(2);
    expect(screen.queryByText("Residentes")).toBeNull();
    const pedida = llamadas.find((c) => esRuta(c, "novedades/feed"));
    expect(pedida?.params).toEqual({ limit: 20, offset: 0 });
  });

  it("se abre desde la pestaña «Avisos del sistema» y vuelve a «Comunicados»", async () => {
    await abrir({ items: [novedad("a")], total: 1 }, "/residente/avisos");
    await screen.findByText("Todavía no hay comunicados activos.");

    await userEvent.press(screen.getByRole("tab", { name: "Avisos del sistema" }));
    expect(await screen.findByText("Aviso del sistema a")).toBeOnTheScreen();

    await userEvent.press(screen.getByRole("tab", { name: "Comunicados" }));
    expect(await screen.findByText("Todavía no hay comunicados activos.")).toBeOnTheScreen();
  });

  it("el Reciclador ve los mismos avisos", async () => {
    await abrir({ items: [novedad("a")], total: 1 }, "/reciclador/avisos?vista=sistema");

    expect(await screen.findByText("Aviso del sistema a")).toBeOnTheScreen();
  });

  it("la tarjeta recorta a tres líneas y avisa lo que trae", async () => {
    await abrir({
      items: [
        novedad("a", {
          url_adjunto: "/uploads/adjuntos/aviso.png",
          url_video: "https://youtu.be/dQw4w9WgXcQ",
        }),
      ],
      total: 1,
    });

    expect((await screen.findByText("Aviso del sistema a")).props.numberOfLines).toBe(3);
    expect(screen.getByText("Trae imagen y video")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ampliar imagen" })).toBeNull();
  });

  it("tocar la tarjeta abre la hoja con el aviso completo y sus datos", async () => {
    await abrir({ items: [novedad("a", { alcance: "RESIDENTES", editado: true })], total: 1 });

    await abrirHoja();

    expect(screen.getByText("Residentes")).toBeOnTheScreen();
    expect(screen.getByText("Publicado")).toBeOnTheScreen();
    expect(screen.getByText("31 de dic")).toBeOnTheScreen();
    expect(screen.getByText("Editado")).toBeOnTheScreen();
  });

  it("desde la hoja la imagen se amplía, sin botón «Ver adjunto»", async () => {
    await abrir({
      items: [novedad("a", { url_adjunto: "/uploads/adjuntos/aviso.png" })],
      total: 1,
    });
    await abrirHoja();

    await userEvent.press(screen.getByRole("button", { name: "Ampliar imagen" }));

    expect(await screen.findByLabelText("Imagen ampliada")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ver adjunto" })).toBeNull();
  });

  it("«Ver adjunto» abre el archivo y «Ver video en YouTube» abre YouTube", async () => {
    await abrir({
      items: [
        novedad("a", {
          url_adjunto: "/uploads/adjuntos/guia.pdf",
          url_video: "https://youtu.be/dQw4w9WgXcQ",
        }),
      ],
      total: 1,
    });
    await abrirHoja();

    await userEvent.press(screen.getByRole("button", { name: "Ver adjunto" }));
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      urlDeArchivo("/uploads/adjuntos/guia.pdf"),
    );

    await userEvent.press(screen.getByRole("button", { name: "Ver video en YouTube" }));
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
  });

  it("no ofrece nada con un adjunto o un video no seguros", async () => {
    await abrir({
      items: [
        novedad("a", {
          url_adjunto: "/uploads/../x.pdf",
          url_video: "https://sitio-raro.com/video",
        }),
      ],
      total: 1,
    });
    await abrirHoja();

    expect(screen.queryByText(/^Trae/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver adjunto" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver video en YouTube" })).toBeNull();
  });

  it("al llegar al final pide el siguiente bloque y al terminar dice cuántos hay", async () => {
    // ¿Qué? El servidor reparte 25 avisos: 20 en el primer bloque y 5 en el segundo.
    await abrir((offset) => ({
      items: Array.from({ length: offset === 0 ? 20 : 5 }, (_, i) => novedad(`n${offset + i}`)),
      total: 25,
    }));
    await screen.findByText("Aviso del sistema n0");

    await act(async () => {
      fireEvent(screen.getByTestId("lista-paginada"), "endReached");
    });

    expect(await screen.findByText("Mostrando 25 de 25")).toBeOnTheScreen();
    const pedidas = llamadas.filter((c) => esRuta(c, "novedades/feed")).map((c) => c.params.offset);
    expect(pedidas).toEqual([0, 20]);
  });

  it("sin avisos muestra el mensaje amable", async () => {
    await abrir({ items: [], total: 0 });

    expect(await screen.findByText("No hay novedades por ahora")).toBeOnTheScreen();
  });

  it("si falla el servidor ofrece «Reintentar»", async () => {
    await abrir("error");

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
  });
});

describe("enlaceDeVideo", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
    [
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    ],
    ["http://youtu.be/dQw4w9WgXcQ", null],
    ["https://otro-sitio.com/watch?v=dQw4w9WgXcQ", null],
    ["https://youtu.be/corto", null],
    ["javascript:alert(1)", null],
    ["", null],
    [null, null],
  ])("%s -> %s", (entrada, esperado) => {
    expect(enlaceDeVideo(entrada)).toBe(esperado);
  });
});
