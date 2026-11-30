/**
 * Archivo: __tests__/components/ImagenAdjuntaField.test.tsx
 * Descripción: Pruebas del selector de imagen adjunta (comunicados/novedades).
 * ¿Para qué? Reemplaza el link externo que antes se escribía a mano por
 *           una subida de archivo real — estas pruebas cubren la subida
 *           exitosa, los rechazos del lado del cliente, y quitar la
 *           imagen ya elegida.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ImagenAdjuntaField } from "@/components/ui/ImagenAdjuntaField";

const mockSubirAdjunto = vi.fn();

vi.mock("@/lib/uploadsApi", () => ({
  subirAdjunto: (...args: unknown[]) => mockSubirAdjunto(...args),
}));

function crearArchivoImagen(nombre = "foto.png", tipo = "image/png", tamanoBytes = 1024): File {
  const contenido = new Uint8Array(tamanoBytes);
  return new File([contenido], nombre, { type: tipo });
}

describe("ImagenAdjuntaField", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra el botón de seleccionar cuando no hay imagen", () => {
    render(<ImagenAdjuntaField label="Imagen" value="" onChange={vi.fn()} />);
    expect(screen.getByText("Seleccionar imagen")).toBeInTheDocument();
  });

  it("sube la imagen elegida y avisa la URL resultante", async () => {
    mockSubirAdjunto.mockResolvedValue("/uploads/adjuntos/abc123.png");
    const onChange = vi.fn();
    const user = userEvent.setup();

    const { container } = render(
      <ImagenAdjuntaField label="Imagen" value="" onChange={onChange} />,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, crearArchivoImagen());

    await waitFor(() => {
      expect(mockSubirAdjunto).toHaveBeenCalledWith(expect.any(File), {
        permitirDocumentos: false,
        onProgress: expect.any(Function),
      });
      expect(onChange).toHaveBeenCalledWith("/uploads/adjuntos/abc123.png");
    });
  });

  // ¿Qué? Issue #458: mientras se sube, hay una barra con el avance real.
  it("muestra la barra de progreso mientras sube y la quita al terminar", async () => {
    let terminar: (url: string) => void = () => {};
    mockSubirAdjunto.mockImplementation(
      (_archivo: File, opciones?: { onProgress?: (p: number) => void }) => {
        opciones?.onProgress?.(40);
        return new Promise<string>((resolver) => {
          terminar = resolver;
        });
      },
    );
    const user = userEvent.setup();

    const { container } = render(<ImagenAdjuntaField label="Imagen" value="" onChange={vi.fn()} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, crearArchivoImagen());

    const barra = await screen.findByRole("progressbar");
    expect(barra).toHaveAttribute("aria-valuenow", "40");
    expect(screen.getByText("40%")).toBeInTheDocument();

    terminar("/uploads/adjuntos/abc123.png");
    await waitFor(() => expect(screen.queryByRole("progressbar")).not.toBeInTheDocument());
  });

  it("rechaza un tipo de archivo no permitido sin llamar al backend", async () => {
    // ¿Qué? user.upload() respeta el atributo "accept" del input y jamás
    //       llega a disparar el cambio si el tipo no coincide (igual que
    //       haría un selector de archivos real) — para probar el chequeo
    //       de respaldo (por ejemplo, si alguien arrastra un archivo en
    //       vez de elegirlo del selector), se dispara el evento a mano.
    const onChange = vi.fn();

    const { container } = render(
      <ImagenAdjuntaField label="Imagen" value="" onChange={onChange} />,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const archivo = crearArchivoImagen("documento.pdf", "application/pdf");
    Object.defineProperty(input, "files", { value: [archivo] });
    fireEvent.change(input);

    expect(await screen.findByText("La imagen debe ser JPG, PNG o WEBP.")).toBeInTheDocument();
    expect(mockSubirAdjunto).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("rechaza una imagen de más de 5 MB sin llamar al backend", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    const { container } = render(
      <ImagenAdjuntaField label="Imagen" value="" onChange={onChange} />,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, crearArchivoImagen("grande.png", "image/png", 6 * 1024 * 1024));

    expect(await screen.findByText("La imagen no puede superar 5 MB.")).toBeInTheDocument();
    expect(mockSubirAdjunto).not.toHaveBeenCalled();
  });

  it("muestra un error si la subida falla en el servidor", async () => {
    mockSubirAdjunto.mockRejectedValue(new Error("falló"));
    const user = userEvent.setup();

    const { container } = render(<ImagenAdjuntaField label="Imagen" value="" onChange={vi.fn()} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, crearArchivoImagen());

    expect(
      await screen.findByText("No se pudo subir la imagen. Intenta de nuevo."),
    ).toBeInTheDocument();
  });

  it("si el servidor da el motivo (cuota de subidas, demasiados píxeles), lo muestra en vez del mensaje genérico", async () => {
    mockSubirAdjunto.mockRejectedValue({
      response: {
        status: 429,
        data: {
          detail: "Llegaste al máximo de 5 archivos subidos en un día. Intenta de nuevo mañana.",
        },
      },
    });
    const user = userEvent.setup();

    const { container } = render(<ImagenAdjuntaField label="Imagen" value="" onChange={vi.fn()} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, crearArchivoImagen());

    expect(
      await screen.findByText(
        "Llegaste al máximo de 5 archivos subidos en un día. Intenta de nuevo mañana.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("No se pudo subir la imagen. Intenta de nuevo."),
    ).not.toBeInTheDocument();
  });

  it("muestra la vista previa y permite quitar la imagen ya elegida", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(
      <ImagenAdjuntaField
        label="Imagen"
        value="/uploads/adjuntos/existente.png"
        onChange={onChange}
      />,
    );

    expect(screen.getByRole("img")).toBeInTheDocument();
    expect(screen.queryByText("Seleccionar imagen")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Quitar imagen" }));
    expect(onChange).toHaveBeenCalledWith("");
  });

  // ¿Qué? Issue #194: con permitirDocumentos, Comunicados también acepta
  //       PDF/Word/Excel — Novedades no pasa este prop y se queda igual.
  it("con permitirDocumentos, sube un PDF pidiendo permitirDocumentos al backend", async () => {
    mockSubirAdjunto.mockResolvedValue("/uploads/adjuntos/circular.pdf");
    const onChange = vi.fn();
    const user = userEvent.setup();

    const { container } = render(
      <ImagenAdjuntaField label="Adjunto" value="" onChange={onChange} permitirDocumentos />,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, crearArchivoImagen("circular.pdf", "application/pdf"));

    await waitFor(() => {
      expect(mockSubirAdjunto).toHaveBeenCalledWith(expect.any(File), {
        permitirDocumentos: true,
        onProgress: expect.any(Function),
      });
      expect(onChange).toHaveBeenCalledWith("/uploads/adjuntos/circular.pdf");
    });
  });

  it("sin permitirDocumentos, sigue rechazando un PDF (Novedades no cambia)", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <ImagenAdjuntaField label="Adjunto" value="" onChange={onChange} />,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const archivo = crearArchivoImagen("documento.pdf", "application/pdf");
    Object.defineProperty(input, "files", { value: [archivo] });
    fireEvent.change(input);

    expect(await screen.findByText("La imagen debe ser JPG, PNG o WEBP.")).toBeInTheDocument();
    expect(mockSubirAdjunto).not.toHaveBeenCalled();
  });

  // ¿Qué? Issue #400 (CN-048): un valor guardado con una ruta insegura (aquí
  //       "..", escrito en forma codificada) no se pinta como miniatura.
  it("no pinta la miniatura si la ruta guardada no es segura", () => {
    render(
      <ImagenAdjuntaField label="Imagen" value="/uploads/%2e%2e/api/foto.png" onChange={vi.fn()} />,
    );

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("foto.png")).toBeInTheDocument();
  });

  it("con permitirDocumentos, muestra el nombre del archivo (no una miniatura) para un PDF ya guardado", () => {
    render(
      <ImagenAdjuntaField
        label="Adjunto"
        value="/uploads/adjuntos/circular.pdf"
        onChange={vi.fn()}
        permitirDocumentos
      />,
    );
    expect(screen.getByText("circular.pdf")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
