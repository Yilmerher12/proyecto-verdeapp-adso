import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import * as WebBrowser from "expo-web-browser";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { abrirEnlaceDeLeccion } from "@/components/aprender/TextoMarkdown";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de «Aprende a reciclar» del Residente (issue #963): categoría, lección y quiz.
// ¿Para qué? Que las rutas queden conectadas, que «Anterior» conserve la respuesta y que se envíe lo elegido.
// ¿Impacto? Se usa el router real con el backend simulado.
const LECCION = {
  id_contenido: "l-1",
  id_categoria: "cat-1",
  modulo_categoria: "Separación",
  titulo_tema: "Para qué separar",
  cuerpo_texto: "## Lo que se pierde\nLa mitad son orgánicos.",
  orden: 1,
  url_video: null,
  url_guia: null,
  resumen: ["Separar es un deber."],
  palabras_clave: [],
  tiene_quiz: true,
  created_at: "2026-12-01T00:00:00Z",
};

const PREGUNTAS = [0, 1].map((n) => ({
  indice: n,
  texto: `Pregunta número ${n}`,
  opciones: [0, 1, 2].map((o) => ({ indice: o, texto: `Opción ${n}-${o}` })),
}));

let repaso = { marcadas: [] as string[], pendientes: [] as string[] };

async function abrir(url: string) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "contenido-educativo/l-1/quiz")) {
      return config.method === "post"
        ? {
            status: 200,
            data: { aciertos: 1, total: 2, aprobado: false, temas_fallados: ["Lo que se pierde"] },
          }
        : { status: 200, data: { preguntas: PREGUNTAS } };
    }
    if (esRuta(config, "contenido-educativo/repaso")) return { status: 200, data: repaso };
    if (esRuta(config, "contenido-educativo/vistos")) return { status: 200, data: { ids: [] } };
    if (esRuta(config, "contenido-educativo")) return { status: 200, data: [LECCION] };
    if (esRuta(config, "categorias-educativas")) return { status: 200, data: [] };
    if (esRuta(config, "auditorias-conjunto/historial")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "estado-shut")) return { status: 200, data: { lleno: false } };
    if (esRuta(config, "mis-notificaciones")) return { status: 200, data: [] };
    if (esRuta(config, "desempeno/semana")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 2 }) };
  });
  await renderRouter("./src/app", { initialUrl: url });
}

beforeEach(async () => {
  reiniciarLlamadas();
  repaso = { marcadas: [], pendientes: [] };
  await i18n.changeLanguage("es");
  registrarAlExpirarSesion(null);
  await borrarTokens();
});

it("muestra la categoría y abre la lección con su botón de quiz", async () => {
  await abrir("/residente/aprender");

  await userEvent.press(await screen.findByText("Separación"));
  await userEvent.press(await screen.findByText("Empezar: Para qué separar"));

  expect(await screen.findByText("Hacer el quiz")).toBeOnTheScreen();
  expect(screen.getByText("• Separar es un deber.")).toBeOnTheScreen();
});

it("deja volver a la pregunta anterior y envía lo elegido", async () => {
  await abrir("/quiz?id=l-1");

  await userEvent.press(await screen.findByLabelText("Opción 0-1"));
  await userEvent.press(screen.getByText("Siguiente"));
  await userEvent.press(screen.getByText("Anterior"));
  expect(screen.getByLabelText("Opción 0-1")).toBeChecked();

  await userEvent.press(screen.getByText("Siguiente"));
  await userEvent.press(screen.getByLabelText("Opción 1-2"));
  await userEvent.press(screen.getByText("Ver resultado"));

  expect(await screen.findByText("1/2", {}, { timeout: 4000 })).toBeOnTheScreen();
  await waitFor(() => {
    const envio = llamadas.find((l) => l.method === "post" && l.url?.includes("l-1/quiz"));
    expect(JSON.parse(String(envio?.data))).toEqual({
      respuestas: [
        { pregunta: 0, opcion: 1 },
        { pregunta: 1, opcion: 2 },
      ],
    });
  });
});

it("un enlace a otra parte de la web abre la pantalla de la app", async () => {
  await abrir("/residente/leccion?id=l-1");
  await screen.findByText("Hacer el quiz");

  await act(async () => {
    abrirEnlaceDeLeccion("/catalogo-educativo/Separaci%C3%B3n");
  });

  expect(await screen.findByText("Empezar: Para qué separar")).toBeOnTheScreen();
});

it("los enlaces del texto solo abren direcciones seguras", () => {
  const abrirNavegador = jest.spyOn(WebBrowser, "openBrowserAsync").mockResolvedValue({
    type: "opened",
  } as never);

  abrirEnlaceDeLeccion("javascript:alert(1)");
  abrirEnlaceDeLeccion("http://sitio-sin-cifrar.com");
  expect(abrirNavegador).not.toHaveBeenCalled();

  abrirEnlaceDeLeccion("https://ejemplo.com/norma");
  expect(abrirNavegador).toHaveBeenCalledWith("https://ejemplo.com/norma");
});

it("marca «Toca repasar» en la lección pendiente", async () => {
  repaso = { marcadas: ["l-1"], pendientes: ["l-1"] };
  await abrir("/residente/aprender-categoria?nombre=Separaci%C3%B3n");

  expect(await screen.findByText("Toca repasar")).toBeOnTheScreen();
});
