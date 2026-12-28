/**
 * Archivo: __tests__/pages/AdminModuloFormPage.test.tsx
 * ¿Qué? El formulario de módulo en su propia página (issue #960): tarjetas, vista previa, quiz y guardado.
 */

import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, vi } from "vitest";

import { AdminModuloFormPage } from "@/pages/AdminModuloFormPage";
import { AuthContext } from "@/context/authContextDef";
import { defaultAuthContext, mockUser } from "../helpers";

const mockGet = vi.fn();
const mockPost = vi.fn();
const mockPut = vi.fn();

vi.mock("axios", () => {
  const instance = {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
    put: (...args: unknown[]) => mockPut(...args),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
    defaults: {},
  };
  return { default: { ...instance, create: () => instance } };
});

const categorias = [{ id_categoria: "cat-1", nombre: "Separación en la fuente" }];
const pregunta = {
  texto: "¿Dónde va?",
  opciones: ["Blanca", "Negra", "Verde"],
  correcta: 0,
  tema: null,
};
const modulo = {
  id_contenido: "m1",
  id_categoria: "cat-1",
  modulo_categoria: "Separación en la fuente",
  titulo_tema: "Bolsa blanca",
  cuerpo_texto: "De qué trata.\n\n**Qué va:** papel limpio.\n\nFuente: Resolución 2184.",
  url_video: null,
  url_guia: null,
  resumen: ["Va limpio y seco"],
  palabras_clave: ["carton"],
  tiene_quiz: false,
  orden: 1,
  fecha_publicacion: "2026-08-18",
};

function abrir(ruta: string) {
  const router = createMemoryRouter(
    [
      { path: "/admin/contenido-educativo", element: <p>Lista de módulos</p> },
      { path: "/admin/contenido-educativo/nuevo", element: <AdminModuloFormPage /> },
      { path: "/admin/contenido-educativo/:id/editar", element: <AdminModuloFormPage /> },
    ],
    { initialEntries: ["/admin/contenido-educativo", ruta], initialIndex: 1 },
  );
  render(
    <AuthContext.Provider value={{ ...defaultAuthContext, user: mockUser, isAuthenticated: true }}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );
  return router;
}

describe("AdminModuloFormPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockImplementation((url: string) => {
      if (url.includes("/categorias-educativas")) return Promise.resolve({ data: categorias });
      if (url.endsWith("/preguntas")) return Promise.resolve({ data: [pregunta] });
      return Promise.resolve({ data: modulo });
    });
    mockPost.mockResolvedValue({ data: modulo });
    mockPut.mockResolvedValue({ data: modulo });
  });

  it("crea un módulo y guarda las tarjetas como texto con encabezados", async () => {
    const user = userEvent.setup();
    abrir("/admin/contenido-educativo/nuevo");

    await user.selectOptions(await screen.findByLabelText("Categoría"), "cat-1");
    await user.type(screen.getByLabelText("Título"), "Bolsa negra");
    await user.type(screen.getByLabelText("Subtítulo"), "Qué va");
    await user.type(screen.getByLabelText("Texto"), "Lo que no se puede aprovechar.");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(mockPost).toHaveBeenCalled());
    expect(mockPost.mock.calls[0][1]).toMatchObject({
      id_categoria: "cat-1",
      cuerpo_texto: "## Qué va\n\nLo que no se puede aprovechar.",
      preguntas: [],
    });
  });

  it("al editar conserva introducción y fuente de una lección anterior, y sus preguntas", async () => {
    const user = userEvent.setup();
    abrir("/admin/contenido-educativo/m1/editar");

    expect(await screen.findByDisplayValue("De qué trata.")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Resolución 2184.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(mockPut).toHaveBeenCalled());
    expect(mockPut.mock.calls[0][1]).toMatchObject({
      cuerpo_texto: "De qué trata.\n\n## Qué va\n\npapel limpio.\n\n## Fuente\n\nResolución 2184.",
      resumen: ["Va limpio y seco"],
      palabras_clave: ["carton"],
      preguntas: [pregunta],
    });
  });

  it("no guarda si faltan datos y lo señala en cada campo", async () => {
    const user = userEvent.setup();
    abrir("/admin/contenido-educativo/nuevo");

    await user.click(await screen.findByRole("button", { name: "Guardar" }));

    expect(screen.getByText("Elige una categoría.")).toBeInTheDocument();
    expect(screen.getByText("Escribe al menos una tarjeta con texto.")).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });

  it("una pregunta a medias no deja guardar", async () => {
    const user = userEvent.setup();
    abrir("/admin/contenido-educativo/m1/editar");

    await user.click(await screen.findByText("Pregunta 2"));
    await user.type(screen.getAllByLabelText("Pregunta")[1], "¿Y esto?");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(screen.getByText("Está incompleta")).toBeInTheDocument();
    expect(mockPut).not.toHaveBeenCalled();
  });

  it("quitar una tarjeta pide confirmación", async () => {
    const user = userEvent.setup();
    abrir("/admin/contenido-educativo/m1/editar");

    await user.click(await screen.findByRole("button", { name: "Quitar Qué va" }));
    expect(screen.getByDisplayValue("papel limpio.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sí, quitar la tarjeta" }));

    expect(screen.queryByDisplayValue("papel limpio.")).not.toBeInTheDocument();
  });

  it("salir con cambios sin guardar pide confirmación", async () => {
    const user = userEvent.setup();
    abrir("/admin/contenido-educativo/nuevo");

    await user.type(await screen.findByLabelText("Título"), "Algo");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByText("Lista de módulos")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sí, salir" }));

    expect(screen.getByText("Lista de módulos")).toBeInTheDocument();
  });

  it("la flecha «atrás» del navegador también pregunta, y «Cancelar» deja en el formulario", async () => {
    const user = userEvent.setup();
    const router = abrir("/admin/contenido-educativo/nuevo");

    await user.type(await screen.findByLabelText("Título"), "Algo");
    await act(() => router.navigate(-1));
    const ventana = await screen.findByRole("dialog");
    await user.click(within(ventana).getByRole("button", { name: "Cancelar" }));

    expect(screen.getByDisplayValue("Algo")).toBeInTheDocument();
  });

  it("sin cambios, «atrás» sale sin preguntar", async () => {
    const router = abrir("/admin/contenido-educativo/nuevo");

    await screen.findByLabelText("Título");
    await act(() => router.navigate(-1));

    expect(screen.getByText("Lista de módulos")).toBeInTheDocument();
  });
});
