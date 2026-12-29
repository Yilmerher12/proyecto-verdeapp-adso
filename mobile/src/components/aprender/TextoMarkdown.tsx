// ¿Qué? El Markdown de una lección, con las mismas reglas de seguridad de la web.
// ¿Para qué? El texto lo escribe una persona: no puede cargar imágenes de otro sitio ni abrir enlaces raros.
// ¿Impacto? Las imágenes dentro del texto no se dibujan y solo se abren enlaces `https://` o `/uploads/` seguros.
import Markdown from "@ronradtke/react-native-markdown-display";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";

import { urlDeArchivo } from "@/api/archivos";
import { useTheme } from "@/hooks/use-theme";

const SIN_IMAGENES = { image: () => null };

// Los textos enlazan otras partes con las direcciones de la web (`/catalogo-educativo/...`).
const DE_LA_WEB = /^\/catalogo-educativo\/(leccion\/)?([^/?#]+)$/;

export function abrirEnlaceDeLeccion(enlace: string) {
  const interno = enlace.match(DE_LA_WEB);
  if (interno) {
    const [, esLeccion, valor] = interno;
    router.push(
      esLeccion
        ? { pathname: "/residente/leccion", params: { id: valor } }
        : {
            pathname: "/residente/aprender-categoria",
            params: { nombre: decodeURIComponent(valor) },
          },
    );
    return false;
  }
  const seguro = urlDeArchivo(enlace);
  if (seguro) void WebBrowser.openBrowserAsync(seguro);
  return false; // la librería no debe abrirlo por su cuenta
}

export function TextoMarkdown({ texto }: { texto: string }) {
  const theme = useTheme();
  return (
    <Markdown
      onLinkPress={abrirEnlaceDeLeccion}
      rules={SIN_IMAGENES}
      style={{
        body: { color: theme.text, fontSize: 15, lineHeight: 22 },
        link: { color: theme.link },
      }}
    >
      {texto}
    </Markdown>
  );
}
