/**
 * Archivo: __tests__/pages/QuizLeccionPage.test.tsx
 * ¿Qué? El quiz del Residente (issue #961): una pregunta a la vez, envío y resultado.
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, vi } from "vitest";

import { QuizLeccionPage } from "@/pages/QuizLeccionPage";
import { AuthContext } from "@/context/authContextDef";
import { defaultAuthContext, mockUser } from "../helpers";

const mockGet = vi.fn();
const mockPost = vi.fn();

vi.mock("axios", () => {
  const instance = {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
    defaults: {},
  };
  return { default: { ...instance, create: () => instance } };
});

const lecciones = [
  {
    id_contenido: "m1",
    titulo_tema: "Bolsa blanca",
    modulo_categoria: "Separación",
    orden: 1,
    tiene_quiz: true,
  },
  {
    id_contenido: "m2",
    titulo_tema: "Bolsa negra",
    modulo_categoria: "Separación",
    orden: 2,
    tiene_quiz: true,
  },
];
const preguntas = [0, 1, 2, 3].map((i) => ({
  indice: i,
  texto: `Pregunta número ${i + 1}`,
  opciones: [
    { indice: 2, texto: "Primera" },
    { indice: 0, texto: "Segunda" },
  ],
}));

async function responderTodo(user: ReturnType<typeof userEvent.setup>) {
  for (let i = 0; i < 4; i++) {
    await screen.findByText(`Pregunta número ${i + 1}`);
    await user.click(screen.getByLabelText("Segunda"));
    await user.click(screen.getByRole("button", { name: i < 3 ? "Siguiente" : "Ver resultado" }));
  }
}

// `useBlocker` necesita un enrutador con datos, que `renderWithProviders` no da.
function abrir() {
  const router = createMemoryRouter(
    [
      { path: "/catalogo-educativo/leccion/:id/quiz", element: <QuizLeccionPage /> },
      { path: "*", element: null },
    ],
    { initialEntries: ["/catalogo-educativo/leccion/m1/quiz"] },
  );
  return render(
    <AuthContext.Provider value={{ ...defaultAuthContext, user: mockUser, isAuthenticated: true }}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );
}

describe("QuizLeccionPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockImplementation((url: string) =>
      Promise.resolve({ data: url.endsWith("/quiz") ? { preguntas } : lecciones }),
    );
  });

  it("no deja seguir sin elegir y envía las 4 respuestas con el índice de cada opción", async () => {
    mockPost.mockResolvedValue({
      data: { aciertos: 4, total: 4, aprobado: true, temas_fallados: [] },
    });
    const user = userEvent.setup();
    abrir();

    expect(await screen.findByRole("button", { name: "Siguiente" })).toBeDisabled();
    await responderTodo(user);

    expect(await screen.findByRole("heading", { name: "¡Aprobaste!" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Siguiente lección" })).toBeInTheDocument();
    expect(mockPost.mock.calls[0][1]).toEqual({
      respuestas: [0, 1, 2, 3].map((pregunta) => ({ pregunta, opcion: 0 })),
    });
  });

  it("si no aprueba dice el tema, enlaza esa parte y deja intentar otra vez", async () => {
    mockPost.mockResolvedValue({
      data: { aciertos: 3, total: 4, aprobado: false, temas_fallados: ["Vidrio y metal"] },
    });
    const user = userEvent.setup();
    abrir();
    await responderTodo(user);

    expect(await screen.findByRole("heading", { name: "¡Casi!" })).toBeInTheDocument();
    expect(screen.getByText("Te faltó 1.")).toBeInTheDocument();
    expect(screen.getByText(/Vidrio y metal/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Repasar la lección" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Intentar otra vez" }));
    expect(await screen.findByText("Pregunta número 1")).toBeInTheDocument();
  });

  it.each([
    [0, "Todavía no", "Lee la lección con calma y vuelve a intentarlo."],
    [2, "Vas por la mitad", "Te faltaron 2."],
  ])("con %i aciertos el título y la frase lo dicen", async (aciertos, titulo, frase) => {
    mockPost.mockResolvedValue({
      data: { aciertos, total: 4, aprobado: false, temas_fallados: [] },
    });
    const user = userEvent.setup();
    abrir();
    await responderTodo(user);

    expect(await screen.findByRole("heading", { name: titulo })).toBeInTheDocument();
    expect(screen.getByText(frase)).toBeInTheDocument();
  });

  it("«Anterior» vuelve a la pregunta y conserva lo elegido", async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(await screen.findByLabelText("Segunda"));
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Anterior" }));
    expect(screen.getByLabelText("Segunda")).toBeChecked();
  });

  it("salir con respuestas sin enviar pregunta antes", async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(await screen.findByLabelText("Segunda"));
    await user.click(screen.getByRole("link", { name: "Salir del quiz" }));
    expect(screen.getByRole("heading", { name: "¿Salir del quiz?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sí, salir" }));
    expect(screen.queryByLabelText("Segunda")).not.toBeInTheDocument();
  });

  it("si el servidor no entrega el quiz, lo dice", async () => {
    mockGet.mockImplementation((url: string) =>
      url.endsWith("/quiz")
        ? Promise.reject(new Error("404"))
        : Promise.resolve({ data: lecciones }),
    );
    abrir();

    expect(await screen.findByText("No se pudo cargar el quiz.")).toBeInTheDocument();
  });
});
