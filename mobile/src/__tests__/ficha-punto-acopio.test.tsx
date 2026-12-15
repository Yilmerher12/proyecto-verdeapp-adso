import "@testing-library/react-native/matchers";

import { Linking } from "react-native";
import { screen, userEvent } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { enlaceDeCorreo, enlaceDeLlamada, enlaceDeMapas } from "@/directorio/enlaces";
import i18n from "@/i18n";
import { simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));

// ¿Qué? Pruebas de la ficha de un punto de acopio: datos, «Cómo llegar», «Copiar dirección», teléfono y línea de la UAESP, foto
//       segura y los enlaces que se arman.
// ¿Para qué? La ficha la usan el Residente y el Reciclador, y después el Administrador del Sistema. Un dato raro del servidor no
//           debe abrir nada que no sea Google Maps, el marcador o el correo.
// ¿Impacto? Se entra con una sesión guardada y se usa el router real; `Linking` y el portapapeles se espían.
const PUNTO = {
  id: "p1",
  nombre: "ECA Kennedy",
  direccion: "Carrera 84 # 11A-34",
  localidad: "Kennedy",
};

function ruta(extra: Record<string, string> = {}) {
  const params = new URLSearchParams({ ...PUNTO, ...extra });
  return `/punto-acopio?${params.toString()}`;
}

async function abrir(url: string, rol = 2) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular(() => ({ status: 200, data: perfilDePrueba({ role_id: rol }) }));
  await renderRouter("./src/app", { initialUrl: url });
}

describe("Ficha del punto de acopio", () => {
  let abrirEnlace: jest.SpyInstance;

  beforeEach(async () => {
    await i18n.changeLanguage("es");
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.mocked(Clipboard.setStringAsync).mockClear();
    abrirEnlace = jest.spyOn(Linking, "openURL").mockResolvedValue();
  });

  afterEach(() => abrirEnlace.mockRestore());

  it("muestra el nombre, la dirección y la localidad", async () => {
    await abrir(ruta());

    expect(await screen.findByText("ECA Kennedy")).toBeOnTheScreen();
    expect(screen.getByText("Carrera 84 # 11A-34")).toBeOnTheScreen();
    expect(screen.getByText("Kennedy")).toBeOnTheScreen();
  });

  it("«Cómo llegar» abre Google Maps con la dirección y la localidad", async () => {
    await abrir(ruta());

    await userEvent.press(await screen.findByRole("button", { name: /Cómo llegar a ECA Kennedy/ }));

    expect(abrirEnlace).toHaveBeenCalledWith(enlaceDeMapas("Carrera 84 # 11A-34", "Kennedy"));
    expect(abrirEnlace.mock.calls[0][0]).toContain("google.com/maps/search");
  });

  it("«Copiar dirección» la copia y lo avisa", async () => {
    await abrir(ruta());

    await userEvent.press(await screen.findByRole("button", { name: "Copiar dirección" }));

    expect(Clipboard.setStringAsync).toHaveBeenCalledWith("Carrera 84 # 11A-34");
    expect((await screen.findAllByText("Dirección copiada")).length).toBeGreaterThan(0);
  });

  it("con teléfono lo muestra y lo llama al tocarlo", async () => {
    await abrir(ruta({ telefono: "601 555 1234" }));

    await userEvent.press(await screen.findByRole("link", { name: "601 555 1234" }));

    expect(abrirEnlace).toHaveBeenCalledWith("tel:6015551234");
    expect(screen.queryByText("Sin teléfono publicado.")).toBeNull();
  });

  it("sin teléfono ofrece la línea general de la UAESP y aclara que no es la del punto", async () => {
    await abrir(ruta());

    expect(await screen.findByText("Sin teléfono publicado.")).toBeOnTheScreen();
    expect(screen.getByText(/no es la del punto/)).toBeOnTheScreen();
    await userEvent.press(screen.getByRole("link", { name: "601 3580400" }));
    expect(abrirEnlace).toHaveBeenCalledWith("tel:+576013580400");
  });

  it("sin encargado dice que lo opera la organización", async () => {
    await abrir(ruta());

    expect(await screen.findByText("La organización que opera la ECA")).toBeOnTheScreen();
  });

  it("con encargado y correo los muestra, con la nota de que el correo no está confirmado", async () => {
    await abrir(ruta({ encargado: "Ana Gómez", correo: "eca@correo.co" }));

    expect(await screen.findByText("Ana Gómez")).toBeOnTheScreen();
    await userEvent.press(screen.getByRole("link", { name: "eca@correo.co" }));
    expect(abrirEnlace).toHaveBeenCalledWith("mailto:eca@correo.co");
    expect(screen.getByText("Correo informativo, no confirmado por la UAESP.")).toBeOnTheScreen();
  });

  it("dibuja la foto solo si la ruta es segura", async () => {
    await abrir(ruta({ foto: "/uploads/adjuntos/eca.jpg" }));
    expect(await screen.findByLabelText("Foto de ECA Kennedy")).toBeOnTheScreen();
  });

  it("la foto se toca y se abre en el visor de la app", async () => {
    await abrir(ruta({ foto: "/uploads/adjuntos/eca.jpg" }));

    await userEvent
      .setup()
      .press(await screen.findByRole("button", { name: "Foto de ECA Kennedy" }));

    expect(await screen.findByLabelText("Imagen ampliada")).toBeOnTheScreen();
  });

  it.each(["/uploads/../secreto.jpg", "http://sitio.com/foto.jpg", "javascript:alert(1)"])(
    "no dibuja una foto no segura (%s)",
    async (foto) => {
      await abrir(ruta({ foto }));
      await screen.findByText("ECA Kennedy");

      expect(screen.queryByLabelText("Foto de ECA Kennedy")).toBeNull();
    },
  );

  it("sin datos del punto avisa que no está disponible", async () => {
    await abrir("/punto-acopio");

    expect(await screen.findByText("Este punto ya no está disponible")).toBeOnTheScreen();
  });

  it("el Reciclador ve la misma ficha", async () => {
    await abrir(ruta(), 3);

    expect(await screen.findByText("ECA Kennedy")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir(ruta());

    expect(await screen.findByRole("button", { name: "Copy address" })).toBeOnTheScreen();
    expect(screen.getByText("No phone number published.")).toBeOnTheScreen();
  });
});

describe("enlaces del directorio", () => {
  it.each([
    ["601 555 1234", "tel:6015551234"],
    ["(601) 555-1234", "tel:6015551234"],
    ["+57 601 5551234", "tel:+576015551234"],
    ["no tiene", null],
    ["javascript:alert(1)", null],
    ["12", null],
    ["", null],
    [null, null],
  ])("teléfono %s -> %s", (entrada, esperado) => {
    expect(enlaceDeLlamada(entrada)).toBe(esperado);
  });

  it.each([
    ["eca@correo.co", "mailto:eca@correo.co"],
    ["sin-arroba", null],
    ["a b@c.co", null],
    ["", null],
    [undefined, null],
  ])("correo %s -> %s", (entrada, esperado) => {
    expect(enlaceDeCorreo(entrada)).toBe(esperado);
  });

  it("el enlace de mapas codifica la dirección y agrega Bogotá", () => {
    const enlace = enlaceDeMapas("Cra 84 # 11A-34", "Kennedy");
    expect(enlace).toBe(
      "https://www.google.com/maps/search/?api=1&query=Cra%2084%20%23%2011A-34%2C%20Kennedy%2C%20Bogot%C3%A1%2C%20Colombia",
    );
  });
});
