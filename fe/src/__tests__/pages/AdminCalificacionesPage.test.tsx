/**
 * Archivo: __tests__/pages/AdminCalificacionesPage.test.tsx
 * Descripción: Tests de "Calificaciones por conjunto" del Administrador del Sistema (RQF-009): filtros,
 *              periodo, paginación, resumen de la semana y detalle. Antes era una pestaña de
 *              "Contenido educativo" (issue #959).
 */

import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, beforeEach, afterEach } from "vitest";
import { Route, Routes, useLocation } from "react-router-dom";
import { AdminCalificacionesPage } from "@/pages/AdminCalificacionesPage";
import { renderWithProviders, mockUser } from "../helpers";
import type { ContenidoEducativo } from "@/lib/contenidoEducativoApi";
import type { AuditoriaAdmin } from "@/lib/auditoriaConjuntoApi";
import { domingoDeLunesUTC, fechaBogota, isoToDateInputUTC } from "@/lib/dateFormat";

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
const SEMANA_ACTUAL = "2026-09-21";

const moduloExistente: ContenidoEducativo = {
  id_contenido: "00000000-0000-7000-8000-000000000001",
  modulo_categoria: "Separación en la fuente",
  id_categoria: "Separación en la fuente",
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

// ¿Qué? Mismo conjunto que califMalo (c1), otro día de la semana y nivel Regular.
const califRegular: AuditoriaAdmin = {
  ...califMalo,
  id_auditoria: "a3",
  nivel_desempeno: "REGULAR",
  descripcion: "Faltan bolsas verdes.",
  created_at: "2026-09-23T15:00:00Z",
};

// ¿Qué? 2026-09-28T02:00Z = domingo 27 a las 9 p. m. en Bogotá: todavía es del 27, no del 28.
const califDomingoNoche: AuditoriaAdmin = {
  ...califMalo,
  id_auditoria: "a4",
  nivel_desempeno: "BUENA",
  nombre_conjunto: "Conjunto Domingo",
  id_conjunto_residencial: "c3",
  id_localidad: 2,
  nombre_localidad: "Chapinero",
  created_at: "2026-09-28T02:00:00Z",
};

const califBueno: AuditoriaAdmin = {
  id_auditoria: "a2",
  id_conjunto_residencial: "c2",
  nombre_conjunto: "Reserva de Prueba",
  id_localidad: 2,
  nombre_localidad: "Chapinero",
  nivel_desempeno: "BUENA",
  tema_educativo: "Tipos de residuos y su preparación",
  id_categoria: "Tipos de residuos y su preparación",
  descripcion: null,
  ruta_evidencia: "/uploads/evidencias-auditoria/foto2.jpg",
  ruta_evidencia_2: null,
  ruta_evidencia_3: null,
  created_at: "2026-09-22T09:00:00Z",
  nombre_reciclador: "Marta Peña",
  avisados: 0,
};

// ¿Qué? Distingue las 4 rutas que golpea la página: catálogo, envíos de un
//       módulo, auditorías del Admin (por semana o "recientes"), y el
//       buscador de conjuntos — todas vacías por defecto. Cada test que
//       necesita datos puntuales llama a esta misma función como respaldo
//       (en vez de un "return Promise.resolve({ data: [] })" a ciegas), para
//       que /auditorias-conjunto/admin nunca devuelva un arreglo plano
//       donde el componente espera { items, total }.
function respuestaPorDefecto(url: string) {
  if (url.includes("/contenido-educativo") && url.includes("/envios")) return { data: [] };
  if (url.includes("/contenido-educativo")) return { data: [] };
  if (url.includes("/auditorias-conjunto/admin/resumen-semana")) {
    return {
      data: { lunes: SEMANA_ACTUAL, bueno: 0, regular: 0, malo: 0 },
    };
  }
  if (url.includes("/auditorias-conjunto/admin")) {
    return { data: { items: [], total: 0, conteos: { BUENA: 0, REGULAR: 0, DEFICIENTE: 0 } } };
  }
  if (url.includes("/geography/conjuntos/todos")) return { data: [] };
  return { data: [] };
}

function mockRespuestasVacias() {
  mockGet.mockImplementation((url: string) => Promise.resolve(respuestaPorDefecto(url)));
}

// ¿Qué? Issue #618: simula el servidor de calificaciones — filtra, ordena, corta en páginas y cuenta por nivel
//       igual que GET /auditorias-conjunto/admin, y responde el resumen de la semana, las localidades y los
//       conjuntos. Así las pruebas comprueban lo que la pantalla PIDE y lo que muestra con la respuesta.
function simularServidor(
  auditorias: AuditoriaAdmin[],
  extra: { modulos?: ContenidoEducativo[] } = {},
) {
  const dia = (iso: string) => fechaBogota(iso);
  mockGet.mockImplementation((url: string, config?: { params?: Record<string, unknown> }) => {
    const params = config?.params ?? {};
    if (url.includes("/auditorias-conjunto/admin/resumen-semana")) {
      const lunes = String(params.lunes);
      const domingo = isoToDateInputUTC(domingoDeLunesUTC(lunes).toISOString());
      const semana = auditorias.filter(
        (a) => dia(a.created_at) >= lunes && dia(a.created_at) <= domingo,
      );
      return Promise.resolve({
        data: {
          lunes,
          bueno: semana.filter((a) => a.nivel_desempeno === "BUENA").length,
          regular: semana.filter((a) => a.nivel_desempeno === "REGULAR").length,
          malo: semana.filter((a) => a.nivel_desempeno === "DEFICIENTE").length,
        },
      });
    }
    if (url.includes("/auditorias-conjunto/admin")) {
      const {
        desde,
        hasta,
        id_localidad,
        id_conjunto,
        buscar,
        nivel,
        orden = "recientes",
        limit = 100,
        offset = 0,
      } = params as {
        desde?: string;
        hasta?: string;
        id_localidad?: number;
        id_conjunto?: string;
        buscar?: string;
        nivel?: string;
        orden?: string;
        limit?: number;
        offset?: number;
      };
      const q = buscar?.toLowerCase();
      const sinNivel = auditorias
        .filter((a) => !desde || dia(a.created_at) >= desde)
        .filter((a) => !hasta || dia(a.created_at) <= hasta)
        .filter((a) => !id_localidad || a.id_localidad === id_localidad)
        .filter((a) => !id_conjunto || a.id_conjunto_residencial === id_conjunto)
        .filter(
          (a) =>
            !q ||
            `${a.nombre_conjunto} ${a.tema_educativo} ${a.descripcion ?? ""}`
              .toLowerCase()
              .includes(q),
        );
      const gravedad: Record<string, number> = { DEFICIENTE: 0, REGULAR: 1, BUENA: 2 };
      const masReciente = (a: AuditoriaAdmin, b: AuditoriaAdmin) =>
        a.created_at < b.created_at ? 1 : -1;
      const comparadores: Record<string, (a: AuditoriaAdmin, b: AuditoriaAdmin) => number> = {
        criticas: (a, b) =>
          gravedad[a.nivel_desempeno] - gravedad[b.nivel_desempeno] || masReciente(a, b),
        recientes: masReciente,
        conjunto: (a, b) => a.nombre_conjunto.localeCompare(b.nombre_conjunto) || masReciente(a, b),
      };
      const filtradas = sinNivel
        .filter((a) => !nivel || a.nivel_desempeno === nivel)
        .sort(comparadores[orden]);
      const cuenta = (n: string) => sinNivel.filter((a) => a.nivel_desempeno === n).length;
      return Promise.resolve({
        data: {
          items: filtradas.slice(offset, offset + limit),
          total: filtradas.length,
          conteos: {
            BUENA: cuenta("BUENA"),
            REGULAR: cuenta("REGULAR"),
            DEFICIENTE: cuenta("DEFICIENTE"),
          },
        },
      });
    }
    if (url.includes("/geography/localidades")) {
      return Promise.resolve({
        data: [
          { id_localidad: 1, nombre_localidad: "Usaquén" },
          { id_localidad: 2, nombre_localidad: "Chapinero" },
        ],
      });
    }
    if (url.includes("/geography/conjuntos/todos")) {
      const idLocalidad = params.id_localidad as number | undefined;
      const conjuntos = new Map(auditorias.map((a) => [a.id_conjunto_residencial, a]));
      return Promise.resolve({
        data: [...conjuntos.values()]
          .filter((a) => !idLocalidad || a.id_localidad === idLocalidad)
          .map((a) => ({
            id_conjunto_residencial: a.id_conjunto_residencial,
            nombre_conjunto: a.nombre_conjunto,
            nombre_localidad: a.nombre_localidad,
          })),
      });
    }
    if (url.includes("/contenido-educativo") && !url.includes("/envios"))
      return Promise.resolve({ data: extra.modulos ?? [] });
    return Promise.resolve(respuestaPorDefecto(url));
  });
}

// ¿Qué? Los nombres de conjunto también salen como <option> del selector de conjunto: se busca
//       dentro de la tabla para no encontrar el mismo texto dos veces.
const enTabla = () => within(screen.getByRole("table"));
// ¿Qué? La primera vez la tabla aparece cuando llega la respuesta (antes se muestra "Cargando…").
const tablaLista = async () => within(await screen.findByRole("table"));

// ¿Qué? Ocupa el lugar de "Contenido educativo" para ver con qué módulo se llega.
function Destino() {
  return <p>Contenido, módulo {(useLocation().state as { modulo: string }).modulo}</p>;
}

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/" element={<AdminCalificacionesPage />} />
      <Route path="/admin/contenido-educativo" element={<Destino />} />
    </Routes>,
    { authContext: { user: mockUser, isAuthenticated: true } },
  );
}

