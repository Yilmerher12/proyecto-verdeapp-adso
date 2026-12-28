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
const mockNavigate = vi.fn();
vi.mock("react-router-dom", async (original) => ({
  ...(await original<typeof import("react-router-dom")>()),
  useNavigate: () => mockNavigate,
}));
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
  fecha_publicacion: "2026-08-18",
  palabras_clave: [],
  resumen: [],
  tiene_quiz: false,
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

    it("'Nuevo módulo' lleva a la página del formulario", async () => {
      const user = userEvent.setup({ delay: null });
      renderPage();

      await user.click(await screen.findByRole("button", { name: "Nuevo módulo" }));

      expect(mockNavigate).toHaveBeenCalledWith("/admin/contenido-educativo/nuevo");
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

    it("Editar desde el menú de la fila lleva a la página de edición", async () => {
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

      expect(mockNavigate).toHaveBeenCalledWith(
        `/admin/contenido-educativo/${moduloExistente.id_contenido}/editar`,
      );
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
