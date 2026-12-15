import "@testing-library/react-native/matchers";

import { render, screen, userEvent } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";

import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { VisorDeImagenProvider } from "@/components/VisorDeImagen";
import i18n from "@/i18n";

// ¿Qué? Pruebas de la miniatura común de imágenes: qué se dibuja según la ruta y qué pasa al tocarla.
// ¿Para qué? Que toda imagen publicada se vea y se abra igual (issue #842): una imagen es una miniatura tocable que abre el visor; un
//           enlace o documento queda como botón «Ver adjunto» que abre el navegador; una ruta no segura no dibuja nada.
// ¿Impacto? Se prueba dentro del proveedor del visor. El navegador del teléfono (`expo-web-browser`) se cambia por una función de prueba.
jest.mock("expo-web-browser", () => ({
  openBrowserAsync: jest.fn(async () => ({ type: "opened" })),
}));

async function abrir(ruta: string | null, etiqueta?: string) {
  await render(
    <VisorDeImagenProvider>
      <MiniaturaImagen etiqueta={etiqueta} ruta={ruta} />
    </VisorDeImagenProvider>,
  );
  return userEvent.setup();
}

describe("miniatura de imagen", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });
  beforeEach(() => jest.mocked(WebBrowser.openBrowserAsync).mockClear());

  it("una imagen se ve como miniatura tocable y abre el visor, sin botón «Ver adjunto»", async () => {
    const usuario = await abrir("/uploads/adjuntos/foto.png");
    expect(screen.queryByText("Ver adjunto")).toBeNull();

    await usuario.press(screen.getByRole("button", { name: "Ampliar imagen" }));
    expect(await screen.findByLabelText("Imagen ampliada")).toBeOnTheScreen();
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
  });

  it("usa la etiqueta que le da la pantalla para los lectores de pantalla", async () => {
    await abrir("/uploads/adjuntos/foto.webp", "Foto 2 de la auditoría");
    expect(screen.getByRole("button", { name: "Foto 2 de la auditoría" })).toBeOnTheScreen();
  });

  it("un documento queda como botón «Ver adjunto» y se abre con el navegador", async () => {
    const usuario = await abrir("/uploads/adjuntos/acta.pdf");
    await usuario.press(screen.getByRole("button", { name: "Ver adjunto" }));
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText("Imagen ampliada")).toBeNull();
  });

  it("un enlace https que no es imagen también queda como botón", async () => {
    await abrir("https://sitio.com/documento");
    expect(screen.getByRole("button", { name: "Ver adjunto" })).toBeOnTheScreen();
  });

  it.each(["/uploads/../secreto.png", "http://sitio.com/a.png", "/uploads/%2e%2e/a.png", null, ""])(
    "una ruta no segura o vacía (%s) no dibuja nada",
    async (ruta) => {
      await abrir(ruta);
      expect(screen.queryByRole("button")).toBeNull();
    },
  );
});
