import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { File } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { nombreArchivoDesempeno } from "@/api/descargas";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? El teléfono real guarda archivos y abre el menú de compartir con código nativo que no existe en Jest: las dos librerías se
//       cambian por funciones que anotan lo que se les pide.
// ¿Para qué? Así se prueba lo nuestro: qué se pide al backend, cómo se llama el archivo, qué se comparte y qué se dice si falla.
const mockEscrituras: { uri: string; bytes: ArrayBuffer }[] = [];
jest.mock("expo-file-system", () => ({
  Paths: { cache: "file:///cache/" },
  File: jest.fn().mockImplementation((carpeta: string, nombre: string) => {
    const archivo = {
      uri: `${carpeta}${nombre}`,
      create: jest.fn(),
      write: jest.fn(async (bytes: ArrayBuffer) => {
        mockEscrituras.push({ uri: archivo.uri, bytes });
      }),
    };
    return archivo;
  }),
}));
jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));

// ¿Qué? Pruebas de «Descargar PDF» del desempeño del Administrador de Conjunto y de la descarga que comparte con la Agenda.
// ¿Para qué? Un PDF del conjunto equivocado, o un error del backend que el administrador no entiende, le hace perder el reporte.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado; el PDF se simula como bytes.
const CONJUNTO = {
  id_conjunto_residencial: "c-a",
  nombre_conjunto: "Torres del Sol",
  nit: null,
  direccion: "Cra 80 # 12-20",
  nombre_localidad: "Kennedy",
  tiene_solicitud_pendiente: false,
  codigo_acceso: "K7M2QX",
  total_apartamentos: 100,
  apartamentos_registrados: 58,
  residentes_registrados: 70,
};

const bytesDe = (texto: string) => new TextEncoder().encode(texto).buffer;
let respuestaPdf: { status: number; data?: unknown } | "sin-conexion" = {
  status: 200,
  data: bytesDe("%PDF-1.4"),
};

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "desempeno/pdf")) return respuestaPdf;
    if (esRuta(config, "auditorias-conjunto/desempeno/semana")) return { status: 200, data: [] };
    if (esRuta(config, "auditorias-conjunto/desempeno")) {
      return {
        status: 200,
        data: { id_conjunto_residencial: "c-a", total: 7, semanas: [], temas: [] },
      };
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [CONJUNTO] };
    if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
      return { status: 200, data: [] };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto/desempeno" });
  return userEvent.setup();
}

const hoy = new Date().toISOString().slice(0, 10);

describe("Descargar PDF del desempeño", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
    mockEscrituras.length = 0;
    respuestaPdf = { status: 200, data: bytesDe("%PDF-1.4") };
  });

  it("pide el PDF del conjunto y período elegidos, lo guarda y abre el menú de compartir", async () => {
    const usuario = await abrir();
    await usuario.press(await screen.findByRole("radio", { name: /Últimas 12 semanas/ }));

    await usuario.press(screen.getByRole("button", { name: "Descargar desempeño" }));

    await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalledTimes(1));
    const pedida = llamadas.find((c) => esRuta(c, "desempeno/pdf"));
    expect(pedida?.params).toEqual({ id_conjunto: "c-a", semanas: 12 });
    expect(pedida?.responseType).toBe("arraybuffer");
    const nombre = `desempeno-torres-del-sol-12semanas-${hoy}.pdf`;
    expect(File).toHaveBeenCalledWith("file:///cache/", nombre);
    expect(mockEscrituras[0].uri).toBe(`file:///cache/${nombre}`);
    expect(Sharing.shareAsync).toHaveBeenCalledWith(`file:///cache/${nombre}`, {
      mimeType: "application/pdf",
      dialogTitle: "Desempeño del conjunto",
    });
  });

  it("muestra «Generando PDF...» y apaga el botón mientras trabaja", async () => {
    let terminar: () => void = () => {};
    jest
      .mocked(Sharing.shareAsync)
      .mockImplementationOnce(
        () => new Promise<undefined>((resolver) => (terminar = () => resolver(undefined))),
      );
    const usuario = await abrir();

    await usuario.press(await screen.findByRole("button", { name: "Descargar desempeño" }));

    expect(await screen.findByRole("button", { name: "Generando PDF..." })).toBeDisabled();
    terminar();
    expect(await screen.findByRole("button", { name: "Descargar desempeño" })).toBeEnabled();
  });

  it("si el backend rechaza (422), muestra su motivo y el botón sigue disponible", async () => {
    respuestaPdf = {
      status: 422,
      data: bytesDe(JSON.stringify({ detail: "No hay auditorías en el período." })),
    };
    const usuario = await abrir();

    await usuario.press(await screen.findByRole("button", { name: "Descargar desempeño" }));

    expect(await screen.findByText("No hay auditorías en el período.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Descargar desempeño" })).toBeEnabled();
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });

  it("sin conexión lo dice", async () => {
    respuestaPdf = "sin-conexion";
    const usuario = await abrir();

    await usuario.press(await screen.findByRole("button", { name: "Descargar desempeño" }));

    expect(await screen.findByText(/No se pudo conectar con el servidor/)).toBeOnTheScreen();
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });

  it("un error sin motivo usa el texto de respaldo", async () => {
    respuestaPdf = { status: 500, data: bytesDe("<html>error</html>") };
    const usuario = await abrir();

    await usuario.press(await screen.findByRole("button", { name: "Descargar desempeño" }));

    expect(await screen.findByText("No se pudo descargar el PDF.")).toBeOnTheScreen();
  });

  it("si el teléfono no tiene menú de compartir, lo dice", async () => {
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(false);
    const usuario = await abrir();

    await usuario.press(await screen.findByRole("button", { name: "Descargar desempeño" }));

    expect(
      await screen.findByText("Este teléfono no tiene un menú para compartir archivos."),
    ).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir();

    expect(await screen.findByRole("button", { name: "Download performance" })).toBeOnTheScreen();
  });
});

describe("nombreArchivoDesempeno", () => {
  it("quita tildes y espacios, y lleva el período y la fecha", () => {
    expect(nombreArchivoDesempeno("Altos de Usaquén #2", 4, new Date("2026-12-13T10:00:00Z"))).toBe(
      "desempeno-altos-de-usaquen-2-4semanas-2026-12-13.pdf",
    );
  });

  it("con un nombre sin letras usa «conjunto»", () => {
    expect(nombreArchivoDesempeno("***", 8, new Date("2026-01-02T00:00:00Z"))).toBe(
      "desempeno-conjunto-8semanas-2026-01-02.pdf",
    );
  });
});
