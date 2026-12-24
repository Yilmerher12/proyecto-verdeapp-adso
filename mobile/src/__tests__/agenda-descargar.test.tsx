import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { File } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { renderRouter } from "expo-router/testing-library";

import { rangoDelPeriodo } from "@/agenda/reglas";
import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { fechaDeSelector } from "@/comunicados/reglas";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? El calendario, el almacenamiento de archivos y el menú de compartir son código nativo y no existen en Jest: se cambian por
//       funciones que anotan lo que se les pide (el calendario «elige» la fecha de `mockFecha`).
// ¿Para qué? Así se prueba lo nuestro: qué se cuenta y se pide al backend, cómo se llama el archivo y qué se comparte.
let mockFecha = new Date();
jest.mock("@react-native-community/datetimepicker", () => {
  const { Pressable, Text } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: ({ onValueChange }: { onValueChange: (e: { type: string }, f: Date) => void }) => (
      <Pressable
        accessibilityLabel="Calendario"
        onPress={() => onValueChange({ type: "set" }, mockFecha)}
      >
        <Text>calendario</Text>
      </Pressable>
    ),
  };
});
jest.mock("expo-file-system", () => ({
  Paths: { cache: "file:///cache/" },
  File: jest.fn().mockImplementation((carpeta: string, nombre: string) => ({
    uri: `${carpeta}${nombre}`,
    create: jest.fn(),
    write: jest.fn(async () => undefined),
  })),
}));
jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));

// ¿Qué? Pruebas de la hoja «Descargar agenda»: formato, período, qué temas incluir, el conteo previo y la descarga.
// ¿Para qué? Un archivo del conjunto o del período equivocado va al acta del comité; uno vacío o que pasa del máximo, no sirve.
// ¿Impacto? Se entra desde el botón «Descargar» de la lista, como en la app; el backend está simulado y las peticiones se anotan.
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
let conteo: { status: number; data?: unknown } = { status: 200, data: { total: 12, maximo: 500 } };
let archivo: { status: number; data?: unknown } = { status: 200, data: bytesDe("%PDF-1.4") };

async function abrir(url = "/admin-conjunto/agenda") {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "/historial/conteo")) return conteo;
    if (esRuta(config, "/historial/pdf") || esRuta(config, "/historial/csv")) return archivo;
    if (esRuta(config, "/agenda/archivadas")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "/agenda")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [CONJUNTO] };
    if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
      return { status: 200, data: [] };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: url });
  const usuario = userEvent.setup();
  await usuario.press(await screen.findByRole("button", { name: "Descargar agenda" }));
  await screen.findByText("Formato");
  return usuario;
}

const conteos = () => llamadas.filter((c) => esRuta(c, "/historial/conteo"));
const bajadas = () =>
  llamadas.filter((c) => esRuta(c, "/historial/pdf") || esRuta(c, "/historial/csv"));
const descargar = () => screen.getByRole("button", { name: "Descargar" });

async function elegirPeriodo(usuario: ReturnType<typeof userEvent.setup>, nombre: string) {
  await usuario.press(screen.getByRole("button", { name: /^Período:/ }));
  await usuario.press(await screen.findByRole("radio", { name: nombre }));
}

