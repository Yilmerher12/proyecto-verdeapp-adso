import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import { renderRouter } from "expo-router/testing-library";
import { router } from "expo-router";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import {
  esRuta,
  llamadas,
  reiniciarLlamadas,
  simular,
  type Respuesta,
} from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? El selector de fotos y la cámara se simulan: en Jest no hay cámara ni galería.
jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
const picker = jest.mocked(ImagePicker);

// ¿Qué? Pruebas del envío de la auditoría: la confirmación «No podrás editarla», el multipart con los campos y las fotos, el
//       aviso y la vuelta a «Auditorías», el formulario vacío para la siguiente, y los fallos (el servidor rechaza, sin conexión)
//       que conservan todo y dejan reintentar.
// ¿Para qué? Es la tarea semanal del Reciclador: un envío que pierde las fotos al fallar, o que se manda sin confirmar, es el
//           peor caso.
// ¿Impacto? Las respuestas del POST se dan en orden (una por intento). Se entra con sesión guardada y backend simulado.
let contador = 0;
const foto = () => ({
  uri: `file:///cache/foto-${++contador}.jpg`,
  fileName: `foto-${contador}.jpg`,
  mimeType: "image/jpeg",
  fileSize: 200_000,
  width: 400,
  height: 400,
});

let respuestasDelPost: Respuesta[] = [];

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "mis-conjuntos-autorizados")) {
      return {
        status: 200,
        data: [
          {
            id_conjunto_residencial: "c-a",
            nombre_conjunto: "Torres del Sol",
            direccion: "Calle 1",
            nombre_localidad: "Kennedy",
          },
        ],
      };
    }
    if (esRuta(config, "contenido-educativo")) {
      return {
        status: 200,
        data: [{ id_contenido: "l-9", id_categoria: "cat-t", titulo_tema: "Lavar envases" }],
      };
    }
    if (esRuta(config, "mias/ultimas")) return { status: 200, data: [] };
    if (esRuta(config, "categorias-educativas")) {
      return {
        status: 200,
        data: [
          {
            id_categoria: "cat-t",
            nombre: "Tipos de residuos y su preparación",
            nombre_corto: "Cómo preparar el material",
            auditable: true,
          },
        ],
      };
    }
    if (config.method === "post" && esRuta(config, "auditorias-conjunto")) {
      return respuestasDelPost.shift() ?? { status: 201, data: {} };
    }
    if (esRuta(config, "auditorias-conjunto/mias")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 3 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/reciclador/auditar?conjunto=c-a" });
  await screen.findByText(i18n.t("auditorias.form.fotosLabel"));
}

// ¿Qué? El botón que confirma en la ventana.
const confirmar = async () => screen.findByRole("button", { name: "Sí, enviar" });

const envios = () =>
  llamadas.filter((c) => c.method === "post" && esRuta(c, "auditorias-conjunto"));
const campos = (i = 0) => envios()[i].data as FormData;

async function agregarFoto(usuario: ReturnType<typeof userEvent.setup>, nombre: string) {
  const antes = picker.launchImageLibraryAsync.mock.calls.length;
  await usuario.press(screen.getByRole("button", { name: nombre }));
  await usuario.press(
    await screen.findByRole("button", { name: i18n.t("profile.photo.chooseFromGallery") }),
  );
  await waitFor(() => expect(picker.launchImageLibraryAsync.mock.calls.length).toBe(antes + 1));
  await act(async () => {});
}

// ¿Qué? Llena lo obligatorio: nivel Regular, un tema y una foto (más la descripción si se pide).
async function llenar(usuario: ReturnType<typeof userEvent.setup>, descripcion?: string) {
  await usuario.press(screen.getByRole("radio", { name: "Regular" }));
  await usuario.press(
    screen.getByRole("button", { name: "Tema relacionado: Selecciona un tema..." }),
  );
  await usuario.press(await screen.findByText("Cómo preparar el material"));
  if (descripcion)
    await usuario.type(screen.getByLabelText("Qué encontraste (opcional)"), descripcion);
  await agregarFoto(usuario, "Agregar foto");
  await screen.findByLabelText("Foto 1 de evidencia");
}

