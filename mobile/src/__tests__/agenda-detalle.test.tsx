import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import * as WebBrowser from "expo-web-browser";
import { Alert } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del detalle de un tema de la agenda: abrirlo desde la lista, archivar con «Deshacer», volver a «Por tratar», eliminar
//       con confirmación y qué pasa si el backend rechaza.
// ¿Para qué? Eliminar un tema sin querer lo pierde para siempre; archivarlo sí se recupera. Estas pruebas cuidan esa diferencia.
// ¿Impacto? Se llega tocando una tarjeta de la lista, como en la app; el backend está simulado y las peticiones se anotan.
jest.mock("expo-web-browser", () => ({
  openBrowserAsync: jest.fn(async () => ({ type: "opened" })),
}));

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

const tema = (
  id: string,
  texto: string,
  estado = "PENDIENTE",
  archivado_en: string | null = null,
  url_evidencia: string | null = null,
) => ({ id, texto, url_evidencia, estado, created_at: "2026-11-28T15:00:00Z", archivado_en });

let pendientes: ReturnType<typeof tema>[] = [];
let archivadas: ReturnType<typeof tema>[] = [];
let respuestaCambio: { status: number; data?: unknown } = { status: 200, data: {} };

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "patch" || config.method === "delete") return respuestaCambio;
    if (esRuta(config, "/agenda/archivadas")) {
      return { status: 200, data: { items: archivadas, total: archivadas.length } };
    }
    if (esRuta(config, "/agenda")) {
      return { status: 200, data: { items: pendientes, total: pendientes.length } };
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [CONJUNTO] };
    if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
      return { status: 200, data: [] };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto/agenda" });
  return userEvent.setup();
}

async function abrirTema(usuario: ReturnType<typeof userEvent.setup>, texto: string) {
  await usuario.press(await screen.findByLabelText(new RegExp(texto), {}, { timeout: 4000 }));
  return screen.findByRole("button", { name: /Eliminar tema/ });
}

async function responderAlerta(alerta: jest.SpyInstance, texto: string) {
  const botones = (alerta.mock.calls.at(-1)?.[2] ?? []) as {
    text?: string;
    onPress?: () => void;
  }[];
  await act(async () => botones.find((b) => b.text === texto)?.onPress?.());
}

const cambios = () => llamadas.filter((c) => c.method === "patch" || c.method === "delete");

