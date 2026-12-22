import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import * as ImagePicker from "expo-image-picker";

import { registrarAlExpirarSesion } from "@/api/cliente";
import type { Perfil } from "@/auth/SesionProvider";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del cambio de foto de perfil: elegir de la galería o de la cámara, el permiso, el envío y los
//       errores.
// ¿Para qué? Que se mande el campo `archivo` que espera el backend, que una imagen que no cumple las reglas no
//           se envíe, que la foto nueva se vea al terminar y que un fallo deje reintentar.
// ¿Impacto? El selector de imágenes y la ventana de opciones se simulan: en Jest no hay cámara ni galería. Lo que
//           ve la persona al elegir en el teléfono se prueba a mano.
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

async function abrir(cambios: Partial<Perfil> = {}, subida: { status: number } = { status: 201 }) {
  let foto: string | null = null;
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "post" && esRuta(config, "foto-perfil")) {
      if (subida.status === 201) foto = "/uploads/perfiles/nueva.jpg";
      return subida.status === 201
        ? { status: 201, data: { url: "/uploads/perfiles/nueva.jpg" } }
        : { status: subida.status, data: { detail: "El archivo no es una imagen válida." } };
    }
    return { status: 200, data: perfilDePrueba({ foto_perfil_url: foto, ...cambios }) };
  });
  await renderRouter("./src/app", { initialUrl: "/perfil" });
  await screen.findByText("Información personal");
  return userEvent.setup();
}

// ¿Qué? Toca la foto («Cambiar foto de perfil») y elige una fila de la hoja inferior. El selector se abre cuando la hoja termina de
//       bajar, así que cada prueba espera lo que necesita con `waitFor`.
async function elegirOpcion(usuario: ReturnType<typeof userEvent.setup>, opcion: string) {
  await usuario.press(screen.getByRole("button", { name: "Cambiar foto de perfil" }));
  await usuario.press(await screen.findByRole("button", { name: opcion }));
}

describe("cambiar la foto de perfil", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.restoreAllMocks();
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
  });

  it("elige de la galería, envía el campo «archivo» y muestra la foto nueva", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [FOTO] } as never);
    const usuario = await abrir();
    expect(screen.getByText("AP", { includeHiddenElements: true })).toBeOnTheScreen();

    await elegirOpcion(usuario, "Elegir de la galería");

    await waitFor(() =>
      expect(screen.queryByText("AP", { includeHiddenElements: true })).toBeNull(),
    );
    const pedido = llamadas.find((c) => c.method === "post" && esRuta(c, "foto-perfil"));
    expect([...(pedido?.data as FormData).keys()]).toEqual(["archivo"]);
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: true, aspect: [1, 1] }),
    );
  });

  it("con la cámara pide permiso y, si lo niegan, lo explica y no abre la cámara", async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false } as never);
    const usuario = await abrir();

    await elegirOpcion(usuario, "Tomar foto");

    expect(await screen.findByText(/necesita permiso para usar la cámara/)).toBeOnTheScreen();
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it("con permiso, la cámara envía la foto", async () => {
    picker.launchCameraAsync.mockResolvedValue({ canceled: false, assets: [FOTO] } as never);
    const usuario = await abrir();

    await elegirOpcion(usuario, "Tomar foto");

    await waitFor(() =>
      expect(llamadas.some((c) => c.method === "post" && esRuta(c, "foto-perfil"))).toBe(true),
    );
  });

  it("si la persona cancela el selector no se envía nada", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null } as never);
    const usuario = await abrir();

    await elegirOpcion(usuario, "Elegir de la galería");

    await waitFor(() => expect(picker.launchImageLibraryAsync).toHaveBeenCalled());
    expect(llamadas.some((c) => esRuta(c, "foto-perfil"))).toBe(false);
  });

  it("una imagen que no es JPG, PNG o WEBP se rechaza sin enviarla", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ ...FOTO, uri: "file:///x/foto.gif", fileName: "foto.gif", mimeType: "image/gif" }],
    } as never);
    const usuario = await abrir();

    await elegirOpcion(usuario, "Elegir de la galería");

    expect(await screen.findByText("La foto debe ser JPG, PNG o WEBP.")).toBeOnTheScreen();
    expect(llamadas.some((c) => esRuta(c, "foto-perfil"))).toBe(false);
  });

  it("una imagen de más de 5 MB se rechaza sin enviarla", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ ...FOTO, fileSize: 6 * 1024 * 1024 }],
    } as never);
    const usuario = await abrir();

    await elegirOpcion(usuario, "Elegir de la galería");

    expect(await screen.findByText("La foto no puede superar 5 MB.")).toBeOnTheScreen();
    expect(llamadas.some((c) => esRuta(c, "foto-perfil"))).toBe(false);
  });

  it("si el backend rechaza la foto muestra su motivo y deja reintentar", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [FOTO] } as never);
    const usuario = await abrir({}, { status: 400 });

    await elegirOpcion(usuario, "Elegir de la galería");

    expect(await screen.findByText("El archivo no es una imagen válida.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
  });

  it("la foto es el botón: sube una hoja con «Tomar foto» y «Elegir de la galería», sin botón suelto", async () => {
    const usuario = await abrir();

    expect(screen.queryByText("Cambiar foto de perfil")).toBeNull();
    await usuario.press(screen.getByRole("button", { name: "Cambiar foto de perfil" }));

    expect(await screen.findByRole("button", { name: "Tomar foto" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Elegir de la galería" })).toBeOnTheScreen();
    expect(screen.queryByText("Quitar foto")).toBeNull();
  });

  it("el Administrador del Sistema también puede cambiar su foto", async () => {
    await abrir({ role_id: 1 });

    expect(screen.getByRole("button", { name: "Cambiar foto de perfil" })).toBeOnTheScreen();
  });
});