describe("Envío de la auditoría", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    respuestasDelPost = [];
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchImageLibraryAsync.mockImplementation(
      async () => ({ canceled: false, assets: [foto()] }) as never,
    );
  });

  it("antes de enviar pide confirmar y avisa que no se podrá editar", async () => {
    await abrir();
    const usuario = userEvent.setup();
    await llenar(usuario);

    await usuario.press(screen.getByRole("button", { name: "Enviar auditoría" }));

    expect(await screen.findByText("¿Enviar esta auditoría?")).toBeOnTheScreen();
    expect(
      screen.getByText(
        /Vas a calificar Cómo preparar el material como Regular en Torres del Sol\./,
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText(/Después de enviarla no podrás editarla\./)).toBeOnTheScreen();
    expect(envios()).toHaveLength(0);
  });

  it("«Cancelar» cierra la ventana sin enviar y conserva todo", async () => {
    await abrir();
    const usuario = userEvent.setup();
    await llenar(usuario);
    await usuario.press(screen.getByRole("button", { name: "Enviar auditoría" }));

    await usuario.press(screen.getAllByRole("button", { name: "Cancelar" }).at(-1)!);

    await waitFor(() => expect(screen.queryByText("¿Enviar esta auditoría?")).toBeNull());
    expect(envios()).toHaveLength(0);
    expect(screen.getByLabelText("Foto 1 de evidencia")).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "Regular" })).toBeSelected();
  });

  it("«¿Qué falló?» manda las lecciones marcadas", async () => {
    await abrir();
    const usuario = userEvent.setup();
    await llenar(usuario);

    await usuario.press(
      screen.getByRole("button", { name: "¿Qué falló? (opcional): Todo el tema" }),
    );
    await usuario.press(await screen.findByRole("checkbox", { name: "Lavar envases" }));
    await usuario.press(screen.getByRole("button", { name: "Listo" }));
    expect(screen.getByText("1 lección marcada")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Enviar auditoría" }));
    await usuario.press(await confirmar());

    await waitFor(() => expect(envios()).toHaveLength(1));
    await waitFor(() => expect(campos().getAll("ids_contenido")).toEqual(["l-9"]));
  });

  it("al confirmar envía los campos y las fotos, avisa y vuelve a «Auditorías»", async () => {
    await abrir();
    const usuario = userEvent.setup();
    await llenar(usuario, "Papel mojado");
    await agregarFoto(usuario, "Agregar otra foto");
    await usuario.press(screen.getByRole("button", { name: "Enviar auditoría" }));

    await usuario.press(await confirmar());

    await waitFor(() => expect(envios()).toHaveLength(1));
    const formulario = campos();
    expect(formulario.get("id_conjunto_residencial")).toBe("c-a");
    expect(formulario.get("nivel_desempeno")).toBe("REGULAR");
    expect(formulario.get("id_categoria")).toBe("cat-t");
    expect(formulario.get("descripcion")).toBe("Papel mojado");
    expect(formulario.getAll("evidencias")).toHaveLength(2);
    expect(await screen.findByText("Auditoría enviada.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/reciclador/auditorias");
  });

  it("sin descripción no manda ese campo", async () => {
    await abrir();
    const usuario = userEvent.setup();
    await llenar(usuario);
    await usuario.press(screen.getByRole("button", { name: "Enviar auditoría" }));

    await usuario.press(await confirmar());

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(campos().has("descripcion")).toBe(false);
  });

  it("si el servidor rechaza, dice el motivo, conserva todo y deja reintentar", async () => {
    respuestasDelPost = [
      {
        status: 400,
        data: { detail: "Ya enviaste la auditoría de esta semana en este conjunto." },
      },
    ];
    await abrir();
    const usuario = userEvent.setup();
    await llenar(usuario);
    await usuario.press(screen.getByRole("button", { name: "Enviar auditoría" }));
    await usuario.press(await confirmar());

    expect(
      await screen.findByText("Ya enviaste la auditoría de esta semana en este conjunto."),
    ).toBeOnTheScreen();
    expect(screen.getByText("¿Enviar esta auditoría?")).toBeOnTheScreen();
    expect(screen.getByLabelText("Foto 1 de evidencia")).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() => expect(envios()).toHaveLength(2));
    expect(campos(1).getAll("evidencias")).toHaveLength(1);
    expect(await screen.findByText("Auditoría enviada.")).toBeOnTheScreen();
  });

  it("sin conexión lo dice y deja reintentar sin volver a llenar", async () => {
    respuestasDelPost = ["sin-conexion"];
    await abrir();
    const usuario = userEvent.setup();
    await llenar(usuario);
    await usuario.press(screen.getByRole("button", { name: "Enviar auditoría" }));
    await usuario.press(await confirmar());

    expect(await screen.findByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
    expect(screen.getByRole("alert")).toBeOnTheScreen();
    expect(screen.getByLabelText("Foto 1 de evidencia")).toBeOnTheScreen();
  });

  it("al cancelar después de un fallo, el error de antes no vuelve a salir", async () => {
    respuestasDelPost = [{ status: 500, data: { detail: "El servidor falló." } }];
    await abrir();
    const usuario = userEvent.setup();
    await llenar(usuario);
    await usuario.press(screen.getByRole("button", { name: "Enviar auditoría" }));
    await usuario.press(await confirmar());
    await screen.findByText("El servidor falló.");

    await usuario.press(screen.getAllByRole("button", { name: "Cancelar" }).at(-1)!);
    await waitFor(() => expect(screen.queryByText("El servidor falló.")).toBeNull());
    await usuario.press(screen.getByRole("button", { name: "Enviar auditoría" }));

    expect(await screen.findByText("¿Enviar esta auditoría?")).toBeOnTheScreen();
    expect(screen.queryByText("El servidor falló.")).toBeNull();
  });

  it("después de enviar, el formulario queda vacío para la siguiente auditoría", async () => {
    await abrir();
    const usuario = userEvent.setup();
    await llenar(usuario);
    await usuario.press(screen.getByRole("button", { name: "Enviar auditoría" }));
    await usuario.press(await confirmar());
    await screen.findByText("Auditoría enviada.");

    await act(async () => router.navigate("/reciclador/auditar?conjunto=c-a"));

    expect(await screen.findByRole("button", { name: "Enviar auditoría" })).toBeDisabled();
    expect(screen.queryByLabelText("Foto 1 de evidencia")).toBeNull();
    expect(screen.getByRole("radio", { name: "Regular" })).not.toBeSelected();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir();
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole("radio", { name: "Fair" }));
    await usuario.press(screen.getByRole("button", { name: /^Related topic:/ }));
    await usuario.press(await screen.findByText("Cómo preparar el material"));
    await agregarFoto(usuario, "Add photo");
    await screen.findByLabelText("Evidence photo 1");

    await usuario.press(screen.getByRole("button", { name: "Submit audit" }));

    expect(await screen.findByText("Send this audit?")).toBeOnTheScreen();
    expect(screen.getByText(/Once sent, you won't be able to edit it\./)).toBeOnTheScreen();
  });
});
