import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? El selector de fotos y la cámara se simulan: en Jest no hay cámara ni galería.
jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
const picker = jest.mocked(ImagePicker);

// ¿Qué? Pruebas de las fotos de evidencia del formulario de auditoría: agregar con galería o cámara, quitar, el tope de 3, los
//       archivos rechazados (tipo o peso), el permiso de la cámara, y que con todo completo el botón se habilite.
// ¿Para qué? Sin foto no se puede auditar; una foto mala no debe llegar al envío.
// ¿Impacto? Las fotos solo viven en la pantalla (no se suben todavía). Se entra con sesión guardada y el backend simulado.
let contador = 0;
const foto = (extra: Record<string, unknown> = {}) => ({
  uri: `file:///cache/foto-${++contador}.jpg`,
  fileName: `foto-${contador}.jpg`,
  mimeType: "image/jpeg",
  fileSize: 200_000,
  width: 400,
  height: 400,
  ...extra,
});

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
    return { status: 200, data: perfilDePrueba({ role_id: 3 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/reciclador/auditar" });
  await screen.findByText(i18n.t("auditorias.form.fotosLabel"));
}

// ¿Qué? Toca «Agregar foto» y elige una fila de la hoja inferior; espera a que el selector (simulado) se abra, porque se abre cuando la hoja
//       termina de bajar.
async function agregar(
  usuario: ReturnType<typeof userEvent.setup>,
  opcion: string,
  nombre: string,
) {
  const abierto =
    opcion === "Tomar foto" ? picker.requestCameraPermissionsAsync : picker.launchImageLibraryAsync;
  const antes = abierto.mock.calls.length;
  await usuario.press(screen.getByRole("button", { name: nombre }));
  await usuario.press(await screen.findByRole("button", { name: opcion }));
  await waitFor(() => expect(abierto.mock.calls.length).toBe(antes + 1));
  await act(async () => {});
}
const galeria = (usuario: ReturnType<typeof userEvent.setup>, nombre = "Agregar foto") =>
  agregar(usuario, "Elegir de la galería", nombre);

describe("Fotos de evidencia de la auditoría", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchImageLibraryAsync.mockImplementation(
      async () => ({ canceled: false, assets: [foto()] }) as never,
    );
    picker.launchCameraAsync.mockImplementation(
      async () => ({ canceled: false, assets: [foto()] }) as never,
    );
  });

  it("empieza sin fotos, con «Agregar foto» y la regla de formato y peso", async () => {
    await abrir();

    expect(screen.getByRole("button", { name: "Agregar foto" })).toBeOnTheScreen();
    expect(screen.getByText("JPG, PNG o WEBP — máximo 5 MB cada una.")).toBeOnTheScreen();
    expect(screen.queryByLabelText(/Foto \d de evidencia/)).toBeNull();
  });

  it("agrega una foto de la galería y ofrece «Agregar otra foto»", async () => {
    await abrir();
    const usuario = userEvent.setup();

    await galeria(usuario);

    expect(await screen.findByLabelText("Foto 1 de evidencia")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Agregar otra foto" })).toBeOnTheScreen();
  });

  it("agrega una foto con la cámara", async () => {
    await abrir();
    const usuario = userEvent.setup();

    await agregar(usuario, "Tomar foto", "Agregar foto");

    expect(await screen.findByLabelText("Foto 1 de evidencia")).toBeOnTheScreen();
    expect(picker.requestCameraPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it("sin permiso de la cámara lo explica y no agrega nada", async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false } as never);
    await abrir();
    const usuario = userEvent.setup();

    await agregar(usuario, "Tomar foto", "Agregar foto");

    expect(
      await screen.findByText(/VerdeApp necesita permiso para usar la cámara/),
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText("Foto 1 de evidencia")).toBeNull();
  });

  it("si cancela la selección no cambia nada", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: [] } as never);
    await abrir();
    const usuario = userEvent.setup();

    await galeria(usuario);

    expect(screen.queryByLabelText("Foto 1 de evidencia")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("rechaza un archivo que no es JPG, PNG o WEBP", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [foto({ uri: "file:///cache/doc.gif", mimeType: "image/gif", fileName: "doc.gif" })],
    } as never);
    await abrir();
    const usuario = userEvent.setup();

    await galeria(usuario);

    expect(await screen.findByText("La foto debe ser JPG, PNG o WEBP.")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Foto 1 de evidencia")).toBeNull();
  });

  it("rechaza una foto de más de 5 MB", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [foto({ fileSize: 6 * 1024 * 1024 })],
    } as never);
    await abrir();
    const usuario = userEvent.setup();

    await galeria(usuario);

    expect(await screen.findByText("La foto no puede superar 5 MB.")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Foto 1 de evidencia")).toBeNull();
  });

  it("«Quitar» borra esa foto y deja las demás", async () => {
    await abrir();
    const usuario = userEvent.setup();
    await galeria(usuario);
    await galeria(usuario, "Agregar otra foto");
    expect(await screen.findByLabelText("Foto 2 de evidencia")).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Quitar la foto 1" }));

    expect(screen.getByLabelText("Foto 1 de evidencia")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Foto 2 de evidencia")).toBeNull();
  });

  it("con 3 fotos ya no deja agregar y lo dice", async () => {
    await abrir();
    const usuario = userEvent.setup();
    await galeria(usuario);
    await galeria(usuario, "Agregar otra foto");
    await galeria(usuario, "Agregar otra foto");

    expect(await screen.findByLabelText("Foto 3 de evidencia")).toBeOnTheScreen();
    expect(screen.getByText("Ya adjuntaste el máximo de 3 fotos.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Agregar otra foto" })).toBeNull();
  });

  it("con conjunto, nivel, tema y una foto el botón queda listo para enviar", async () => {
    await abrir();
    const usuario = userEvent.setup();
    expect(screen.getByRole("button", { name: "Enviar auditoría" })).toBeDisabled();

    await usuario.press(screen.getByRole("radio", { name: "Regular" }));
    await usuario.press(
      screen.getByRole("button", { name: "Tema relacionado: Selecciona un tema..." }),
    );
    await usuario.press(await screen.findByText("Cómo preparar el material"));
    await galeria(usuario);

    expect(await screen.findByRole("button", { name: "Enviar auditoría" })).toBeEnabled();
  });

  it("al quitar la única foto el botón vuelve a pedir completar", async () => {
    await abrir();
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole("radio", { name: "Bueno" }));
    await usuario.press(
      screen.getByRole("button", { name: "Tema relacionado: Selecciona un tema..." }),
    );
    await usuario.press(await screen.findByText("Cómo preparar el material"));
    await galeria(usuario);
    await screen.findByRole("button", { name: "Enviar auditoría" });

    await usuario.press(screen.getByRole("button", { name: "Quitar la foto 1" }));

    expect(screen.getByRole("button", { name: "Enviar auditoría" })).toBeDisabled();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir();
    await screen.findByText("Photos");

    expect(screen.getByRole("button", { name: "Add photo" })).toBeOnTheScreen();
    expect(screen.getByText("JPG, PNG, or WEBP — 5 MB max each.")).toBeOnTheScreen();
  });
});
