import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? El selector de imágenes se simula: en Jest no hay cámara ni galería.
jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
const picker = jest.mocked(ImagePicker);
const FOTO = {
  uri: "file:///cache/foto.jpg",
  fileName: "foto.jpg",
  mimeType: "image/jpeg",
  fileSize: 200_000,
  width: 400,
  height: 400,
};

// ¿Qué? Pruebas del formulario «Agregar tema»: qué se manda al servidor, la foto de soporte y qué pasa si el guardado falla.
// ¿Para qué? Un tema que se pierde al fallar el guardado, o con la foto de otro intento, hace que el comité llegue sin el punto a tratar.
// ¿Impacto? Se entra desde el botón «+ Agregar tema» de la lista, como en la app; el backend está simulado.
const CONJUNTO_A = {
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
const CONJUNTO_B = {
  ...CONJUNTO_A,
  id_conjunto_residencial: "c-b",
  nombre_conjunto: "Villa Verde",
};

let conjuntos: (typeof CONJUNTO_A)[] = [];
let respuestaCrear: { status: number; data?: unknown } = { status: 201, data: {} };
let creados: { texto: string }[] = [];

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "post" && esRuta(config, "uploads/adjunto")) {
      return { status: 201, data: { url: "/uploads/adjuntos/a1.jpg" } };
    }
    if (config.method === "post" && esRuta(config, "/agenda")) {
      if (respuestaCrear.status === 201) creados.push(JSON.parse(config.data));
      return respuestaCrear;
    }
    if (esRuta(config, "/agenda/archivadas")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "/agenda")) {
      return {
        status: 200,
        data: {
          items: creados.length
            ? [
                {
                  id: "n1",
                  texto: creados[0].texto,
                  url_evidencia: null,
                  estado: "PENDIENTE",
                  created_at: "2026-12-13T15:00:00Z",
                  archivado_en: null,
                },
              ]
            : [],
          total: creados.length,
        },
      };
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: conjuntos };
    if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
      return { status: 200, data: [] };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto/agenda" });
  const usuario = userEvent.setup();
  await usuario.press(await screen.findByRole("button", { name: /Agregar tema/ }));
  await screen.findByLabelText("Tema");
  return usuario;
}

const subidas = () => llamadas.filter((c) => c.method === "post" && esRuta(c, "uploads/adjunto"));
const envios = () =>
  llamadas.filter((c) => c.method === "post" && esRuta(c, "/agenda") && !esRuta(c, "uploads"));

async function adjuntar(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.press(await screen.findByRole("button", { name: "Adjuntar imagen" }));
  await usuario.press(screen.getByRole("button", { name: "Elegir de la galería" }));
}

describe("Agregar tema a la agenda", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.restoreAllMocks();
    jest.clearAllMocks();
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [FOTO] } as never);
    conjuntos = [CONJUNTO_A];
    respuestaCrear = { status: 201, data: {} };
    creados = [];
  });

  it("guarda el tema con el texto sin espacios sobrantes, vuelve a la lista y avisa", async () => {
    const usuario = await abrir();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();

    await usuario.type(screen.getByLabelText("Tema"), "  Arreglar la puerta del sótano  ");
    await usuario.press(screen.getByRole("button", { name: "Guardar tema" }));

    expect(await screen.findByText("Tema agregado.")).toBeOnTheScreen();
    expect(envios()).toHaveLength(1);
    expect(envios()[0].url).toContain("/mis-conjuntos/c-a/agenda");
    expect(JSON.parse(envios()[0].data)).toEqual({
      texto: "Arreglar la puerta del sótano",
      url_evidencia: null,
    });
    expect(await screen.findByText("Arreglar la puerta del sótano")).toBeOnTheScreen();
  });

  it("con dos conjuntos agrega al que estaba elegido en la lista", async () => {
    conjuntos = [CONJUNTO_A, CONJUNTO_B];
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    const usuario = await abrir();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();

    await usuario.type(screen.getByLabelText("Tema"), "Pintar el pasillo");
    await usuario.press(screen.getByRole("button", { name: "Guardar tema" }));

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(envios()[0].url).toContain("/mis-conjuntos/c-a/agenda");
  });

  it("sin texto «Guardar tema» está apagado y no se envía nada", async () => {
    const usuario = await abrir();
    expect(screen.getByRole("button", { name: "Guardar tema" })).toBeDisabled();

    await usuario.type(screen.getByLabelText("Tema"), "   ");

    expect(screen.getByRole("button", { name: "Guardar tema" })).toBeDisabled();
    expect(envios()).toHaveLength(0);
  });

  it("muestra el contador de caracteres", async () => {
    const usuario = await abrir();

    await usuario.type(screen.getByLabelText("Tema"), "Hola");

    expect(screen.getByText("4/1000")).toBeOnTheScreen();
  });

  it("sube la foto al elegirla y la manda con el tema", async () => {
    const usuario = await abrir();
    await adjuntar(usuario);
    expect(await screen.findByLabelText("Vista previa de la imagen adjunta")).toBeOnTheScreen();
    expect(subidas()).toHaveLength(1);

    await usuario.type(screen.getByLabelText("Tema"), "Arreglar la puerta");
    await usuario.press(screen.getByRole("button", { name: "Guardar tema" }));

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(JSON.parse(envios()[0].data).url_evidencia).toBe("/uploads/adjuntos/a1.jpg");
  });

  it("si el guardado falla muestra el motivo y conserva el texto", async () => {
    respuestaCrear = { status: 422, data: { detail: "El texto es demasiado largo." } };
    const usuario = await abrir();
    await usuario.type(screen.getByLabelText("Tema"), "Arreglar la puerta");

    await usuario.press(screen.getByRole("button", { name: "Guardar tema" }));

    expect(await screen.findByText("El texto es demasiado largo.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Tema").props.value).toBe("Arreglar la puerta");
    expect(screen.getByRole("button", { name: "Guardar tema" })).toBeEnabled();
  });

  it("«Cancelar» sin nada escrito sale sin preguntar", async () => {
    const usuario = await abrir();

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(await screen.findByRole("tab", { name: "Archivadas" })).toBeOnTheScreen();
    expect(screen.queryByTestId("ventana-confirmacion")).toBeNull();
  });

  it("«Cancelar» con texto pregunta, y «Seguir editando» lo conserva", async () => {
    const usuario = await abrir();
    await usuario.type(screen.getByLabelText("Tema"), "Algo");

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByText("¿Descartar los cambios?")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Seguir editando" }));

    expect(screen.getByLabelText("Tema").props.value).toBe("Algo");
  });

  it("al descartar sale sin guardar y al volver a entrar el formulario está vacío", async () => {
    const usuario = await abrir();
    await usuario.type(screen.getByLabelText("Tema"), "Algo");
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    await usuario.press(screen.getByRole("button", { name: "Sí, descartar" }));

    expect(await screen.findByRole("tab", { name: "Archivadas" })).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: /Agregar tema/ }));
    expect((await screen.findByLabelText("Tema")).props.value).toBe("");
    expect(envios()).toHaveLength(0);
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "/agenda")) return { status: 200, data: { items: [], total: 0 } };
      if (esRuta(config, "conjunto-panel/mis-conjuntos"))
        return { status: 200, data: [CONJUNTO_A] };
      if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
        return { status: 200, data: [] };
      }
      return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
    });
    await renderRouter("./src/app", {
      initialUrl: "/admin-conjunto/nuevo-tema-agenda?conjunto=c-a",
    });

    expect(await screen.findByRole("button", { name: "Save topic" })).toBeOnTheScreen();
  });
});
