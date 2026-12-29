/**
 * Archivo: __tests__/components/AuditoriaConjuntoForm.test.tsx
 * Descripción: Pruebas del formulario con el que el Reciclador audita un conjunto (RQF-009).
 * ¿Para qué? Es el único formulario de la app que califica la separación de residuos y
 *           no se puede editar una vez enviado: estas pruebas cubren que no deje enviar
 *           con campos vacíos, que mande a la API exactamente lo que se eligió, y que
 *           un fallo de la API se muestre sin cerrar el formulario.
 * ¿Impacto? Nada de esto se probaba antes (el formulario solo se ejercitaba de reojo
 *           desde RecicladorDashboard.test.tsx).
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuditoriaConjuntoForm } from "@/components/AuditoriaConjuntoForm";

const mockCrearAuditoria = vi.fn();
const mockListarCategorias = vi.fn();

vi.mock("@/lib/auditoriaConjuntoApi", () => ({
  crearAuditoria: (...args: unknown[]) => mockCrearAuditoria(...args),
}));

vi.mock("@/lib/contenidoEducativoApi", () => ({
  listarContenido: () =>
    Promise.resolve([
      {
        id_contenido: "leccion-1",
        id_categoria: "Residuos peligrosos del hogar",
        titulo_tema: "Pilas y bombillos",
      },
    ]),
}));

vi.mock("@/lib/categoriasApi", () => ({
  listarCategorias: () => mockListarCategorias(),
}));

const CONJUNTO_A = {
  id_conjunto_residencial: "id-conjunto-a",
  nombre_conjunto: "Torres del Parque",
};
const CONJUNTO_B = { id_conjunto_residencial: "id-conjunto-b", nombre_conjunto: "Villas del Sol" };

// ¿Qué? Las categorías como las entrega el servidor; el formulario esconde las no auditables.
const CATEGORIAS = [
  {
    id_categoria: "Tipos de residuos y su preparación",
    nombre: "Tipos de residuos y su preparación",
    nombre_corto: "Cómo preparar el material",
    auditable: true,
  },
  {
    id_categoria: "Separación en la fuente y código de colores",
    nombre: "Separación en la fuente y código de colores",
    nombre_corto: "Separación por colores de bolsa",
    auditable: true,
  },
  {
    id_categoria: "Economía circular y aprovechamiento",
    nombre: "Economía circular y aprovechamiento",
    nombre_corto: "Por qué es importante reciclar",
    auditable: false,
  },
  {
    id_categoria: "Residuos peligrosos del hogar",
    nombre: "Residuos peligrosos del hogar",
    nombre_corto: "Peligrosos mezclados con las bolsas",
    auditable: true,
  },
  {
    id_categoria: "Aparatos, llantas y baterías",
    nombre: "Aparatos, llantas y baterías",
    nombre_corto: null,
    auditable: false,
  },
];

const TEMA_ELEGIDO = "Tipos de residuos y su preparación";

const AUDITORIA_CREADA = { id_auditoria: "aud-1", nivel_desempeno: "REGULAR" };

function crearFoto(nombre = "evidencia.png"): File {
  return new File([new Uint8Array(1024)], nombre, { type: "image/png" });
}

function renderFormulario(props: Partial<React.ComponentProps<typeof AuditoriaConjuntoForm>> = {}) {
  const onClose = vi.fn();
  const onSuccess = vi.fn();
  const resultado = render(
    <AuditoriaConjuntoForm
      conjuntos={[CONJUNTO_A]}
      onClose={onClose}
      onSuccess={onSuccess}
      {...props}
    />,
  );
  return { ...resultado, onClose, onSuccess };
}

// ¿Qué? Espera a que el desplegable de temas termine de cargarse del catálogo.
// ¿Para qué? Si se elige un tema antes de que lleguen las opciones, selectOptions falla.
async function esperarTemas() {
  await screen.findByRole("option", { name: "Cómo preparar el material" });
}

function botonEnviar() {
  return screen.getByRole("button", { name: /Completa el formulario|Enviar auditoría/ });
}

// ¿Qué? El botón de la ventana de confirmación, que ahora también se llama "Enviar auditoría".
// ¿Para qué? El formulario y la confirmación tienen un botón con el mismo nombre; se busca el de la confirmación.
async function botonConfirmar() {
  const confirmacion = await screen.findByRole("dialog", { name: "Confirmar auditoría" });
  return within(confirmacion).getByRole("button", { name: "Enviar auditoría" });
}

async function completarFormulario(
  user: ReturnType<typeof userEvent.setup>,
  container: HTMLElement,
) {
  await esperarTemas();
  await user.click(screen.getByRole("radio", { name: "Regular" }));
  await user.selectOptions(screen.getByLabelText("Tema relacionado"), TEMA_ELEGIDO);
  const input = container.ownerDocument.querySelector('input[type="file"]') as HTMLInputElement;
  await user.upload(input, crearFoto());
}

describe("AuditoriaConjuntoForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListarCategorias.mockResolvedValue(CATEGORIAS);
    // jsdom no trae URL.createObjectURL y el formulario lo usa para la vista previa de las fotos.
    URL.createObjectURL = vi.fn(() => `blob:foto-${Math.random()}`);
    URL.revokeObjectURL = vi.fn();
  });

  it("«¿Qué falló?» solo sale con Regular o Malo y manda las lecciones marcadas", async () => {
    const user = userEvent.setup();
    const { container } = renderFormulario();
    await screen.findByRole("option", { name: "Peligrosos mezclados con las bolsas" });
    const tema = screen.getByLabelText("Tema relacionado");
    await user.selectOptions(tema, "Residuos peligrosos del hogar");

    await user.click(screen.getByRole("radio", { name: "Bueno" }));
    expect(screen.queryByText("¿Qué falló? (opcional)")).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Regular" }));
    await user.click(screen.getByText("Todo el tema"));
    await user.click(screen.getByRole("checkbox", { name: "Pilas y bombillos" }));
    expect(screen.getByText("1 lección marcada")).toBeInTheDocument();

    const input = container.ownerDocument.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, crearFoto("foto.png"));
    await user.click(screen.getByRole("button", { name: "Enviar auditoría" }));
    await user.click(await botonConfirmar());

    await waitFor(() =>
      expect(mockCrearAuditoria).toHaveBeenCalledWith(
        expect.objectContaining({ ids_contenido: ["leccion-1"] }),
        expect.any(Function),
      ),
    );
  });

  describe("al abrirse", () => {
    it("muestra los tres niveles de desempeño y los temas del catálogo sin el que no se puede auditar", async () => {
      renderFormulario();
      await esperarTemas();

      expect(screen.getByRole("radio", { name: "Bueno" })).toBeInTheDocument();
      expect(screen.getByRole("radio", { name: "Regular" })).toBeInTheDocument();
      expect(screen.getByRole("radio", { name: "Malo" })).toBeInTheDocument();
      expect(
        screen.getByRole("option", { name: "Separación por colores de bolsa" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("option", { name: "Por qué es importante reciclar" }),
      ).not.toBeInTheDocument();
    });

    it("ofrece 'Peligrosos mezclados con las bolsas' y esconde 'Aparatos, llantas y baterías'", async () => {
      renderFormulario();
      await esperarTemas();

      expect(
        screen.getByRole("option", { name: "Peligrosos mezclados con las bolsas" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("option", { name: "Aparatos, llantas y baterías" }),
      ).not.toBeInTheDocument();
    });

    it("deja la lista de temas vacía (sin romperse) si el catálogo no carga", async () => {
      mockListarCategorias.mockRejectedValue(new Error("sin red"));
      renderFormulario();

      await waitFor(() => expect(mockListarCategorias).toHaveBeenCalled());
      expect(screen.getByLabelText("Tema relacionado")).toBeInTheDocument();
      expect(screen.getAllByRole("option")).toHaveLength(1);
    });

    it("no pregunta el conjunto si el Reciclador solo tiene uno", () => {
      renderFormulario({ conjuntos: [CONJUNTO_A] });
      expect(screen.queryByLabelText("Conjunto")).not.toBeInTheDocument();
    });

    it("pregunta el conjunto si tiene más de uno y no vino uno preseleccionado", () => {
      renderFormulario({ conjuntos: [CONJUNTO_A, CONJUNTO_B] });
      expect(screen.getByLabelText("Conjunto")).toBeInTheDocument();
    });

    it("no pregunta el conjunto si vino preseleccionado, aunque haya varios", () => {
      renderFormulario({
        conjuntos: [CONJUNTO_A, CONJUNTO_B],
        conjuntoPreseleccionado: CONJUNTO_B.id_conjunto_residencial,
      });
      expect(screen.queryByLabelText("Conjunto")).not.toBeInTheDocument();
    });
  });

  describe("campos vacíos", () => {
    it("empieza con el botón deshabilitado y el texto 'Completa el formulario'", () => {
      renderFormulario();
      expect(botonEnviar()).toBeDisabled();
      expect(botonEnviar()).toHaveTextContent("Completa el formulario");
    });

    it("sigue deshabilitado si solo falta la foto de evidencia", async () => {
      const user = userEvent.setup();
      renderFormulario();
      await esperarTemas();

      await user.click(screen.getByRole("radio", { name: "Bueno" }));
      await user.selectOptions(screen.getByLabelText("Tema relacionado"), TEMA_ELEGIDO);

      expect(botonEnviar()).toBeDisabled();
    });

    it("sigue deshabilitado si solo falta el nivel de desempeño", async () => {
      const user = userEvent.setup();
      const { container } = renderFormulario();
      await esperarTemas();

      await user.selectOptions(screen.getByLabelText("Tema relacionado"), TEMA_ELEGIDO);
      await user.upload(
        container.ownerDocument.querySelector('input[type="file"]') as HTMLInputElement,
        crearFoto(),
      );

      expect(botonEnviar()).toBeDisabled();
    });

    it("sigue deshabilitado si solo falta el tema", async () => {
      const user = userEvent.setup();
      const { container } = renderFormulario();
      await esperarTemas();

      await user.click(screen.getByRole("radio", { name: "Malo" }));
      await user.upload(
        container.ownerDocument.querySelector('input[type="file"]') as HTMLInputElement,
        crearFoto(),
      );

      expect(botonEnviar()).toBeDisabled();
    });

    it("con varios conjuntos, sigue deshabilitado hasta elegir el conjunto", async () => {
      const user = userEvent.setup();
      const { container } = renderFormulario({ conjuntos: [CONJUNTO_A, CONJUNTO_B] });
      await completarFormulario(user, container);
      expect(botonEnviar()).toBeDisabled();

      await user.selectOptions(
        screen.getByLabelText("Conjunto"),
        CONJUNTO_B.id_conjunto_residencial,
      );
      expect(botonEnviar()).toBeEnabled();
    });

    it("se habilita y cambia a 'Enviar auditoría' al completar todo", async () => {
      const user = userEvent.setup();
      const { container } = renderFormulario();
      await completarFormulario(user, container);

      expect(botonEnviar()).toBeEnabled();
      expect(botonEnviar()).toHaveTextContent("Enviar auditoría");
    });

    // ¿Qué? Quitar una foto no debe romper el formulario (defecto D-36, issue #685).
    // ¿Para qué? Antes las miniaturas salían de dos listas (fotos y enlaces) que se
    //           actualizaban en momentos distintos; al quitar una foto el formulario se caía.
    //           Ahora foto y enlace van en el mismo par.
    // ¿Impacto? Sin esta prueba, volver a separar las dos listas rompería el formulario sin aviso.
    it("vuelve a deshabilitarse si se quita la única foto", async () => {
      const user = userEvent.setup();
      const { container } = renderFormulario();
      await completarFormulario(user, container);

      await user.click(screen.getByRole("button", { name: "Quitar esta foto" }));

      expect(botonEnviar()).toBeDisabled();
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });

    it("al quitar una de dos fotos deja la otra con su miniatura y sigue habilitado", async () => {
      const user = userEvent.setup();
      const { container } = renderFormulario();
      await completarFormulario(user, container);
      const input = container.ownerDocument.querySelector('input[type="file"]') as HTMLInputElement;
      await user.upload(input, crearFoto("segunda.png"));
      expect(screen.getAllByRole("img")).toHaveLength(2);

      await user.click(screen.getAllByRole("button", { name: "Quitar esta foto" })[0]);

      expect(screen.getAllByRole("img")).toHaveLength(1);
      expect(screen.getByRole("img")).toHaveAttribute("alt", "segunda.png");
      expect(botonEnviar()).toBeEnabled();
    });

    it("libera el enlace de la foto que se quita", async () => {
      const user = userEvent.setup();
      const { container } = renderFormulario();
      await completarFormulario(user, container);

      await user.click(screen.getByRole("button", { name: "Quitar esta foto" }));

      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    });

    it("libera los enlaces de las fotos que quedan al cerrar el formulario", async () => {
      const user = userEvent.setup();
      const { container, unmount } = renderFormulario();
      await completarFormulario(user, container);

      unmount();

      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    });

    it("no llama a la API si se intenta enviar incompleto", async () => {
      const user = userEvent.setup();
      renderFormulario();

      await user.click(botonEnviar());

      expect(mockCrearAuditoria).not.toHaveBeenCalled();
      expect(screen.queryByText("¿Enviar esta auditoría?")).not.toBeInTheDocument();
    });

    it("la descripción es opcional: con todo lo demás completo se puede enviar sin ella", async () => {
      const user = userEvent.setup();
      const { container } = renderFormulario();
      await completarFormulario(user, container);

      expect(screen.getByLabelText("Descripción (opcional)")).toHaveValue("");
      expect(botonEnviar()).toBeEnabled();
    });
  });

  describe("fotos de evidencia", () => {
    it("admite hasta 3 fotos y entonces avisa que alcanzó el máximo", async () => {
      const user = userEvent.setup();
      const { container } = renderFormulario();
      const input = () =>
        container.ownerDocument.querySelector('input[type="file"]') as HTMLInputElement;

      await user.upload(input(), crearFoto("uno.png"));
      await user.upload(input(), crearFoto("dos.png"));
      await user.upload(input(), crearFoto("tres.png"));

      expect(screen.getAllByRole("button", { name: "Quitar esta foto" })).toHaveLength(3);
      expect(screen.getByText("Ya adjuntaste el máximo de 3 fotos.")).toBeInTheDocument();
      expect(container.ownerDocument.querySelector('input[type="file"]')).toBeNull();
    });
  });

  describe("envío", () => {
    it("pide confirmación antes de enviar y no llama a la API hasta que se acepta", async () => {
      const user = userEvent.setup();
      const { container } = renderFormulario();
      await completarFormulario(user, container);

      await user.click(botonEnviar());

      expect(await screen.findByText("¿Enviar esta auditoría?")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Vas a calificar Cómo preparar el material como Regular en Torres del Parque.",
        ),
      ).toBeInTheDocument();
      expect(screen.getByText("Después de enviarla no podrás editarla.")).toBeInTheDocument();
      expect(mockCrearAuditoria).not.toHaveBeenCalled();
    });

    it("si se cancela la confirmación, no envía y deja el formulario como estaba", async () => {
      const user = userEvent.setup();
      const { container, onSuccess } = renderFormulario();
      await completarFormulario(user, container);

      await user.click(botonEnviar());
      // ¿Qué? Hay dos botones "Cancelar" (el del formulario y el de la confirmación): se busca el de la ventana de confirmación.
      const confirmacion = await screen.findByRole("dialog", { name: "Confirmar auditoría" });
      await user.click(within(confirmacion).getByRole("button", { name: "Cancelar" }));

      expect(mockCrearAuditoria).not.toHaveBeenCalled();
      expect(onSuccess).not.toHaveBeenCalled();
      expect(screen.queryByText("¿Enviar esta auditoría?")).not.toBeInTheDocument();
      expect(botonEnviar()).toBeEnabled();
    });

    it("al confirmar, manda a la API exactamente lo elegido y avisa el resultado", async () => {
      mockCrearAuditoria.mockResolvedValue(AUDITORIA_CREADA);
      const user = userEvent.setup();
      const { container, onSuccess } = renderFormulario();
      await completarFormulario(user, container);
      await user.type(
        screen.getByLabelText("Descripción (opcional)"),
        "  Bolsas mezcladas en el SHUT  ",
      );

      await user.click(botonEnviar());
      await user.click(await botonConfirmar());

      await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(AUDITORIA_CREADA));
      expect(mockCrearAuditoria).toHaveBeenCalledTimes(1);
      const [datos] = mockCrearAuditoria.mock.calls[0];
      expect(datos).toMatchObject({
        id_conjunto_residencial: CONJUNTO_A.id_conjunto_residencial,
        nivel_desempeno: "REGULAR",
        id_categoria: TEMA_ELEGIDO,
        // ¿Qué? La descripción se recorta: un texto con solo espacios no debe viajar como contenido.
        descripcion: "Bolsas mezcladas en el SHUT",
      });
      expect(datos.evidencias).toHaveLength(1);
      expect(datos.evidencias[0].name).toBe("evidencia.png");
    });

    it("sin descripción, no manda el campo (undefined) en vez de una cadena vacía", async () => {
      mockCrearAuditoria.mockResolvedValue(AUDITORIA_CREADA);
      const user = userEvent.setup();
      const { container, onSuccess } = renderFormulario();
      await completarFormulario(user, container);

      await user.click(botonEnviar());
      await user.click(await botonConfirmar());

      await waitFor(() => expect(onSuccess).toHaveBeenCalled());
      expect(mockCrearAuditoria.mock.calls[0][0].descripcion).toBeUndefined();
    });

    it("con varios conjuntos, manda el id del conjunto elegido", async () => {
      mockCrearAuditoria.mockResolvedValue(AUDITORIA_CREADA);
      const user = userEvent.setup();
      const { container, onSuccess } = renderFormulario({ conjuntos: [CONJUNTO_A, CONJUNTO_B] });
      await completarFormulario(user, container);
      await user.selectOptions(
        screen.getByLabelText("Conjunto"),
        CONJUNTO_B.id_conjunto_residencial,
      );

      await user.click(botonEnviar());
      await user.click(await botonConfirmar());

      await waitFor(() => expect(onSuccess).toHaveBeenCalled());
      expect(mockCrearAuditoria.mock.calls[0][0].id_conjunto_residencial).toBe(
        CONJUNTO_B.id_conjunto_residencial,
      );
    });
  });

  describe("cuando la API falla", () => {
    it("muestra el mensaje del error, no llama a onSuccess y deja el botón habilitado para reintentar", async () => {
      mockCrearAuditoria.mockRejectedValue(
        new Error("Espera 24 horas entre auditorías del mismo conjunto."),
      );
      const user = userEvent.setup();
      const { container, onSuccess } = renderFormulario();
      await completarFormulario(user, container);

      await user.click(botonEnviar());
      await user.click(await botonConfirmar());

      expect(
        await screen.findByText("Espera 24 horas entre auditorías del mismo conjunto."),
      ).toBeInTheDocument();
      expect(onSuccess).not.toHaveBeenCalled();
      expect(botonEnviar()).toBeEnabled();
    });

    it("si el error no trae mensaje, muestra el texto genérico", async () => {
      mockCrearAuditoria.mockRejectedValue({});
      const user = userEvent.setup();
      const { container } = renderFormulario();
      await completarFormulario(user, container);

      await user.click(botonEnviar());
      await user.click(await botonConfirmar());

      expect(await screen.findByText("No se pudo enviar la auditoría.")).toBeInTheDocument();
    });

    it("si la subida se cuelga (timeout), explica que es un problema de conexión", async () => {
      mockCrearAuditoria.mockRejectedValue({
        code: "ECONNABORTED",
        message: "timeout of 30000ms exceeded",
      });
      const user = userEvent.setup();
      const { container } = renderFormulario();
      await completarFormulario(user, container);

      await user.click(botonEnviar());
      await user.click(await botonConfirmar());

      expect(
        await screen.findByText(
          "La subida está tardando demasiado — revisa tu conexión e intenta de nuevo.",
        ),
      ).toBeInTheDocument();
    });
  });

  it("el botón Cancelar cierra el formulario", async () => {
    const user = userEvent.setup();
    const { onClose } = renderFormulario();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// ¿Qué? Al elegir un nivel, la franja de arriba toma su color y sale un mensaje neutro con lo elegido.
describe("AuditoriaConjuntoForm — nivel elegido", () => {
  it("sin elegir no hay mensaje; al elegir un nivel dice cuál quedó marcado", async () => {
    const user = userEvent.setup();
    renderFormulario();

    expect(screen.queryByText(/^Elegiste:/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Regular" }));
    expect(screen.getByRole("status")).toHaveTextContent("Elegiste: Regular");

    await user.click(screen.getByRole("radio", { name: "Malo" }));
    expect(screen.getByRole("status")).toHaveTextContent("Elegiste: Malo");
  });
});