describe("Hoja «Descargar agenda»", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
    conteo = { status: 200, data: { total: 12, maximo: 500 } };
    archivo = { status: 200, data: bytesDe("%PDF-1.4") };
    mockFecha = new Date(2026, 10, 2, 12);
  });

  it("empieza en PDF, todo el historial y los temas por tratar, y cuenta cuántos saldrían", async () => {
    await abrir();

    expect(await screen.findByText("Se descargarán 12 temas.")).toBeOnTheScreen();
    expect(screen.getByText("Máximo 500 temas por archivo.")).toBeOnTheScreen();
    expect(conteos()).toHaveLength(1);
    expect(conteos()[0].url).toContain("/mis-conjuntos/c-a/agenda/historial/conteo");
    expect(conteos()[0].params).toEqual({ estado: "PENDIENTE" });
  });

  it("con un solo tema dice «tema» en singular", async () => {
    conteo = { status: 200, data: { total: 1, maximo: 500 } };
    await abrir();

    expect(await screen.findByText("Se descargará 1 tema.")).toBeOnTheScreen();
  });

  it("baja el PDF con el nombre del conjunto y abre el menú de compartir", async () => {
    const usuario = await abrir();
    await screen.findByText("Se descargarán 12 temas.");

    await usuario.press(descargar());

    expect(await screen.findByText("Archivo descargado.")).toBeOnTheScreen();
    expect(bajadas()[0].url).toContain("/mis-conjuntos/c-a/agenda/historial/pdf");
    expect(bajadas()[0].params).toEqual({ estado: "PENDIENTE" });
    expect(bajadas()[0].responseType).toBe("arraybuffer");
    expect(File).toHaveBeenCalledWith(
      "file:///cache/",
      "historial-agenda-torres-del-sol-inicio_hoy.pdf",
    );
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      "file:///cache/historial-agenda-torres-del-sol-inicio_hoy.pdf",
      { mimeType: "application/pdf", dialogTitle: "Descargar agenda" },
    );
  });

  it("con CSV pide el CSV y lo comparte como texto", async () => {
    archivo = { status: 200, data: bytesDe("a,b") };
    const usuario = await abrir();
    await usuario.press(screen.getByRole("radio", { name: /CSV \(Excel\)/ }));
    await screen.findByText("Se descargarán 12 temas.");

    await usuario.press(descargar());

    await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalledTimes(1));
    expect(bajadas()[0].url).toContain("/historial/csv");
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      "file:///cache/historial-agenda-torres-del-sol-inicio_hoy.csv",
      expect.objectContaining({ mimeType: "text/csv" }),
    );
  });

  it("«Este mes» cuenta y descarga con el primero y el último día del mes de Bogotá", async () => {
    const usuario = await abrir();
    await screen.findByText("Se descargarán 12 temas.");

    await elegirPeriodo(usuario, "Este mes");

    const esperado = rangoDelPeriodo("ESTE_MES", { desde: "", hasta: "" });
    await waitFor(() => expect(conteos()).toHaveLength(2));
    expect(conteos()[1].params).toEqual({ estado: "PENDIENTE", ...esperado });
    await screen.findByText("Se descargarán 12 temas.");
    await usuario.press(descargar());
    await waitFor(() => expect(bajadas()).toHaveLength(1));
    expect(bajadas()[0].params).toEqual({ estado: "PENDIENTE", ...esperado });
  });

  it("cambiar los temas a «Archivadas» vuelve a contar con ese estado", async () => {
    const usuario = await abrir();
    await screen.findByText("Se descargarán 12 temas.");

    await usuario.press(screen.getByRole("radio", { name: /Archivadas/ }));

    await waitFor(() => expect(conteos()).toHaveLength(2));
    expect(conteos()[1].params).toEqual({ estado: "ARCHIVADA" });
  });

  it("«Personalizado» pide las dos fechas, no cuenta hasta tenerlas y las manda al elegirlas", async () => {
    const usuario = await abrir();
    await screen.findByText("Se descargarán 12 temas.");

    await elegirPeriodo(usuario, "Personalizado");

    expect(screen.getByText("Elige las dos fechas para descargar.")).toBeOnTheScreen();
    expect(descargar()).toBeDisabled();
    expect(screen.queryByText("Se descargarán 12 temas.")).not.toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: /Desde/ }));
    await usuario.press(screen.getByLabelText("Calendario"));
    mockFecha = new Date(2026, 10, 20, 12);
    await usuario.press(screen.getByRole("button", { name: /Hasta/ }));
    await usuario.press(screen.getAllByLabelText("Calendario").at(-1)!);

    expect(await screen.findByText("Se descargarán 12 temas.")).toBeOnTheScreen();
    expect(conteos().at(-1)?.params).toEqual({
      estado: "PENDIENTE",
      desde: fechaDeSelector(new Date(2026, 10, 2, 12)),
      hasta: fechaDeSelector(new Date(2026, 10, 20, 12)),
    });
    expect(descargar()).toBeEnabled();
  });

  it("si «Hasta» queda antes que «Desde» lo dice y no descarga", async () => {
    const usuario = await abrir();
    await elegirPeriodo(usuario, "Personalizado");
    mockFecha = new Date(2026, 10, 20, 12);
    await usuario.press(screen.getByRole("button", { name: /Desde/ }));
    await usuario.press(screen.getByLabelText("Calendario"));
    mockFecha = new Date(2026, 10, 5, 12);
    await usuario.press(screen.getByRole("button", { name: /Hasta/ }));
    await usuario.press(screen.getAllByLabelText("Calendario").at(-1)!);

    expect(
      screen.getByText('La fecha "Hasta" no puede ser anterior a la fecha "Desde".'),
    ).toBeOnTheScreen();
    expect(descargar()).toBeDisabled();
  });

  it("si pasa del máximo avisa y no deja descargar", async () => {
    conteo = { status: 200, data: { total: 620, maximo: 500 } };
    await abrir();

    expect(
      await screen.findByText(
        "Son 620 temas y el máximo por archivo es 500. Elige un período más corto o un solo tipo de temas.",
      ),
    ).toBeOnTheScreen();
    expect(descargar()).toBeDisabled();
  });

  it("si no hay temas con ese filtro no deja descargar", async () => {
    conteo = { status: 200, data: { total: 0, maximo: 500 } };
    await abrir();

    expect(await screen.findByText("Se descargarán 0 temas.")).toBeOnTheScreen();
    expect(descargar()).toBeDisabled();
  });

  it("si falla el conteo lo dice y no deja descargar", async () => {
    conteo = { status: 500 };
    await abrir();

    expect(
      await screen.findByText(
        "No se pudo contar los temas. Cambia un filtro para intentar de nuevo.",
      ),
    ).toBeOnTheScreen();
    expect(descargar()).toBeDisabled();
  });

  it("si el backend rechaza la descarga, muestra su motivo", async () => {
    archivo = {
      status: 422,
      data: bytesDe(JSON.stringify({ detail: "No hay temas en ese período." })),
    };
    const usuario = await abrir();
    await screen.findByText("Se descargarán 12 temas.");

    await usuario.press(descargar());

    expect(await screen.findByText("No hay temas en ese período.")).toBeOnTheScreen();
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
    expect(screen.queryByText("Archivo descargado.")).not.toBeOnTheScreen();
  });

  it("no tiene botón «Cerrar» propio: se cierra tocando fuera", async () => {
    const usuario = await abrir();

    await usuario.press(screen.getByRole("button", { name: "Cerrar" }));

    await waitFor(() => expect(screen.queryByText("Formato")).not.toBeOnTheScreen());
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "/historial/conteo")) return conteo;
      if (esRuta(config, "/agenda")) return { status: 200, data: { items: [], total: 0 } };
      if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [CONJUNTO] };
      if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
        return { status: 200, data: [] };
      }
      return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
    });
    await renderRouter("./src/app", { initialUrl: "/admin-conjunto/agenda" });
    const usuario = userEvent.setup();

    await usuario.press(await screen.findByRole("button", { name: "Download agenda" }));

    expect(await screen.findByText("12 topics will be downloaded.")).toBeOnTheScreen();
  });
});
