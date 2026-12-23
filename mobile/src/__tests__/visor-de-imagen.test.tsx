import "@testing-library/react-native/matchers";

import { render, screen, userEvent, waitFor } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";
import { Text } from "react-native";

import { esImagen, urlDeArchivo } from "@/api/archivos";
import { useAbrirImagen, VisorDeImagenProvider } from "@/components/VisorDeImagen";
import i18n from "@/i18n";

// ¿Qué? Pruebas del visor de imágenes: qué rutas se abren en el visor, cuáles van al navegador y cuáles no se abren.
// ¿Para qué? Un adjunto que es PDF no se puede ver como imagen, y una dirección insegura no debe abrirse nunca (issue #828).
// ¿Impacto? El navegador del teléfono (`expo-web-browser`) se cambia por una función de prueba para ver si se llamó.
jest.mock("expo-web-browser", () => ({
  openBrowserAsync: jest.fn(async () => ({ type: "opened" })),
}));

function Boton({ ruta }: { ruta: string | null }) {
  const abrir = useAbrirImagen();
  return <Text onPress={() => void abrir(ruta)}>abrir</Text>;
}

async function tocarCon(ruta: string | null) {
  await render(
    <VisorDeImagenProvider>
      <Boton ruta={ruta} />
    </VisorDeImagenProvider>,
  );
  await userEvent.setup().press(screen.getByText("abrir"));
}

describe("esImagen", () => {
  it.each([
    "/uploads/a.jpg",
    "/uploads/a.JPEG",
    "/uploads/a.png",
    "/uploads/a.webp",
    "/uploads/a.png?v=2",
  ])("%s es una imagen", (ruta) => expect(esImagen(ruta)).toBe(true));

  it.each(["/uploads/a.pdf", "/uploads/a.docx", "/uploads/a", "", null, undefined])(
    "%s no es una imagen",
    (ruta) => expect(esImagen(ruta)).toBe(false),
  );
});

describe("visor de imágenes", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(() => jest.mocked(WebBrowser.openBrowserAsync).mockClear());

  it("una imagen segura se abre dentro de la app y se cierra con el botón", async () => {
    await tocarCon("/uploads/adjuntos/foto.png");

    expect(await screen.findByLabelText("Imagen ampliada")).toBeOnTheScreen();
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();

    await userEvent.setup().press(screen.getByRole("button", { name: "Cerrar imagen" }));
    await waitFor(() => expect(screen.queryByLabelText("Imagen ampliada")).toBeNull());
  });

  it("un documento (PDF) se abre con el navegador, no en el visor", async () => {
    await tocarCon("/uploads/adjuntos/acta.pdf");

    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      urlDeArchivo("/uploads/adjuntos/acta.pdf"),
    );
    expect(screen.queryByLabelText("Imagen ampliada")).toBeNull();
  });

  it.each(["/uploads/../secreto.png", "http://sitio.com/a.png", "/uploads/%2e%2e/a.png", null])(
    "una ruta no segura (%s) no abre nada",
    async (ruta) => {
      await tocarCon(ruta);

      expect(screen.queryByLabelText("Imagen ampliada")).toBeNull();
      expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
    },
  );
});
