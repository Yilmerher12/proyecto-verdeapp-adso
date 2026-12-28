/**
 * Archivo: __tests__/pages/AdminContenidoEducativoPage.test.tsx
 * Descripción: Tests de "Contenido educativo" del Administrador del Sistema: categorías plegables y su
 *              ventana (issue #959), módulos (HU-012 a HU-014), vista previa y envío a conjuntos.
 * ¿Para qué? La página usa axios directo (vía las funciones de
 *           contenidoEducativoApi/auditoriaConjuntoApi, y directo para el
 *           buscador de conjuntos) — se mockea "axios" una sola vez, igual
 *           que AdminDashboard.test.tsx, en vez de mockear cada módulo por
 *           separado.
 */

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, beforeEach, afterEach } from "vitest";
import { AdminContenidoEducativoPage } from "@/pages/AdminContenidoEducativoPage";
import { renderWithProviders, mockUser } from "../helpers";
import type { ContenidoEducativo } from "@/lib/contenidoEducativoApi";
import type { AuditoriaAdmin } from "@/lib/auditoriaConjuntoApi";
import type { Categoria } from "@/lib/categoriasApi";

const mockGet = vi.fn();
const mockPost = vi.fn();
const mockPut = vi.fn();
const mockDelete = vi.fn();

vi.mock("axios", () => {
  const instance = {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
    put: (...args: unknown[]) => mockPut(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
    defaults: {},
  };
  return { default: { ...instance, create: () => instance } };
});

// ¿Qué? Hoy fijo (lunes 21 de septiembre de 2026, 10am UTC = 5am en Bogotá) — la
//       página calcula la semana en curso con la hora real del sistema
//       (lunesBogota()); sin fijarla, cada corrida navegaría una semana
//       distinta y las aserciones de "semana en curso"/"deshabilitar
//       siguiente" dejarían de ser confiables.
const HOY_FIJO = new Date("2026-09-21T10:00:00Z");

const moduloExistente: ContenidoEducativo = {
  id_contenido: "00000000-0000-7000-8000-000000000001",
  modulo_categoria: "Separación en la fuente",
  id_categoria: "cat-1",
  titulo_tema: "Código de colores",
  cuerpo_texto: "Blanco, negro y verde. Separa bien tus residuos en casa.",
  url_video: null,
  url_guia: null,
  url_imagen: null,
  fecha_publicacion: "2026-08-18",
  palabras_clave: [],
  orden: 1,
};

const categoria: Categoria = {
  id_categoria: "cat-1",
  nombre: "Separación en la fuente",
  frase: "Qué va en cada bolsa",
  url_portada: null,
  orden: 1,
  auditable: true,
  nombre_corto: null,
  total_modulos: 1,
  puede_eliminarse: false,
};

const califMalo: AuditoriaAdmin = {
  id_auditoria: "a1",
  id_conjunto_residencial: "c1",
  nombre_conjunto: "Torres de Aranjuez",
  id_localidad: 1,
  nombre_localidad: "Usaquén",
  nivel_desempeno: "DEFICIENTE",
  tema_educativo: "Separación en la fuente",
  id_categoria: "Separación en la fuente",
  descripcion: "Bolsas mezcladas en varios pisos.",
  ruta_evidencia: "/uploads/evidencias-auditoria/foto1.jpg",
  ruta_evidencia_2: null,
  ruta_evidencia_3: null,
  created_at: "2026-09-21T09:00:00Z",
  nombre_reciclador: "Carlos Gómez",
  avisados: 12,
};

// ¿Qué? Distingue las 4 rutas que golpea la página: catálogo, envíos de un
//       módulo, auditorías del Admin (por semana o "recientes"), y el
//       buscador de conjuntos — todas vacías por defecto. Cada test que
//       necesita datos puntuales llama a esta misma función como respaldo
//       (en vez de un "return Promise.resolve({ data: [] })" a ciegas), para
//       que /auditorias-conjunto/admin nunca devuelva un arreglo plano
//       donde el componente espera { items, total }.
function respuestaPorDefecto(url: string) {
  if (url.includes("/categorias-educativas")) return { data: [categoria] };
  if (url.includes("/contenido-educativo") && url.includes("/envios")) return { data: [] };
  if (url.includes("/contenido-educativo")) return { data: [] };
  if (url.includes("/auditorias-conjunto/admin")) {
    return { data: { items: [], total: 0, conteos: { BUENA: 0, REGULAR: 0, DEFICIENTE: 0 } } };
  }
  if (url.includes("/geography/conjuntos/todos")) return { data: [] };
  return { data: [] };
}

function mockRespuestasVacias() {
  mockGet.mockImplementation((url: string) => Promise.resolve(respuestaPorDefecto(url)));
}

function renderPage(initialRoute?: string) {
  return renderWithProviders(<AdminContenidoEducativoPage />, {
    initialRoute,
    authContext: { user: mockUser, isAuthenticated: true },
  });
}

describe("AdminContenidoEducativoPage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(HOY_FIJO);
    vi.clearAllMocks();
    mockRespuestasVacias();
    mockPost.mockResolvedValue({ data: {} });
    mockPut.mockResolvedValue({ data: {} });
    mockDelete.mockResolvedValue({ data: undefined });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("módulos", () => {
    // ¿Qué? Las categorías entran plegadas: se abre la única para ver sus módulos.
    async function abrirCategoria(user: ReturnType<typeof userEvent.setup>) {
      await user.click(await screen.findByRole("button", { name: /^Separación en la fuente/ }));
    }

    it("consulta el catálogo y muestra un estado vacío sin categorías", async () => {
      mockGet.mockResolvedValue({ data: [] });
      renderPage();
      expect(await screen.findByText("Todavía no hay módulos creados.")).toBeInTheDocument();
    });

    it("lista los módulos existentes, con su categoría", async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloExistente] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      expect(await screen.findByText("Código de colores")).toBeInTheDocument();
      expect(screen.getByText("Separación en la fuente")).toBeInTheDocument();
    });

    it("crea un módulo nuevo eligiendo la categoría de la lista, y la vista previa en vivo se actualiza", async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloExistente] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
      mockPost.mockResolvedValue({
        data: { ...moduloExistente, id_contenido: "00000000-0000-7000-8000-000000000002" },
      });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await screen.findByText("Código de colores");

      await user.click(screen.getByRole("button", { name: "Nuevo módulo" }));
      await user.selectOptions(screen.getByLabelText(/^Categoría/), "cat-1");
      await user.type(
        screen.getByPlaceholderText("Ej: Código de colores de bolsas"),
        "Nuevo tema de prueba",
      );
      const textarea = screen.getByLabelText("Contenido *");
      await user.type(textarea, "Contenido de prueba con más de veinte caracteres.");

      // ¿Qué? La vista previa en vivo repite el título y el contenido —
      //       se verifica con getAllByText porque aparece dos veces (el
      //       campo de la izquierda y la vista previa de la derecha).
      expect(screen.getAllByText("Nuevo tema de prueba").length).toBeGreaterThan(0);

      await user.click(screen.getByRole("button", { name: "Guardar" }));
      await waitFor(() => {
        expect(mockPost).toHaveBeenCalledWith(
          expect.stringContaining("/contenido-educativo"),
          expect.objectContaining({
            id_categoria: "cat-1",
            titulo_tema: "Nuevo tema de prueba",
          }),
        );
      });
    });

    describe("texto como muro", () => {
      async function abrirFormularioNuevo(user: ReturnType<typeof userEvent.setup>) {
        mockGet.mockImplementation((url: string) => {
          if (url.includes("/contenido-educativo") && !url.includes("/envios"))
            return Promise.resolve({ data: [moduloExistente] });
          return Promise.resolve(respuestaPorDefecto(url));
        });
        renderPage();
        await abrirCategoria(user);
        await screen.findByText("Código de colores");
        await user.click(screen.getByRole("button", { name: "Nuevo módulo" }));
      }

      it("explica cómo escribir el texto para que el muro quede bien", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirFormularioNuevo(user);

        expect(
          screen.getByText(
            /Cada párrafo, separado por una línea en blanco, es una tarjeta del muro/,
          ),
        ).toBeInTheDocument();
      });

      it("la vista previa dibuja la lección: la introducción y una sección con su título", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirFormularioNuevo(user);

        await user.type(
          screen.getByLabelText("Contenido *"),
          "Los tres colores de bolsa se usan en toda la ciudad.\n\nBolsa blanca: material limpio y seco.",
        );

        // ¿Qué? La introducción también sale en el recuadro "Así se dividirá tu texto": se busca dentro de la lección.
        const leccion = await screen.findByRole("article");
        expect(
          within(leccion).getByText("Los tres colores de bolsa se usan en toda la ciudad."),
        ).toBeInTheDocument();
        expect(
          within(leccion).getByRole("heading", { level: 3, name: "Bolsa blanca" }),
        ).toBeInTheDocument();
      });

      it("una imagen escrita en el texto no se pinta en la vista previa", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirFormularioNuevo(user);

        await user.type(
          screen.getByLabelText("Contenido *"),
          "Introducción del tema.\n\n![rastreo](https://sitio-malo.com/pixel.png)\n\nBolsa blanca: material limpio y seco.",
        );

        expect(
          await screen.findByRole("heading", { level: 3, name: "Bolsa blanca" }),
        ).toBeInTheDocument();
        expect(document.querySelector("img[src*='sitio-malo']")).toBeNull();
      });
    });

    describe("imágenes del muro", () => {
      const URL_SUBIDA = "/uploads/adjuntos/0b9c1a0e-3f4d-4c52-9b57-6f1f2a3b4c5d.png";
      const foto = () => new File(["x"], "foto.png", { type: "image/png" });

      async function abrirFormularioNuevo(user: ReturnType<typeof userEvent.setup>) {
        mockGet.mockImplementation((url: string) => {
          if (url.includes("/contenido-educativo") && !url.includes("/envios"))
            return Promise.resolve({ data: [moduloExistente] });
          return Promise.resolve(respuestaPorDefecto(url));
        });
        mockPost.mockImplementation((url: string) =>
          Promise.resolve({
            data: url.includes("/uploads/") ? { url: URL_SUBIDA } : moduloExistente,
          }),
        );
        renderPage();
        await abrirCategoria(user);
        await screen.findByText("Código de colores");
        await user.click(screen.getByRole("button", { name: "Nuevo módulo" }));
      }

      it("'Insertar imagen' sube la imagen y la escribe en el texto, en su propia línea", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirFormularioNuevo(user);
        await user.type(screen.getByLabelText("Contenido *"), "Introducción del tema.");

        const entrada = screen
          .getByText("Insertar imagen")
          .closest("label")!
          .querySelector("input")!;
        await user.upload(entrada, foto());

        await waitFor(() => {
          expect((screen.getByLabelText("Contenido *") as HTMLTextAreaElement).value).toBe(
            `Introducción del tema.\n\n![descripción de la imagen](${URL_SUBIDA})\n\n`,
          );
        });
      });

      it("si falla la subida de la imagen del texto, lo avisa y no cambia el texto", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirFormularioNuevo(user);
        mockPost.mockRejectedValue(new Error("falló"));
        await user.type(screen.getByLabelText("Contenido *"), "Texto original del módulo.");

        await user.upload(
          screen.getByText("Insertar imagen").closest("label")!.querySelector("input")!,
          foto(),
        );

        expect(
          await screen.findByText("No se pudo subir la imagen. Intenta de nuevo."),
        ).toBeInTheDocument();
        expect((screen.getByLabelText("Contenido *") as HTMLTextAreaElement).value).toBe(
          "Texto original del módulo.",
        );
      });

      it("la imagen insertada se ve en la vista previa, pegada a su tarjeta", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirFormularioNuevo(user);
        await user.type(screen.getByLabelText("Contenido *"), "Introducción del tema.");
        await user.upload(
          screen.getByText("Insertar imagen").closest("label")!.querySelector("input")!,
          foto(),
        );
        await waitFor(() =>
          expect((screen.getByLabelText("Contenido *") as HTMLTextAreaElement).value).toContain(
            URL_SUBIDA,
          ),
        );

        await user.type(screen.getByLabelText("Contenido *"), "Bolsa blanca: limpio y seco.");

        const tarjeta = (
          await screen.findByRole("heading", { level: 3, name: "Bolsa blanca" })
        ).closest("article")!;
        expect(tarjeta.querySelector("img")?.getAttribute("src")).toMatch(
          /\/uploads\/adjuntos\/0b9c1a0e.*\.png$/,
        );
      });

      it("la imagen de portada se sube y se envía al guardar el módulo", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirFormularioNuevo(user);
        await user.selectOptions(screen.getByLabelText(/^Categoría/), "cat-1");
        await user.type(
          screen.getByPlaceholderText("Ej: Código de colores de bolsas"),
          "Tema con portada",
        );
        await user.type(
          screen.getByLabelText("Contenido *"),
          "Contenido de prueba con más de veinte caracteres.",
        );

        const portada = screen
          .getByText("Imagen de portada (opcional)")
          .parentElement!.querySelector("input[type=file]")!;
        await user.upload(portada as HTMLInputElement, foto());
        await screen.findByRole("img", { name: /vista previa/i });
        await user.click(screen.getByRole("button", { name: "Guardar" }));

        await waitFor(() => {
          expect(mockPost).toHaveBeenCalledWith(
            expect.stringMatching(/\/contenido-educativo$/),
            expect.objectContaining({ titulo_tema: "Tema con portada", url_imagen: URL_SUBIDA }),
          );
        });
      });

      it("un módulo sin portada se guarda con url_imagen en null", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirFormularioNuevo(user);
        await user.selectOptions(screen.getByLabelText(/^Categoría/), "cat-1");
        await user.type(
          screen.getByPlaceholderText("Ej: Código de colores de bolsas"),
          "Tema sin portada",
        );
        await user.type(
          screen.getByLabelText("Contenido *"),
          "Contenido de prueba con más de veinte caracteres.",
        );

        await user.click(screen.getByRole("button", { name: "Guardar" }));

        await waitFor(() => {
          expect(mockPost).toHaveBeenCalledWith(
            expect.stringMatching(/\/contenido-educativo$/),
            expect.objectContaining({ url_imagen: null }),
          );
        });
      });
    });

    it("no deja guardar un video que no es de YouTube y muestra el error en el campo (issue #314)", async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloExistente] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await screen.findByText("Código de colores");

      await user.click(screen.getByRole("button", { name: "Nuevo módulo" }));
      await user.selectOptions(screen.getByLabelText(/^Categoría/), "cat-1");
      await user.type(
        screen.getByPlaceholderText("Ej: Código de colores de bolsas"),
        "Nuevo tema de prueba",
      );
      await user.type(
        screen.getByLabelText("Contenido *"),
        "Contenido de prueba con más de veinte caracteres.",
      );
      await user.type(
        screen.getByPlaceholderText("https://www.youtube.com/watch?v=..."),
        "https://sitio-malo.com/video",
      );
      await user.tab();

      expect(await screen.findByText(/El video debe ser un enlace de YouTube/)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(mockPost).not.toHaveBeenCalled();
    });

    describe("editor de módulos (issue #620)", () => {
      async function abrirNuevo(user: ReturnType<typeof userEvent.setup>) {
        mockGet.mockImplementation((url: string) => {
          if (url.includes("/contenido-educativo") && !url.includes("/envios"))
            return Promise.resolve({ data: [moduloExistente] });
          return Promise.resolve(respuestaPorDefecto(url));
        });
        renderPage();
        await abrirCategoria(user);
        await screen.findByText("Código de colores");
        await user.click(screen.getByRole("button", { name: "Nuevo módulo" }));
      }
      const cuerpo = () => screen.getByLabelText("Contenido *") as HTMLTextAreaElement;

      it("la categoría se elige solo entre las que ya existen", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirNuevo(user);

        const opciones = within(screen.getByLabelText(/^Categoría/))
          .getAllByRole("option")
          .map((o) => o.textContent);
        expect(opciones).toEqual(["Elige una categoría", "Separación en la fuente"]);
      });

      it("ya no existe el botón 'Subtítulo' y quedan Negrita, Lista e Insertar imagen", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirNuevo(user);

        expect(screen.queryByRole("button", { name: "Subtítulo" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Negrita" })).toHaveAttribute(
          "title",
          "Pone en negrita el texto seleccionado",
        );
        expect(screen.getByRole("button", { name: "Lista" })).toHaveAttribute(
          "title",
          expect.stringContaining("lista"),
        );
        expect(screen.getByText("Insertar imagen").closest("label")).toHaveAttribute(
          "title",
          expect.stringContaining("tarjeta que sigue"),
        );
      });

      it("'Tarjeta' agrega un párrafo con su título seleccionado, separado del texto anterior", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirNuevo(user);
        await user.type(cuerpo(), "Introducción del tema.");

        await user.click(screen.getByRole("button", { name: "Tarjeta" }));

        expect(cuerpo().value).toBe("Introducción del tema.\n\nTítulo de la tarjeta: ");
        // El título queda seleccionado para escribir encima.
        await waitFor(() => {
          expect(cuerpo().selectionStart).toBe("Introducción del tema.\n\n".length);
          expect(cuerpo().selectionEnd).toBe(
            "Introducción del tema.\n\nTítulo de la tarjeta".length,
          );
        });
      });

      it("'Tarjeta' en un texto vacío empieza directo, sin líneas en blanco de más", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirNuevo(user);

        await user.click(screen.getByRole("button", { name: "Tarjeta" }));

        expect(cuerpo().value).toBe("Título de la tarjeta: ");
      });

      it("el recuadro en vivo cuenta introducción, tarjetas con su título y cierre", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirNuevo(user);
        const recuadro = screen.getByRole("status", {
          name: "Así se dividirá tu texto en el muro",
        });
        expect(within(recuadro).getByText(/Escribe el contenido y aquí verás/)).toBeInTheDocument();

        await user.type(
          cuerpo(),
          "Los tres colores se usan en toda la ciudad.\n\nBolsa blanca: material limpio.\n\nBolsa negra: otros residuos.\n\nGracias por separar bien.",
        );

        expect(
          within(recuadro).getByText(/Los tres colores se usan en toda la ciudad/),
        ).toBeInTheDocument();
        expect(within(recuadro).getByText("2 tarjetas")).toBeInTheDocument();
        expect(within(recuadro).getByText("Bolsa blanca")).toBeInTheDocument();
        expect(within(recuadro).getByText("Bolsa negra")).toBeInTheDocument();
        expect(within(recuadro).getByText(/Gracias por separar bien/)).toBeInTheDocument();
      });

      it("la vista previa tiene dos pestañas: 'Lección' y 'Fila de la lista'", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirNuevo(user);
        await user.type(
          screen.getByPlaceholderText("Ej: Código de colores de bolsas"),
          "Tema para la vista previa",
        );

        expect(screen.getByRole("tab", { name: "Lección" })).toHaveAttribute(
          "aria-selected",
          "true",
        );
        expect(screen.getByText("Se actualiza al escribir")).toBeInTheDocument();

        await user.click(screen.getByRole("tab", { name: "Fila de la lista" }));
        const panel = screen.getByRole("tabpanel", { name: "Fila de la lista" });
        expect(within(panel).getByText("Tema para la vista previa")).toBeInTheDocument();
        expect(
          within(panel).getByText(/Así se ve este módulo en la lista de su categoría/),
        ).toBeInTheDocument();
      });

      it("en celular se alterna entre 'Editar' y 'Vista previa'", async () => {
        const user = userEvent.setup({ delay: null });
        await abrirNuevo(user);
        const columnaFormulario = () => cuerpo().closest(".space-y-4")!;
        expect(screen.getByRole("tab", { name: "Editar" })).toHaveAttribute(
          "aria-selected",
          "true",
        );
        expect(columnaFormulario().className).not.toMatch(/\bhidden\b/);

        await user.click(screen.getByRole("tab", { name: "Vista previa" }));

        expect(screen.getByRole("tab", { name: "Vista previa" })).toHaveAttribute(
          "aria-selected",
          "true",
        );
        // Con la vista previa elegida, el formulario se esconde en pantallas angostas (y sigue visible desde md).
        expect(columnaFormulario().className).toMatch(/\bhidden\b/);
        expect(columnaFormulario().className).toContain("md:block");
      });
    });

    it("el botón Negrita envuelve el texto seleccionado en **", async () => {
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(screen.getByRole("button", { name: "Nuevo módulo" }));

      const textarea = screen.getByLabelText("Contenido *") as HTMLTextAreaElement;
      await user.type(textarea, "hola mundo");
      textarea.setSelectionRange(0, 4);
      await user.click(screen.getByRole("button", { name: "Negrita" }));

      expect(textarea.value).toBe("**hola** mundo");
    });

    it("avisa si el link de video no parece de YouTube", async () => {
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(screen.getByRole("button", { name: "Nuevo módulo" }));

      await user.type(
        screen.getByPlaceholderText("https://www.youtube.com/watch?v=..."),
        "https://ejemplo.com/video",
      );
      expect(
        await screen.findByText("Este link no parece de YouTube: el Residente no verá el video."),
      ).toBeInTheDocument();
    });

    it("no envía el formulario si faltan campos obligatorios", async () => {
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(screen.getByRole("button", { name: "Nuevo módulo" }));

      expect(screen.getByRole("button", { name: "Completa el formulario" })).toBeDisabled();
      expect(mockPost).not.toHaveBeenCalled();
    });

    it("edita un módulo existente desde el menú de la fila", async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloExistente] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
      mockPut.mockResolvedValue({ data: moduloExistente });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(
        await screen.findByRole("button", { name: "Acciones de Código de colores" }),
      );
      await user.click(await screen.findByRole("menuitem", { name: "Editar" }));
      const inputTitulo = screen.getByDisplayValue("Código de colores");
      await user.clear(inputTitulo);
      await user.type(inputTitulo, "Código de colores actualizado");
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      await waitFor(() => {
        expect(mockPut).toHaveBeenCalledWith(
          expect.stringContaining(moduloExistente.id_contenido),
          expect.objectContaining({ titulo_tema: "Código de colores actualizado" }),
        );
      });
    });

    it("pulsar la fila abre el modal de ver, y 'Recomendado a' muestra los conjuntos sin repetir uno dos veces", async () => {
      const califViejaMismoConjunto: AuditoriaAdmin = {
        ...califMalo,
        id_auditoria: "a0",
        created_at: "2026-09-01T09:00:00Z",
      };
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && url.includes("/envios"))
          return Promise.resolve({ data: [] });
        if (url.includes("/contenido-educativo"))
          return Promise.resolve({ data: [moduloExistente] });
        if (url.includes("/auditorias-conjunto/admin/resumen-semana"))
          return Promise.resolve(respuestaPorDefecto(url));
        if (url.includes("/auditorias-conjunto/admin")) {
          return Promise.resolve({
            data: {
              items: [califMalo, califViejaMismoConjunto],
              total: 2,
              conteos: { BUENA: 0, REGULAR: 0, DEFICIENTE: 2 },
            },
          });
        }
        return Promise.resolve(respuestaPorDefecto(url));
      });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      // ¿Qué? El chip de la fila ya dice "Recomendado a N conjuntos" (no "N conjunto").
      expect(await screen.findByText(/Recomendado a 1 conjunto/)).toBeInTheDocument();
      await user.click(await screen.findByText("Código de colores"));

      const modal = await screen.findByRole("dialog", { name: /Módulo: Código de colores/ });
      // Se abre en "Vista previa": el contenido del módulo, no la lista de conjuntos.
      expect(within(modal).getByRole("tab", { name: "Vista previa" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      expect(within(modal).getByText(/Blanco, negro y verde/)).toBeInTheDocument();
      expect(within(modal).queryByText("Torres de Aranjuez")).not.toBeInTheDocument();

      await user.click(within(modal).getByRole("tab", { name: "Recomendado a (1)" }));
      expect(within(modal).getAllByText("Torres de Aranjuez")).toHaveLength(1);
    });

    // ¿Qué? Cada acción tiene un solo lugar: el menú de tres puntos de la fila. El modal de ver solo muestra.
    it("el modal de ver no tiene acciones: ni Enviar, ni Editar, ni Eliminar", async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloExistente] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(await screen.findByText("Código de colores"));

      const modal = await screen.findByRole("dialog", { name: /Módulo: Código de colores/ });
      expect(
        within(modal).queryByRole("button", { name: /Enviar a conjuntos|Editar|Eliminar/ }),
      ).not.toBeInTheDocument();
    });

    it("el menú de tres puntos de la fila tiene Ver, Enviar, Editar y Eliminar", async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloExistente] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(
        await screen.findByRole("button", { name: "Acciones de Código de colores" }),
      );

      const menu = await screen.findByRole("menu");
      expect(
        within(menu)
          .getAllByRole("menuitem")
          .map((o) => o.textContent),
      ).toEqual(["Ver", "Enviar a conjuntos…", "Editar", "Eliminar"]);
      // Abrir el menú no abre el modal de ver: el clic no sube a la fila.
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("Eliminar desde el menú de la fila pide confirmación antes de borrar", async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloExistente] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(
        await screen.findByRole("button", { name: "Acciones de Código de colores" }),
      );
      await user.click(await screen.findByRole("menuitem", { name: "Eliminar" }));

      expect(mockDelete).not.toHaveBeenCalled();
      const dialog = await screen.findByRole("dialog", { name: "Confirmar eliminación" });
      await user.click(within(dialog).getByRole("button", { name: "Sí, eliminar" }));
      await waitFor(() =>
        expect(mockDelete).toHaveBeenCalledWith(
          expect.stringContaining(moduloExistente.id_contenido),
        ),
      );
    });

    it("Editar desde el menú de la fila abre el formulario de edición", async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloExistente] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(
        await screen.findByRole("button", { name: "Acciones de Código de colores" }),
      );
      await user.click(await screen.findByRole("menuitem", { name: "Editar" }));

      expect(await screen.findByDisplayValue("Código de colores")).toBeInTheDocument();
    });

    // ¿Qué? Issue #619: un solo control de varios conjuntos y un botón que dice cuántos se enviarán.
    const montarEnvio = (enviosDespues: unknown[] = []) => {
      let yaEnvio = false;
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && url.includes("/envios"))
          return Promise.resolve({ data: yaEnvio ? enviosDespues : [] });
        if (url.includes("/contenido-educativo"))
          return Promise.resolve({ data: [moduloExistente] });
        if (url.includes("/geography/localidades"))
          return Promise.resolve({ data: [{ id_localidad: 1, nombre_localidad: "Usaquén" }] });
        if (url.includes("/geography/conjuntos/todos")) {
          return Promise.resolve({
            data: [
              { id_conjunto_residencial: "c9", nombre_conjunto: "Conjunto Los Alpes" },
              { id_conjunto_residencial: "c8", nombre_conjunto: "Parques de Bogotá Urapan" },
            ],
          });
        }
        return Promise.resolve(respuestaPorDefecto(url));
      });
      mockPost.mockImplementation(() => {
        yaEnvio = true;
        return Promise.resolve({ data: [] });
      });
    };

    it("envía el módulo a un conjunto desde la ventana 'Enviar a conjuntos', y el chip de la lista se actualiza", async () => {
      montarEnvio([
        {
          id_conjunto_residencial: "c9",
          nombre_conjunto: "Conjunto Los Alpes",
          created_at: "2026-09-21T10:00:00Z",
        },
      ]);
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(
        await screen.findByRole("button", { name: "Acciones de Código de colores" }),
      );
      await user.click(await screen.findByRole("menuitem", { name: "Enviar a conjuntos…" }));

      const ventana = await screen.findByRole("dialog", { name: "Enviar a conjuntos" });
      await user.type(within(ventana).getByLabelText("Conjuntos"), "Alpes");
      // ¿Qué? Las opciones se buscan en `screen`: la lista del buscador se dibuja fuera de la ventana (`anchor`, issue #615).
      await user.click(await screen.findByText("Conjunto Los Alpes"));
      await user.keyboard("{Escape}");
      // ¿Qué? El mock de t() no pluraliza: el botón queda en singular ("conjunto") aunque haya más de uno.
      await user.click(within(ventana).getByRole("button", { name: /Enviar a 1 conjunto/ }));

      await waitFor(() =>
        expect(mockPost).toHaveBeenCalledWith(expect.stringContaining("/enviar"), {
          conjuntos: ["c9"],
        }),
      );
      await waitFor(() =>
        expect(
          screen.queryByRole("dialog", { name: "Enviar a conjuntos" }),
        ).not.toBeInTheDocument(),
      );
      expect(await screen.findByText(/Recomendado a 1 conjunto/)).toBeInTheDocument();
    });

    it("envía el módulo a varios conjuntos a la vez", async () => {
      montarEnvio();
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(
        await screen.findByRole("button", { name: "Acciones de Código de colores" }),
      );
      await user.click(await screen.findByRole("menuitem", { name: "Enviar a conjuntos…" }));

      const ventana = await screen.findByRole("dialog", { name: "Enviar a conjuntos" });
      const buscador = within(ventana).getByLabelText("Conjuntos");
      await user.type(buscador, "a");
      await user.click(await screen.findByText("Conjunto Los Alpes"));
      await user.type(buscador, "a");
      await user.click(await screen.findByText("Parques de Bogotá Urapan"));

      // ¿Qué? El combobox de selección múltiple de Headless UI no cierra su lista al elegir un ítem (a propósito, para
      //       poder seguir marcando varios) — mientras sigue abierta, marca el resto con aria-hidden="true", y el botón
      //       queda fuera del árbol de accesibilidad hasta cerrarla con Escape.
      await user.keyboard("{Escape}");
      await user.click(within(ventana).getByRole("button", { name: /Enviar a 2 conjunto/ }));

      await waitFor(() =>
        expect(mockPost).toHaveBeenCalledWith(expect.stringContaining("/enviar"), {
          conjuntos: ["c9", "c8"],
        }),
      );
    });

    it("la Localidad es opcional: acota la búsqueda de conjuntos y los ya elegidos se conservan al cambiarla", async () => {
      montarEnvio();
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(
        await screen.findByRole("button", { name: "Acciones de Código de colores" }),
      );
      await user.click(await screen.findByRole("menuitem", { name: "Enviar a conjuntos…" }));
      const ventana = await screen.findByRole("dialog", { name: "Enviar a conjuntos" });
      // Sin elegir localidad ya se puede buscar y enviar: no es obligatoria.
      expect(within(ventana).getByLabelText("Localidad (opcional)")).toHaveValue("");
      await user.type(within(ventana).getByLabelText("Conjuntos"), "Alpes");
      await user.click(await screen.findByText("Conjunto Los Alpes"));
      await user.keyboard("{Escape}");
      expect(within(ventana).getByRole("button", { name: /Enviar a 1 conjunto/ })).toBeEnabled();

      await screen.findByRole("option", { name: "Usaquén" });
      await user.selectOptions(within(ventana).getByLabelText("Localidad (opcional)"), "1");
      await user.type(within(ventana).getByLabelText("Conjuntos"), "a");

      await waitFor(() =>
        expect(mockGet).toHaveBeenCalledWith(
          expect.stringContaining("/geography/conjuntos/todos"),
          expect.objectContaining({ params: expect.objectContaining({ id_localidad: 1 }) }),
        ),
      );
      // El conjunto elegido antes de cambiar de localidad sigue ahí (con la lista abierta el resto queda aria-hidden).
      await user.keyboard("{Escape}");
      expect(within(ventana).getByText("Conjunto Los Alpes")).toBeInTheDocument();
      expect(
        within(ventana).getByRole("button", { name: /Enviar a 1 conjunto/ }),
      ).toBeInTheDocument();
    });

    it("sin ningún conjunto elegido el botón de enviar está desactivado", async () => {
      montarEnvio();
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(
        await screen.findByRole("button", { name: "Acciones de Código de colores" }),
      );
      await user.click(await screen.findByRole("menuitem", { name: "Enviar a conjuntos…" }));

      const ventana = await screen.findByRole("dialog", { name: "Enviar a conjuntos" });
      expect(within(ventana).getByRole("button", { name: "Enviar" })).toBeDisabled();
    });

    it("si falla el envío lo avisa y la ventana se queda abierta con lo elegido", async () => {
      montarEnvio();
      mockPost.mockRejectedValue(new Error("falló"));
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(
        await screen.findByRole("button", { name: "Acciones de Código de colores" }),
      );
      await user.click(await screen.findByRole("menuitem", { name: "Enviar a conjuntos…" }));
      const ventana = await screen.findByRole("dialog", { name: "Enviar a conjuntos" });
      await user.type(within(ventana).getByLabelText("Conjuntos"), "Alpes");
      await user.click(await screen.findByText("Conjunto Los Alpes"));
      await user.keyboard("{Escape}");

      await user.click(within(ventana).getByRole("button", { name: /Enviar a 1 conjunto/ }));

      expect(
        await within(ventana).findByText("No se pudo enviar. Intenta de nuevo."),
      ).toBeInTheDocument();
      expect(
        within(ventana).getByRole("button", { name: /Enviar a 1 conjunto/ }),
      ).toBeInTheDocument();
    });

    it("muestra la guía de apoyo integrada cuando es una imagen, y se puede ampliar", async () => {
      const moduloConGuiaImagen: ContenidoEducativo = {
        ...moduloExistente,
        url_guia: "/uploads/adjuntos/guia.jpg",
      };
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloConGuiaImagen] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(await screen.findByText("Código de colores"));

      const panel = await screen.findByRole("dialog", { name: /Módulo: Código de colores/ });
      // ¿Qué? Ya no hay botón "Ver guía de apoyo" — la imagen se ve directo,
      //       integrada debajo del contenido (sin el clic extra a ciegas).
      expect(
        within(panel).queryByRole("link", { name: "Ver guía de apoyo" }),
      ).not.toBeInTheDocument();
      // ¿Qué? La imagen es decorativa (alt="" — el botón ya trae su propio
      //       aria-label), así que no tiene role="img" para la a11y tree;
      //       se busca directo en el DOM en vez de por rol.
      const boton = within(panel).getByRole("button", { name: "Ampliar foto" });
      expect(boton.querySelector("img")).toHaveAttribute(
        "src",
        "http://localhost:8000/uploads/adjuntos/guia.jpg",
      );

      await user.click(boton);
      const lightbox = await screen.findByRole("dialog", { name: "Ampliar foto" });
      expect(lightbox.querySelector("img")).toHaveAttribute(
        "src",
        "http://localhost:8000/uploads/adjuntos/guia.jpg",
      );
    });

    // ¿Qué? Issue #400 (CN-048): una guía con ruta insegura no se pinta ni
    //       como imagen ni como botón "Ver guía de apoyo".
    it("no pinta la guía de apoyo si el enlace guardado no es seguro", async () => {
      const moduloConGuiaInsegura: ContenidoEducativo = {
        ...moduloExistente,
        url_guia: "/uploads/%2e%2e/api/guia.jpg",
      };
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloConGuiaInsegura] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(await screen.findByText("Código de colores"));

      const panel = await screen.findByRole("dialog", { name: /Módulo: Código de colores/ });
      expect(
        within(panel).queryByRole("link", { name: "Ver guía de apoyo" }),
      ).not.toBeInTheDocument();
      expect(within(panel).queryByRole("button", { name: "Ampliar foto" })).not.toBeInTheDocument();
    });

    it("muestra el botón 'Ver guía de apoyo' cuando el archivo no es una imagen", async () => {
      const moduloConGuiaPdf: ContenidoEducativo = {
        ...moduloExistente,
        url_guia: "/uploads/adjuntos/guia.pdf",
      };
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloConGuiaPdf] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirCategoria(user);
      await user.click(await screen.findByText("Código de colores"));

      const panel = await screen.findByRole("dialog", { name: /Módulo: Código de colores/ });
      const enlace = within(panel).getByRole("link", { name: "Ver guía de apoyo" });
      expect(enlace).toHaveAttribute("href", "http://localhost:8000/uploads/adjuntos/guia.pdf");
    });
  });

  describe("categorías (issue #959)", () => {
    const vacia: Categoria = {
      ...categoria,
      id_categoria: "cat-2",
      nombre: "Puntos limpios",
      total_modulos: 0,
      puede_eliminarse: true,
    };
    const conDos = () =>
      mockGet.mockImplementation((url: string) => {
        if (url.includes("/categorias-educativas"))
          return Promise.resolve({ data: [categoria, vacia] });
        if (url.includes("/contenido-educativo") && !url.includes("/envios"))
          return Promise.resolve({ data: [moduloExistente] });
        return Promise.resolve(respuestaPorDefecto(url));
      });
    async function abrirMenu(user: ReturnType<typeof userEvent.setup>, nombre: string) {
      await user.click(
        await screen.findByRole("button", { name: `Acciones de la categoría ${nombre}` }),
      );
    }

    it("entran plegadas y solo queda una abierta a la vez", async () => {
      conDos();
      const user = userEvent.setup({ delay: null });
      renderPage();
      const primera = await screen.findByRole("button", { name: /^Separación en la fuente/ });
      const segunda = screen.getByRole("button", { name: /^Puntos limpios/ });
      const plegada = () => screen.getByText("Código de colores").closest("[inert]");
      expect(primera).toHaveAttribute("aria-expanded", "false");
      expect(plegada()).not.toBeNull();

      await user.click(primera);
      expect(plegada()).toBeNull();

      await user.click(segunda);
      expect(primera).toHaveAttribute("aria-expanded", "false");
      expect(plegada()).not.toBeNull();
    });

    it("al buscar quedan solo las que tienen coincidencias, ya abiertas", async () => {
      conDos();
      const user = userEvent.setup({ delay: null });
      renderPage();
      await screen.findByText("Puntos limpios");

      await user.type(screen.getByLabelText("Buscar un módulo"), "colores");

      expect(screen.getByText("Código de colores")).toBeInTheDocument();
      expect(screen.queryByText("Puntos limpios")).not.toBeInTheDocument();
    });

    it("crea una categoría: 'Crear' se habilita con nombre y frase", async () => {
      const user = userEvent.setup({ delay: null });
      renderPage();
      await user.click(await screen.findByRole("button", { name: "Nueva categoría" }));
      const modal = await screen.findByRole("dialog", { name: "Nueva categoría" });
      expect(within(modal).getByRole("button", { name: "Crear" })).toBeDisabled();

      await user.type(within(modal).getByLabelText("Nombre"), "Compostaje");
      await user.type(within(modal).getByLabelText("Frase"), "Abono en casa");
      await user.click(within(modal).getByRole("button", { name: "Crear" }));

      await waitFor(() =>
        expect(mockPost).toHaveBeenCalledWith(expect.stringMatching(/\/categorias-educativas$/), {
          nombre: "Compostaje",
          frase: "Abono en casa",
          url_portada: null,
        }),
      );
    });

    it("avisa el nombre repetido aunque cambien mayúsculas y tildes, y no deja crear", async () => {
      const user = userEvent.setup({ delay: null });
      renderPage();
      await user.click(await screen.findByRole("button", { name: "Nueva categoría" }));

      await user.type(screen.getByLabelText("Nombre"), "separacion  en la FUENTE");
      await user.type(screen.getByLabelText("Frase"), "Otra frase");

      expect(
        screen.getByText(/Ya existe la categoría «Separación en la fuente»/),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Crear" })).toBeDisabled();
    });

    it("edita una categoría desde su menú", async () => {
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirMenu(user, "Separación en la fuente");
      await user.click(screen.getByRole("menuitem", { name: "Editar categoría" }));
      const nombre = screen.getByLabelText("Nombre");
      await user.clear(nombre);
      await user.type(nombre, "Separar en casa");
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      await waitFor(() =>
        expect(mockPut).toHaveBeenCalledWith(
          expect.stringContaining("/categorias-educativas/cat-1"),
          expect.objectContaining({ nombre: "Separar en casa" }),
        ),
      );
    });

    it("no deja eliminar una categoría en uso, y sí una vacía con confirmación", async () => {
      conDos();
      const user = userEvent.setup({ delay: null });
      renderPage();
      await abrirMenu(user, "Separación en la fuente");
      expect(screen.getByRole("menuitem", { name: /No se puede eliminar/ })).toBeDisabled();
      await user.keyboard("{Escape}");

      await abrirMenu(user, "Puntos limpios");
      await user.click(screen.getByRole("menuitem", { name: "Eliminar categoría" }));
      expect(mockDelete).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

      await waitFor(() =>
        expect(mockDelete).toHaveBeenCalledWith(
          expect.stringContaining("/categorias-educativas/cat-2"),
        ),
      );
    });

    it("al llegar desde 'Calificaciones' abre el módulo recomendado", async () => {
      conDos();
      renderPage({
        pathname: "/",
        state: { modulo: moduloExistente.id_contenido },
      } as unknown as string);

      expect(
        await screen.findByRole("dialog", { name: /Módulo: Código de colores/ }),
      ).toBeInTheDocument();
    });
  });
});
