/**
 * Archivo: __tests__/pages/CatalogoEducativoPage.test.tsx
 * Descripción: Tests de "Aprende a reciclar" (HU-005, issue #961): ayuda, buscador, aviso de la semana,
 *              avance y una tarjeta por categoría.
 * ¿Para qué? La página junta tres fuentes (contenido, lecciones vistas y la última
 *            auditoría) y debe seguir sirviendo aunque una de las dos últimas falle.
 */

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, beforeEach } from "vitest";
import { CatalogoEducativoPage } from "@/pages/CatalogoEducativoPage";
import { renderWithProviders, mockUser } from "../helpers";
import type { ContenidoEducativo } from "@/lib/contenidoEducativoApi";

const mockListarContenido = vi.fn();
const mockListarVistos = vi.fn();
const mockListarHistorial = vi.fn();

// Por defecto, el repaso que daría el servidor para esa auditoría sin lecciones marcadas ni repasadas.
const repasoDeLaAuditoria = async () => {
  const a = (await mockListarHistorial()).items[0];
  const ids =
    a && a.nivel_desempeno !== "BUENA"
      ? modulos.filter((m) => m.modulo_categoria === a.tema_educativo).map((m) => m.id_contenido)
      : [];
  return { marcadas: ids, pendientes: ids };
};
const mockObtenerRepaso = vi.fn(repasoDeLaAuditoria);

vi.mock("@/lib/contenidoEducativoApi", () => ({
  listarContenido: (...args: unknown[]) => mockListarContenido(...args),
  listarVistos: (...args: unknown[]) => mockListarVistos(...args),
  obtenerRepaso: () => mockObtenerRepaso(),
}));

vi.mock("@/lib/auditoriaConjuntoApi", () => ({
  listarHistorial: (...args: unknown[]) => mockListarHistorial(...args),
}));

const mockRegistrarBusqueda = vi.fn().mockResolvedValue(undefined);
vi.mock("@/lib/busquedasApi", () => ({
  registrarBusqueda: (...args: unknown[]) => mockRegistrarBusqueda(...args),
}));

const mockListarCategorias = vi.fn();
vi.mock("@/lib/categoriasApi", () => ({
  listarCategorias: (...args: unknown[]) => mockListarCategorias(...args),
}));

const SEPARACION = "Separación en la fuente y código de colores";
const ECOPUNTOS = "Puntos limpios y Ecopuntos";

const base = {
  url_video: null,
  url_guia: null,
  fecha_publicacion: "2026-08-18",
  palabras_clave: [],
  resumen: [],
  tiene_quiz: true,
};
const modulos: ContenidoEducativo[] = [
  {
    ...base,
    id_contenido: "00000000-0000-7000-8000-000000000001",
    modulo_categoria: SEPARACION,
    id_categoria: SEPARACION,
    titulo_tema: "Código de colores",
    cuerpo_texto: "Blanco, negro y verde.",
    url_video: "https://www.youtube.com/watch?v=abcdefghijk",
    orden: 1,
  },
  {
    ...base,
    id_contenido: "00000000-0000-7000-8000-000000000002",
    modulo_categoria: SEPARACION,
    id_categoria: SEPARACION,
    titulo_tema: "Cómo preparar el material",
    cuerpo_texto: "Aplanar botellas, escurrir líquidos.",
    orden: 2,
  },
  {
    ...base,
    id_contenido: "00000000-0000-7000-8000-000000000003",
    modulo_categoria: ECOPUNTOS,
    id_categoria: ECOPUNTOS,
    titulo_tema: "Dónde llevar escombros",
    cuerpo_texto: "Los Ecopuntos reciben...",
    orden: 1,
  },
];

const auditoria = (nivel: string, tema = ECOPUNTOS) => ({
  items: [
    {
      id_auditoria: "a1",
      nivel_desempeno: nivel,
      tema_educativo: tema,
      id_categoria: tema,
      created_at: new Date().toISOString(),
    },
  ],
  total: 1,
});