describe("Detalle de un tema de la agenda", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    pendientes = [
      tema("t1", "Arreglar la puerta del sótano", "PENDIENTE", null, "/uploads/adjuntos/foto.jpg"),
      tema("t2", "Pintar el pasillo"),
    ];
    archivadas = [tema("t3", "Cambiar la bombilla", "ARCHIVADA", "2026-12-02T15:00:00Z")];
    respuestaCambio = { status: 200, data: {} };
  });

  it("muestra el texto completo, la fecha, el conjunto y los dos botones apilados", async () => {
    const usuario = await abrir();

    await abrirTema(usuario, "Arreglar la puerta");

    expect(screen.getByText("Arreglar la puerta del sótano")).toBeOnTheScreen();
    expect(screen.getByText("Creado 28/11/2026")).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Archivar" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Eliminar tema" })).toBeOnTheScreen();
  });

  it("la foto es una miniatura que se abre en el visor, sin botón «Ver foto»", async () => {
    const usuario = await abrir();
    await abrirTema(usuario, "Arreglar la puerta");

    expect(screen.queryByRole("button", { name: "Ver foto" })).not.toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Ampliar imagen" }));

    expect(await screen.findByLabelText("Imagen ampliada")).toBeOnTheScreen();
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
  });

  it("sin foto no hay miniatura", async () => {
    const usuario = await abrir();
    await abrirTema(usuario, "Pintar el pasillo");

    expect(screen.queryByRole("button", { name: "Ampliar imagen" })).not.toBeOnTheScreen();
  });

  it("archivar no pide confirmación: archiva, vuelve a la lista y ofrece «Deshacer»", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const usuario = await abrir();
    await abrirTema(usuario, "Arreglar la puerta");
    pendientes = [tema("t2", "Pintar el pasillo")];

    await usuario.press(screen.getByRole("button", { name: "Archivar" }));

    expect(alerta).not.toHaveBeenCalled();
    expect(
      await screen.findByText("Tema archivado. Lo encuentras en Archivadas."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Deshacer" })).toBeOnTheScreen();
    const patch = cambios()[0];
    expect(patch.method).toBe("patch");
    expect(patch.url).toContain("/mis-conjuntos/c-a/agenda/t1");
    expect(JSON.parse(patch.data)).toEqual({ estado: "ARCHIVADA" });
    await waitFor(() => expect(screen.queryByText("Arreglar la puerta del sótano")).toBeNull());
  });

  it("«Deshacer» devuelve el tema a «Por tratar»", async () => {
    const usuario = await abrir();
    await abrirTema(usuario, "Arreglar la puerta");
    await usuario.press(screen.getByRole("button", { name: "Archivar" }));
    await screen.findByRole("button", { name: "Deshacer" });

    await usuario.press(screen.getByRole("button", { name: "Deshacer" }));

    await waitFor(() => expect(cambios().length).toBe(2));
    expect(cambios()[1].url).toContain("/agenda/t1");
    expect(JSON.parse(cambios()[1].data)).toEqual({ estado: "PENDIENTE" });
    await waitFor(() => expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull());
  });

  it("«Deshacer» desaparece solo a los 6 segundos", async () => {
    jest.useFakeTimers();
    try {
      const usuario = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
      simular((config) => {
        if (config.method === "patch") return { status: 200, data: {} };
        if (esRuta(config, "/agenda")) {
          return { status: 200, data: { items: pendientes, total: pendientes.length } };
        }
        if (esRuta(config, "conjunto-panel/mis-conjuntos"))
          return { status: 200, data: [CONJUNTO] };
        if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
          return { status: 200, data: [] };
        }
        return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
      });
      await renderRouter("./src/app", { initialUrl: "/admin-conjunto/agenda" });
      await usuario.press(await screen.findByLabelText(/Arreglar la puerta/));
      await usuario.press(await screen.findByRole("button", { name: "Archivar" }));
      await screen.findByRole("button", { name: "Deshacer" });

      await act(async () => {
        jest.advanceTimersByTime(6100);
      });

      expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();
      expect(screen.getByText("Tema archivado. Lo encuentras en Archivadas.")).toBeOnTheScreen();
    } finally {
      jest.useRealTimers();
    }
  });

  it("un tema archivado ofrece «Volver a por tratar» y al restaurarlo vuelve a «Por tratar»", async () => {
    const usuario = await abrir();
    await screen.findByText("Pintar el pasillo");
    await usuario.press(screen.getByRole("tab", { name: "Archivadas" }));
    await abrirTema(usuario, "Cambiar la bombilla");
    expect(screen.getByText(/Archivado 2\/12\/2026/)).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Volver a por tratar" }));

    expect(await screen.findByText("Tema devuelto a Por tratar.")).toBeOnTheScreen();
    expect(JSON.parse(cambios()[0].data)).toEqual({ estado: "PENDIENTE" });
    expect(await screen.findByText("Pintar el pasillo")).toBeOnTheScreen();
  });

  it("eliminar pide confirmación y dice que se borra para siempre", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const usuario = await abrir();
    await abrirTema(usuario, "Pintar el pasillo");

    await usuario.press(screen.getByRole("button", { name: "Eliminar tema" }));

    expect(alerta).toHaveBeenCalledWith(
      "¿Eliminar este tema?",
      expect.stringContaining("Se borra para siempre"),
      expect.any(Array),
    );
    expect(cambios().length).toBe(0);
  });

  it("cancelar no elimina nada", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const usuario = await abrir();
    await abrirTema(usuario, "Pintar el pasillo");
    await usuario.press(screen.getByRole("button", { name: "Eliminar tema" }));

    await responderAlerta(alerta, "Cancelar");

    expect(cambios().length).toBe(0);
    expect(screen.getByRole("button", { name: "Eliminar tema" })).toBeOnTheScreen();
  });

  it("confirmar elimina, vuelve a la lista y avisa", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const usuario = await abrir();
    await abrirTema(usuario, "Pintar el pasillo");
    await usuario.press(screen.getByRole("button", { name: "Eliminar tema" }));
    pendientes = [pendientes[0]];

    await responderAlerta(alerta, "Sí, eliminar");

    expect(await screen.findByText("Tema eliminado.")).toBeOnTheScreen();
    expect(cambios()[0].method).toBe("delete");
    expect(cambios()[0].url).toContain("/mis-conjuntos/c-a/agenda/t2");
    await waitFor(() => expect(screen.queryByText("Pintar el pasillo")).toBeNull());
  });

  it("si el backend rechaza al archivar, se queda con el motivo y los botones disponibles", async () => {
    respuestaCambio = { status: 400, data: { detail: "Este tema ya fue archivado." } };
    const usuario = await abrir();
    await abrirTema(usuario, "Pintar el pasillo");

    await usuario.press(screen.getByRole("button", { name: "Archivar" }));

    expect(await screen.findByText("Este tema ya fue archivado.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Archivar" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Eliminar tema" })).toBeEnabled();
  });

  it("si falla al eliminar, dice que no se pudo y no cierra la pantalla", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    respuestaCambio = { status: 500 };
    const usuario = await abrir();
    await abrirTema(usuario, "Pintar el pasillo");
    await usuario.press(screen.getByRole("button", { name: "Eliminar tema" }));

    await responderAlerta(alerta, "Sí, eliminar");

    expect(await screen.findByRole("alert")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Eliminar tema" })).toBeEnabled();
  });

  it("sin tema elegido (se llegó directo) dice que ya no está disponible", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [CONJUNTO] };
      return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
    });
    await renderRouter("./src/app", { initialUrl: "/admin-conjunto/tema-agenda?id=desconocido" });

    expect(await screen.findByText("Tema no disponible")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    const usuario = await abrir();

    await usuario.press(await screen.findByLabelText(/Pintar el pasillo/));

    expect(await screen.findByRole("button", { name: "Archive" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Delete topic" })).toBeOnTheScreen();
  });
});