describe("AdminCalificacionesPage", () => {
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

  // ¿Qué? Issue #618: el servidor filtra, ordena y corta; estas pruebas simulan ese servidor y comprueban lo que la
  //       pantalla le pide y lo que muestra con su respuesta.
  const pedidosAAuditorias = () =>
    mockGet.mock.calls
      .filter(([url]) => String(url).endsWith("/auditorias-conjunto/admin"))
      .map(([, config]) => (config as { params: Record<string, unknown> }).params);
  const ultimoPedido = () => pedidosAAuditorias().at(-1)!;

  // ¿Qué? Cada calificación se identifica por su observación (la 4.ª celda de la fila).
  const OBS_MALO = "Bolsas mezcladas en varios pisos.";
  const OBS_REGULAR = "Faltan bolsas verdes.";
  const OBS_DOMINGO = "Todo en orden el domingo.";
  const domingo: AuditoriaAdmin = { ...califDomingoNoche, descripcion: OBS_DOMINGO };

  const observacionesEnTabla = () =>
    enTabla()
      .getAllByRole("row")
      .slice(1)
      .map((fila) => within(fila).getAllByRole("cell")[3].textContent);

  const montar = async (items: AuditoriaAdmin[]) => {
    simularServidor(items);
    const user = userEvent.setup({ delay: null });
    renderPage();
    await screen.findByRole("table");
    return user;
  };

  it("consulta la semana actual al montar, de a 10 filas y con el peor primero", async () => {
    renderPage();
    await waitFor(() => expect(pedidosAAuditorias().length).toBeGreaterThan(0));
    expect(pedidosAAuditorias()).toContainEqual(
      expect.objectContaining({
        desde: SEMANA_ACTUAL,
        hasta: "2026-09-27",
        limit: 10,
        offset: 0,
        orden: "criticas",
      }),
    );
  });

  // ¿Qué? Domingo 20 de septiembre a las 9 p. m. en Bogotá = lunes 21 a las 2 a. m. en UTC.
  // ¿Para qué? El backend corta la semana en hora de Bogotá: ese domingo todavía es de la semana
  //           del 14 al 20, así que la pantalla no debe dar por empezada la del 21.
  it("el domingo en la noche (hora de Bogotá) la semana en curso sigue siendo la que termina ese domingo", async () => {
    vi.setSystemTime(new Date("2026-09-21T02:00:00Z"));
    renderPage();

    await screen.findByText("14–20 sep");
    expect(screen.getByRole("button", { name: "Semana siguiente" })).toBeDisabled();
    await waitFor(() =>
      expect(pedidosAAuditorias()).toContainEqual(
        expect.objectContaining({ desde: "2026-09-14", hasta: "2026-09-20" }),
      ),
    );
  });

  it("sin calificaciones y sin filtros dice que todavía no hay en el periodo (no 'con esos filtros')", async () => {
    renderPage();
    expect(
      await screen.findByText("Todavía no hay calificaciones en este periodo."),
    ).toBeInTheDocument();
  });

  it("lista las calificaciones de la semana con su semáforo y sus observaciones", async () => {
    await montar([califMalo, califBueno]);
    expect(enTabla().getByText("Reserva de Prueba")).toBeInTheDocument();
    expect(screen.getByText("Bolsas mezcladas en varios pisos.")).toBeInTheDocument();
    // ¿Qué? Se acota al <tr> de cada calificación porque "Malo"/"Bueno" también aparecen como etiquetas fijas
    //       en la tarjeta "Semana en curso" — sin acotar, getByText encuentra dos coincidencias.
    const filaMalo = enTabla().getByText("Torres de Aranjuez").closest("tr")!;
    expect(within(filaMalo).getByText("Malo")).toBeInTheDocument();
    const filaBuena = enTabla().getByText("Reserva de Prueba").closest("tr")!;
    expect(within(filaBuena).getByText("Bueno")).toBeInTheDocument();
  });

  it("los botones de nivel muestran los conteos del servidor y filtran pidiéndolo al servidor", async () => {
    const user = await montar([califMalo, califBueno, califRegular, domingo]);
    expect(screen.getByRole("button", { name: "Todas 4" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Malo 1" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Malo 1" }));

    await waitFor(() =>
      expect(ultimoPedido()).toEqual(expect.objectContaining({ nivel: "DEFICIENTE", offset: 0 })),
    );
    await waitFor(() => expect(observacionesEnTabla()).toEqual([OBS_MALO]));
    // Los conteos no cambian al elegir un nivel: cuentan con los demás filtros, no con este.
    expect(screen.getByRole("button", { name: "Regular 1" })).toBeInTheDocument();
  });

  it("la búsqueda espera a que termines de escribir y se la manda al servidor", async () => {
    const user = await montar([califMalo, califBueno]);
    const antes = pedidosAAuditorias().length;

    await user.type(screen.getByPlaceholderText("Buscar conjunto u observación…"), "Reserva");

    await waitFor(() =>
      expect(ultimoPedido()).toEqual(expect.objectContaining({ buscar: "Reserva" })),
    );
    // Una sola petición nueva con el texto completo, no una por tecla.
    expect(pedidosAAuditorias().length - antes).toBeLessThanOrEqual(2);
    await waitFor(() =>
      expect(enTabla().queryByText("Torres de Aranjuez")).not.toBeInTheDocument(),
    );
    expect(enTabla().getByText("Reserva de Prueba")).toBeInTheDocument();
  });

  it("al elegir una localidad pide solo esa localidad y los conteos se recalculan", async () => {
    const user = await montar([califMalo, califBueno, califRegular, domingo]);
    await screen.findByRole("option", { name: "Chapinero" });

    await user.selectOptions(screen.getByLabelText("Localidad"), "2");

    await waitFor(() =>
      expect(ultimoPedido()).toEqual(expect.objectContaining({ id_localidad: 2 })),
    );
    expect(await screen.findByRole("button", { name: "Todas 2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Malo 0" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bueno 2" })).toBeInTheDocument();
  });

  it("elige un conjunto en el buscador (acotado a la localidad) y se lo manda al servidor", async () => {
    const user = await montar([califMalo, califBueno, califRegular]);
    await screen.findByRole("option", { name: "Usaquén" });
    await user.selectOptions(screen.getByLabelText("Localidad"), "1");

    await user.type(screen.getByPlaceholderText("Buscar conjunto…"), "Torres");
    await user.click(await screen.findByText("Torres de Aranjuez — Usaquén"));

    await waitFor(() =>
      expect(ultimoPedido()).toEqual(
        expect.objectContaining({ id_localidad: 1, id_conjunto: "c1" }),
      ),
    );
    expect(mockGet).toHaveBeenCalledWith(
      expect.stringContaining("/geography/conjuntos/todos"),
      expect.objectContaining({ params: expect.objectContaining({ id_localidad: 1 }) }),
    );
    await waitFor(() => expect(observacionesEnTabla()).toEqual([OBS_MALO, OBS_REGULAR]));
  });

  it("al cambiar de localidad se reinicia el conjunto elegido (podría no ser de la nueva)", async () => {
    const user = await montar([califMalo, califBueno, califRegular]);
    await screen.findByRole("option", { name: "Chapinero" });
    await user.selectOptions(screen.getByLabelText("Localidad"), "1");
    await user.type(screen.getByPlaceholderText("Buscar conjunto…"), "Torres");
    await user.click(await screen.findByText("Torres de Aranjuez — Usaquén"));
    await waitFor(() =>
      expect(ultimoPedido()).toEqual(expect.objectContaining({ id_conjunto: "c1" })),
    );

    await user.selectOptions(screen.getByLabelText("Localidad"), "2");

    await waitFor(() => expect(ultimoPedido()).not.toHaveProperty("id_conjunto", "c1"));
    expect(ultimoPedido()).toEqual(expect.objectContaining({ id_localidad: 2 }));
  });

  it("ordena: peor calificación primero por defecto, y se puede cambiar", async () => {
    const user = await montar([califMalo, califBueno, califRegular, domingo]);
    expect(observacionesEnTabla()).toEqual([
      OBS_MALO,
      OBS_REGULAR,
      OBS_DOMINGO,
      "Sin observaciones",
    ]);

    await user.selectOptions(screen.getByLabelText("Ordenar por"), "recientes");
    await waitFor(() =>
      expect(observacionesEnTabla()).toEqual([
        OBS_DOMINGO,
        OBS_REGULAR,
        "Sin observaciones",
        OBS_MALO,
      ]),
    );
    expect(ultimoPedido()).toEqual(expect.objectContaining({ orden: "recientes" }));

    await user.selectOptions(screen.getByLabelText("Ordenar por"), "conjunto");
    await waitFor(() =>
      expect(observacionesEnTabla()).toEqual([
        OBS_DOMINGO,
        "Sin observaciones",
        OBS_REGULAR,
        OBS_MALO,
      ]),
    );
  });

  it("'Limpiar filtros' solo aparece con algún filtro activo y los deja todos en blanco", async () => {
    const user = await montar([califMalo, califBueno, califRegular, domingo]);
    await screen.findByRole("option", { name: "Usaquén" });
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Localidad"), "1");
    await user.click(screen.getByRole("button", { name: /^Malo/ }));
    await user.type(screen.getByPlaceholderText("Buscar conjunto u observación…"), "bolsas");
    await user.click(await screen.findByRole("button", { name: "Limpiar filtros" }));

    await waitFor(() => expect(ultimoPedido().buscar).toBeUndefined());
    expect(ultimoPedido().nivel).toBeUndefined();
    expect(ultimoPedido().id_localidad).toBeUndefined();
    expect(screen.getByLabelText("Localidad")).toHaveValue("");
    expect(screen.getByPlaceholderText("Buscar conjunto u observación…")).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).not.toBeInTheDocument();
  });

  it("con filtros sin resultados dice 'con esos filtros'", async () => {
    const user = await montar([califMalo, califBueno]);
    await user.type(screen.getByPlaceholderText("Buscar conjunto u observación…"), "zzz");
    expect(
      await screen.findByText("No hay calificaciones con esos filtros en este periodo."),
    ).toBeInTheDocument();
  });

  describe("paginación", () => {
    const muchas = Array.from({ length: 12 }, (_, i) => ({
      ...califMalo,
      id_auditoria: `m${i}`,
      nombre_conjunto: `Conjunto ${String(i).padStart(2, "0")}`,
      descripcion: `Obs ${i}`,
      created_at: `2026-09-21T${String(10 + i).padStart(2, "0")}:00:00Z`,
    }));

    it("muestra 10 filas, el total y pide la siguiente página al servidor", async () => {
      const user = await montar(muchas);
      expect(observacionesEnTabla()).toHaveLength(10);
      expect(screen.getByText("Mostrando 1–10 de 12")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Página siguiente" }));

      await waitFor(() =>
        expect(ultimoPedido()).toEqual(expect.objectContaining({ offset: 10, limit: 10 })),
      );
      expect(await screen.findByText("Mostrando 11–12 de 12")).toBeInTheDocument();
      expect(observacionesEnTabla()).toHaveLength(2);
    });

    it("cambiar un filtro vuelve a la página 1", async () => {
      const user = await montar(muchas);
      await user.click(screen.getByRole("button", { name: "Página siguiente" }));
      await screen.findByText("Mostrando 11–12 de 12");

      await user.selectOptions(screen.getByLabelText("Ordenar por"), "recientes");

      await waitFor(() =>
        expect(ultimoPedido()).toEqual(expect.objectContaining({ offset: 0, orden: "recientes" })),
      );
      expect(await screen.findByText("Mostrando 1–10 de 12")).toBeInTheDocument();
    });
  });

  describe("periodo: semana, mes o personalizado", () => {
    it("navega a la semana anterior, y 'siguiente' se deshabilita en la semana en curso", async () => {
      const user = userEvent.setup({ delay: null });
      renderPage();
      await screen.findByText("21–27 sep");
      expect(screen.getByRole("button", { name: "Semana siguiente" })).toBeDisabled();

      await user.click(screen.getByRole("button", { name: "Semana anterior" }));

      expect(await screen.findByText("14–20 sep")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Semana siguiente" })).not.toBeDisabled();
      await waitFor(() =>
        expect(ultimoPedido()).toEqual(
          expect.objectContaining({ desde: "2026-09-14", hasta: "2026-09-20" }),
        ),
      );
    });

    it("el modo Mes pide el mes entero, se mueve con flechas y no pasa del mes actual", async () => {
      const user = userEvent.setup({ delay: null });
      renderPage();
      await screen.findByText("21–27 sep");

      await user.click(screen.getByRole("tab", { name: "Mes" }));

      expect(await screen.findByText(/septiembre de 2026/i)).toBeInTheDocument();
      await waitFor(() =>
        expect(ultimoPedido()).toEqual(
          expect.objectContaining({ desde: "2026-09-01", hasta: "2026-09-30" }),
        ),
      );
      expect(screen.getByRole("button", { name: "Mes siguiente" })).toBeDisabled();

      await user.click(screen.getByRole("button", { name: "Mes anterior" }));

      expect(await screen.findByText(/agosto de 2026/i)).toBeInTheDocument();
      await waitFor(() =>
        expect(ultimoPedido()).toEqual(
          expect.objectContaining({ desde: "2026-08-01", hasta: "2026-08-31" }),
        ),
      );
      expect(screen.getByRole("button", { name: "Mes siguiente" })).not.toBeDisabled();
    });

    it("el modo Personalizado acepta cualquier rango, con varias semanas", async () => {
      const user = userEvent.setup({ delay: null });
      renderPage();
      await screen.findByText("21–27 sep");

      await user.click(screen.getByRole("tab", { name: "Personalizado" }));
      fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-08-10" } });
      fireEvent.change(screen.getByLabelText("Hasta"), { target: { value: "2026-09-15" } });

      await waitFor(() =>
        expect(ultimoPedido()).toEqual(
          expect.objectContaining({ desde: "2026-08-10", hasta: "2026-09-15" }),
        ),
      );
      // No se puede elegir una fecha futura.
      expect(screen.getByLabelText("Hasta")).toHaveAttribute("max", "2026-09-21");
    });

    it("'Hasta' anterior a 'Desde' se avisa y no se manda al servidor", async () => {
      const user = userEvent.setup({ delay: null });
      renderPage();
      await screen.findByText("21–27 sep");
      await user.click(screen.getByRole("tab", { name: "Personalizado" }));
      fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-09-15" } });
      await waitFor(() =>
        expect(ultimoPedido()).toEqual(expect.objectContaining({ desde: "2026-09-15" })),
      );
      const pedidos = pedidosAAuditorias().length;

      fireEvent.change(screen.getByLabelText("Hasta"), { target: { value: "2026-09-01" } });

      expect(await screen.findByRole("alert")).toHaveTextContent(
        '"Hasta" no puede ser anterior a "Desde".',
      );
      expect(pedidosAAuditorias().length).toBe(pedidos);
    });
  });

  describe("semana en curso vacía", () => {
    const califSemanaPasada: AuditoriaAdmin = {
      ...califBueno,
      created_at: "2026-09-20T09:00:00Z",
    };

    it("abre en la última semana con datos y lo explica, con un botón para volver a esta semana", async () => {
      simularServidor([califSemanaPasada]); // 20 de septiembre: la semana en curso (21–27) no tiene nada
      const user = userEvent.setup({ delay: null });
      renderPage();

      expect(
        await screen.findByText(/La semana en curso todavía no tiene calificaciones/),
      ).toBeInTheDocument();
      expect(screen.getByText(/última semana con datos \(14–20 sep\)/)).toBeInTheDocument();
      expect(await (await tablaLista()).findByText("Reserva de Prueba")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Ver esta semana" }));

      expect(await screen.findByText("21–27 sep")).toBeInTheDocument();
      expect(
        screen.queryByText(/La semana en curso todavía no tiene calificaciones/),
      ).not.toBeInTheDocument();
      expect(
        await screen.findByText("Todavía no hay calificaciones en este periodo."),
      ).toBeInTheDocument();
    });

    it("no salta de semana si la semana en curso sí tiene calificaciones", async () => {
      await montar([califMalo, califBueno]);
      expect(screen.getByText("21–27 sep")).toBeInTheDocument();
      expect(
        screen.queryByText(/La semana en curso todavía no tiene calificaciones/),
      ).not.toBeInTheDocument();
    });

    it("la franja desaparece al moverse de semana por cuenta propia", async () => {
      simularServidor([califSemanaPasada]);
      const user = userEvent.setup({ delay: null });
      renderPage();
      await screen.findByText(/La semana en curso todavía no tiene calificaciones/);

      await user.click(screen.getByRole("button", { name: "Semana anterior" }));

      expect(
        screen.queryByText(/La semana en curso todavía no tiene calificaciones/),
      ).not.toBeInTheDocument();
    });
  });

  it("las tarjetas de arriba salen del resumen del servidor", async () => {
    simularServidor([califMalo, califRegular, califBueno]);
    renderPage();
    await waitFor(() =>
      expect(mockGet).toHaveBeenCalledWith(
        expect.stringContaining("/auditorias-conjunto/admin/resumen-semana"),
        expect.objectContaining({ params: { lunes: SEMANA_ACTUAL } }),
      ),
    );
  });

  it("abre el modal de la auditoría de una calificación Mala, con las fotos y el módulo recomendado", async () => {
    simularServidor([califMalo], { modulos: [moduloExistente] });
    const user = userEvent.setup({ delay: null });
    renderPage();
    await user.click(await (await tablaLista()).findByText("Torres de Aranjuez"));

    // ¿Qué? Issue #619: es el mismo modal que ven los demás roles, con la ficha ya cargada (no se pide al servidor:
    //       GET /auditorias-conjunto/{id} rechaza al Admin del Sistema).
    const modal = await screen.findByRole("dialog", { name: "Resultado de la auditoría" });
    expect(within(modal).getByText("Carlos Gómez")).toBeInTheDocument();
    expect(
      within(modal).getByRole("button", { name: "Ver foto en tamaño completo" }),
    ).toBeInTheDocument();
    // ¿Qué? El mock de t() en __tests__/setup.ts no pluraliza (siempre usa la forma "_other" en bare) — se
    //       verifica con una expresión regular sin la "s" final, así sirve tanto aquí como con el i18next real.
    expect(within(modal).getByText("Contenido recomendado")).toBeInTheDocument();
    expect(within(modal).getByText(/Se avisó a 12 residente/)).toBeInTheDocument();
    expect(within(modal).getByRole("button", { name: /Código de colores/ })).toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalledWith(
      expect.stringContaining("/auditorias-conjunto/a1"),
      expect.anything(),
    );
  });

  it("el módulo recomendado del modal lleva a 'Contenido educativo' con ese módulo", async () => {
    simularServidor([califMalo], { modulos: [moduloExistente] });
    const user = userEvent.setup({ delay: null });
    renderPage();
    await user.click(await (await tablaLista()).findByText("Torres de Aranjuez"));
    const modal = await screen.findByRole("dialog", { name: "Resultado de la auditoría" });

    await user.click(within(modal).getByRole("button", { name: /Código de colores/ }));

    expect(
      await screen.findByText(`Contenido, módulo ${moduloExistente.id_contenido}`),
    ).toBeInTheDocument();
  });

  // ¿Qué? Issue #587: pasados 6 meses la foto se borra (rutas en null) y el detalle lo avisa.
  it("el detalle de una calificación sin fotos (ya se borraron) lo avisa y conserva lo demás", async () => {
    const sinFotos: AuditoriaAdmin = {
      ...califMalo,
      ruta_evidencia: null,
      ruta_evidencia_2: null,
      ruta_evidencia_3: null,
    };
    simularServidor([sinFotos]);
    const user = userEvent.setup({ delay: null });
    renderPage();
    await user.click(await (await tablaLista()).findByText("Torres de Aranjuez"));

    const modal = await screen.findByRole("dialog", { name: "Resultado de la auditoría" });
    expect(within(modal).getByText(/La foto ya no está disponible/)).toBeInTheDocument();
    expect(
      within(modal).queryByRole("button", { name: "Ver foto en tamaño completo" }),
    ).not.toBeInTheDocument();
    expect(within(modal).getByText("Carlos Gómez")).toBeInTheDocument();
  });

  it("el detalle de una calificación Buena dice que no hay recomendación", async () => {
    simularServidor([{ ...califBueno, created_at: "2026-09-21T09:00:00Z" }]);
    const user = userEvent.setup({ delay: null });
    renderPage();
    await user.click(await (await tablaLista()).findByText("Reserva de Prueba"));

    expect(
      await screen.findByText(
        "Una calificación Buena no genera recomendación: no hay nada que mejorar en este tema.",
      ),
    ).toBeInTheDocument();
  });
});