const PORTADA = "/uploads/adjuntos/0b9c1a0e-3f4d-4c52-9b57-6f1f2a3b4c5d.png";
const categoria = (nombre: string, url_portada: string | null = null) => ({
  id_categoria: nombre,
  nombre,
  frase: `Frase de ${nombre}`,
  url_portada,
});

// ¿Qué? Una tarjeta de categoría, buscada por el nombre de la categoría dentro de su sección.
async function tarjetaDe(categoria: string) {
  const seccion = (
    await screen.findByRole("heading", { name: "Categorías de aprendizaje" })
  ).closest("section")!;
  return within(seccion).getByText(categoria).closest("a")!;
}

function renderPagina() {
  return renderWithProviders(<CatalogoEducativoPage />, {
    authContext: { user: mockUser, isAuthenticated: true },
  });
}

describe("CatalogoEducativoPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListarContenido.mockResolvedValue(modulos);
    mockListarVistos.mockResolvedValue([]);
    mockListarCategorias.mockResolvedValue([categoria(SEPARACION), categoria(ECOPUNTOS)]);
    mockListarHistorial.mockResolvedValue({ items: [], total: 0 });
  });

  it("muestra un estado vacío cuando no hay contenido", async () => {
    mockListarContenido.mockResolvedValue([]);
    renderPagina();

    expect(
      await screen.findByText("Todavía no hay contenido educativo publicado."),
    ).toBeInTheDocument();
  });

  describe("orden del inicio", () => {
    it("ayuda, buscador, aviso, avance y categorías, sin video destacado", async () => {
      renderPagina();

      const piezas = [
        await screen.findByRole("button", { name: "¿Cómo funciona?" }),
        screen.getByRole("searchbox", { name: "Buscar una lección" }),
        await screen.findByRole("region", { name: "Aviso de la semana" }),
        screen.getByRole("heading", { name: "Tu avance" }),
        screen.getByRole("heading", { name: "Categorías de aprendizaje" }),
      ];
      piezas.slice(1).forEach((pieza, i) => {
        expect(piezas[i].compareDocumentPosition(pieza)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      });
      expect(screen.queryByRole("heading", { name: "Video destacado" })).not.toBeInTheDocument();
    });

    it("«¿Cómo funciona?» abre una ventana con tres pasos y se cierra", async () => {
      renderPagina();
      const user = userEvent.setup();

      await user.click(await screen.findByRole("button", { name: "¿Cómo funciona?" }));
      const ventana = screen.getByRole("dialog", { name: "¿Cómo funciona?" });
      expect(within(ventana).getAllByRole("listitem")).toHaveLength(3);

      await user.click(within(ventana).getByRole("button", { name: "Entendido" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  describe("buscador", () => {
    async function buscar(texto: string) {
      renderPagina();
      await userEvent.type(await screen.findByRole("searchbox"), texto);
    }

    it("encuentra por el texto de la lección, sin tildes ni plural, y enlaza a ella", async () => {
      await buscar("liquido");

      expect(screen.getByRole("link", { name: /Cómo preparar el material/ })).toHaveAttribute(
        "href",
        `/catalogo-educativo/leccion/${modulos[1].id_contenido}`,
      );
    });

    it("solo cuenta el comienzo de las palabras", async () => {
      await buscar("iquido");

      expect(screen.getByText(/No encontramos/)).toBeInTheDocument();
    });

    it("sin resultados lo dice", async () => {
      await buscar("icopor");

      expect(screen.getByText(/No encontramos «icopor»/)).toBeInTheDocument();
    });

    it("reporta una sola vez, al dejar de escribir, lo que no encontró", async () => {
      await buscar("icopor");

      await waitFor(() => expect(mockRegistrarBusqueda).toHaveBeenCalledWith("icopor"), {
        timeout: 3000,
      });
      expect(mockRegistrarBusqueda).toHaveBeenCalledTimes(1);
    });

    it("encuentra por palabra clave y no la reporta", async () => {
      mockListarContenido.mockResolvedValue([{ ...modulos[1], palabras_clave: ["icopor"] }]);
      await buscar("icopor");

      expect(screen.getByRole("link", { name: /Cómo preparar el material/ })).toBeInTheDocument();
      expect(mockRegistrarBusqueda).not.toHaveBeenCalled();
    });
  });

  describe("tarjeta de categoría", () => {
    it("muestra el nombre, la frase de qué trata y lleva a su categoría", async () => {
      renderPagina();

      const tarjeta = await tarjetaDe(SEPARACION);
      expect(await within(tarjeta).findByText(`Frase de ${SEPARACION}`)).toBeInTheDocument();
      expect(tarjeta).toHaveAttribute(
        "href",
        `/catalogo-educativo/${encodeURIComponent(SEPARACION)}`,
      );
    });

    it("una categoría nueva, sin frase, se ve igual sin esa línea", async () => {
      mockListarContenido.mockResolvedValue([
        { ...modulos[2], modulo_categoria: "Una categoría nueva" },
      ]);
      renderPagina();

      const tarjeta = await tarjetaDe("Una categoría nueva");
      expect(within(tarjeta).getByText("Sin empezar")).toBeInTheDocument();
    });

    it("las categorías salen en el orden en que las entrega el servidor", async () => {
      mockListarContenido.mockResolvedValue([
        modulos[0],
        modulos[2],
        { ...modulos[2], modulo_categoria: "Una categoría nueva" },
      ]);
      renderPagina();

      const seccion = (
        await screen.findByRole("heading", { name: "Categorías de aprendizaje" })
      ).closest("section")!;
      const nombres = within(seccion)
        .getAllByRole("link")
        .map((a) => a.querySelector("span.text-base")?.textContent);
      expect(nombres).toEqual([SEPARACION, ECOPUNTOS, "Una categoría nueva"]);
    });

    it("muestra la portada de la categoría, y una genérica si no tiene", async () => {
      mockListarCategorias.mockResolvedValue([
        categoria(SEPARACION),
        categoria(ECOPUNTOS, PORTADA),
      ]);
      renderPagina();

      const conPortada = await tarjetaDe(ECOPUNTOS);
      await waitFor(() =>
        expect(conPortada.querySelector("img")?.getAttribute("src")).toMatch(/0b9c1a0e.*\.png$/),
      );
      const sinPortada = await tarjetaDe(SEPARACION);
      expect(sinPortada.querySelector("img")).toBeNull();
      expect(sinPortada.querySelector("svg.lucide-recycle")).not.toBeNull();
    });

    it("una portada que no es de la app no se pinta", async () => {
      mockListarCategorias.mockResolvedValue([
        categoria(ECOPUNTOS, "https://sitio-malo.com/pixel.png"),
      ]);
      renderPagina();

      const tarjeta = await tarjetaDe(ECOPUNTOS);
      await within(tarjeta).findByText(`Frase de ${ECOPUNTOS}`);
      expect(tarjeta.querySelector("img")).toBeNull();
    });
  });

  describe("avance", () => {
    it("una categoría sin lecciones vistas dice Sin empezar", async () => {
      renderPagina();

      const tarjeta = await tarjetaDe(ECOPUNTOS);
      expect(within(tarjeta).getByText("Sin empezar")).toBeInTheDocument();
    });

    it("una categoría con algunas vistas dice cuántas lleva", async () => {
      mockListarVistos.mockResolvedValue([modulos[0].id_contenido]);
      renderPagina();

      const tarjeta = await tarjetaDe(SEPARACION);
      await waitFor(() =>
        expect(within(tarjeta).getByText("1 de 2 lecciones vistas")).toBeInTheDocument(),
      );
    });

    it("una categoría con todas vistas dice Categoría completa, y las demás siguen sin empezar", async () => {
      mockListarVistos.mockResolvedValue([modulos[0].id_contenido, modulos[1].id_contenido]);
      renderPagina();

      const completa = await tarjetaDe(SEPARACION);
      await waitFor(() =>
        expect(within(completa).getByText("Categoría completa")).toBeInTheDocument(),
      );
      const pendiente = await tarjetaDe(ECOPUNTOS);
      expect(within(pendiente).getByText("Sin empezar")).toBeInTheDocument();
    });

    it("muestra el avance total con su barra", async () => {
      mockListarVistos.mockResolvedValue([modulos[0].id_contenido]);
      renderPagina();

      const barra = await screen.findByRole("progressbar", { name: "Tu avance" });
      await waitFor(() => expect(barra).toHaveAttribute("aria-valuenow", "1"));
      expect(barra).toHaveAttribute("aria-valuemin", "0");
      expect(barra).toHaveAttribute("aria-valuemax", "3");
      expect(screen.getByText(/de 3 lecciones vistas/)).toBeInTheDocument();
    });

    it("si no se pueden consultar las vistas, el catálogo se ve igual", async () => {
      mockListarVistos.mockRejectedValue(new Error("falló"));
      renderPagina();

      expect(await tarjetaDe(ECOPUNTOS)).toBeInTheDocument();
      expect(screen.getAllByText("Sin empezar")).toHaveLength(2);
    });
  });

  describe("aviso de la semana", () => {
    const aviso = () => screen.findByRole("region", { name: "Aviso de la semana" });

    it("Regular: «Toca repasar», lleva a la primera lección sin ver y marca la categoría", async () => {
      mockListarHistorial.mockResolvedValue(auditoria("REGULAR"));
      renderPagina();

      const caja = await aviso();
      expect(within(caja).getByText("Toca repasar: Dónde llevar escombros")).toBeInTheDocument();
      expect(within(caja).getByRole("link", { name: "Repasar" })).toHaveAttribute(
        "href",
        `/catalogo-educativo/leccion/${modulos[2].id_contenido}`,
      );
      expect(within(await tarjetaDe(ECOPUNTOS)).getByText("Toca repasar")).toBeInTheDocument();
    });

    it("todo el tema: lo dice, cuenta cuántas lleva y abre la primera pendiente", async () => {
      mockListarHistorial.mockResolvedValue(auditoria("DEFICIENTE", SEPARACION));
      renderPagina();

      const caja = await aviso();
      expect(await within(caja).findByText(`Toca repasar: ${SEPARACION}`)).toBeInTheDocument();
      expect(within(caja).getByText(/Llevas 0 de 2\./)).toBeInTheDocument();
    });

    it("al repasar todo lo marcado sale en verde y sin botón", async () => {
      mockListarHistorial.mockResolvedValue(auditoria("REGULAR"));
      mockObtenerRepaso.mockResolvedValue({
        marcadas: [modulos[2].id_contenido],
        pendientes: [],
      });
      renderPagina();

      const caja = await aviso();
      expect(within(caja).getByText("Repasaste lo pendiente")).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Repasar" })).not.toBeInTheDocument();
      expect(screen.queryByText("Toca repasar")).not.toBeInTheDocument();
      mockObtenerRepaso.mockReset();
      mockObtenerRepaso.mockImplementation(repasoDeLaAuditoria);
    });

    it("Buena: dice que va bien y no pide repasar", async () => {
      mockListarHistorial.mockResolvedValue(auditoria("BUENA"));
      renderPagina();

      const caja = await aviso();
      expect(within(caja).getByText("Tu conjunto va bien esta semana")).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Repasar" })).not.toBeInTheDocument();
    });

    it("sin auditorías lo dice", async () => {
      renderPagina();

      expect(
        within(await aviso()).getByText(/Todavía no hay una auditoría de tu conjunto/),
      ).toBeInTheDocument();
    });

    it("una categoría sin lecciones no ofrece «Repasar»", async () => {
      mockListarHistorial.mockResolvedValue(auditoria("DEFICIENTE", "Un tema sin lecciones"));
      renderPagina();

      await aviso();
      expect(screen.queryByRole("link", { name: "Repasar" })).not.toBeInTheDocument();
    });

    it("si no se puede consultar la auditoría, el resto se ve igual", async () => {
      mockListarHistorial.mockRejectedValue(new Error("falló"));
      renderPagina();

      expect(await tarjetaDe(ECOPUNTOS)).toBeInTheDocument();
      expect(screen.queryByRole("region", { name: "Aviso de la semana" })).not.toBeInTheDocument();
    });
  });
});
