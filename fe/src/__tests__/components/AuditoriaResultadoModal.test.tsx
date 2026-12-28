/**
 * Archivo: __tests__/components/AuditoriaResultadoModal.test.tsx
 * Descripción: Tests del detalle de una auditoría (fotos de evidencia).
 * ¿Para qué? Issue #400 (CN-048): las fotos pasan por enlaceAdjuntoSeguro —
 *           una ruta insegura ("..", "%2e%2e", otro esquema) no se pinta.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, beforeEach, describe, it, expect } from "vitest";
import { API_BASE_URL } from "@/api/axios";
import { AuditoriaResultadoModal } from "@/components/dashboard/AuditoriaResultadoModal";
import type { AuditoriaConjunto } from "@/lib/auditoriaConjuntoApi";

const mockObtenerAuditoria = vi.fn();

vi.mock("@/lib/auditoriaConjuntoApi", () => ({
  obtenerAuditoria: (...args: unknown[]) => mockObtenerAuditoria(...args),
}));

const AUDITORIA: AuditoriaConjunto = {
  id_auditoria: "a1",
  id_conjunto_residencial: "c1",
  nombre_conjunto: "Los Alpes",
  nivel_desempeno: "BUENA",
  tema_educativo: "Separación en la fuente",
  id_categoria: "Separación en la fuente",
  descripcion: null,
  ruta_evidencia: "/uploads/evidencias-auditoria/foto1.jpg",
  ruta_evidencia_2: null,
  ruta_evidencia_3: null,
  created_at: "2026-09-22T10:00:00Z",
  nombre_reciclador: "Juan",
};

describe("AuditoriaResultadoModal — fotos de evidencia", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("pinta la foto subida con la URL del backend", async () => {
    mockObtenerAuditoria.mockResolvedValue(AUDITORIA);
    render(<AuditoriaResultadoModal idAuditoria="a1" onClose={vi.fn()} />);

    expect(
      await screen.findByRole("img", { name: "Foto de evidencia de la auditoría" }),
    ).toHaveAttribute("src", `${API_BASE_URL}/uploads/evidencias-auditoria/foto1.jpg`);
  });

  it("no pinta una foto con ruta insegura, pero sí las demás", async () => {
    mockObtenerAuditoria.mockResolvedValue({
      ...AUDITORIA,
      ruta_evidencia: "/uploads/%2e%2e/api/v1/users/me",
      ruta_evidencia_2: "/uploads/evidencias-auditoria/foto2.jpg",
    });
    render(<AuditoriaResultadoModal idAuditoria="a1" onClose={vi.fn()} />);

    const fotos = await screen.findAllByRole("img", { name: "Foto de evidencia de la auditoría" });
    expect(fotos).toHaveLength(1);
    expect(fotos[0]).toHaveAttribute(
      "src",
      `${API_BASE_URL}/uploads/evidencias-auditoria/foto2.jpg`,
    );
  });

  // ¿Qué? Issue #587: pasados 6 meses la foto se borra y las rutas quedan en null; la auditoría se conserva.
  it("sin fotos (ya se borraron) avisa que la foto ya no está disponible y conserva el resultado", async () => {
    mockObtenerAuditoria.mockResolvedValue({
      ...AUDITORIA,
      descripcion: "El material llegó mezclado.",
      ruta_evidencia: null,
      ruta_evidencia_2: null,
      ruta_evidencia_3: null,
    });
    render(<AuditoriaResultadoModal idAuditoria="a1" onClose={vi.fn()} />);

    expect(await screen.findByText("La foto ya no está disponible")).toBeInTheDocument();
    expect(screen.getByText(/Las fotos de evidencia se guardan 6 meses/)).toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: "Foto de evidencia de la auditoría" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Ver foto en tamaño completo" }),
    ).not.toBeInTheDocument();
    // ¿Qué? Lo demás de la auditoría se sigue viendo.
    expect(screen.getByText("Separación en la fuente")).toBeInTheDocument();
    expect(screen.getByText("El material llegó mezclado.")).toBeInTheDocument();
    expect(screen.getByText("Juan")).toBeInTheDocument();
  });

  it("con foto no muestra el aviso de foto no disponible", async () => {
    mockObtenerAuditoria.mockResolvedValue(AUDITORIA);
    render(<AuditoriaResultadoModal idAuditoria="a1" onClose={vi.fn()} />);

    await screen.findByRole("img", { name: "Foto de evidencia de la auditoría" });
    expect(screen.queryByText("La foto ya no está disponible")).not.toBeInTheDocument();
  });

  it("con varias fotos muestra el contador y las flechas cambian de foto", async () => {
    mockObtenerAuditoria.mockResolvedValue({
      ...AUDITORIA,
      ruta_evidencia_2: "/uploads/evidencias-auditoria/foto2.jpg",
    });
    render(<AuditoriaResultadoModal idAuditoria="a1" onClose={vi.fn()} />);

    expect(await screen.findByText("1 / 2")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Foto siguiente" }));
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Foto de evidencia de la auditoría" })).toHaveAttribute(
      "src",
      `${API_BASE_URL}/uploads/evidencias-auditoria/foto2.jpg`,
    );
  });

  it("con una sola foto no muestra flechas ni contador", async () => {
    mockObtenerAuditoria.mockResolvedValue(AUDITORIA);
    render(<AuditoriaResultadoModal idAuditoria="a1" onClose={vi.fn()} />);

    await screen.findByRole("img", { name: "Foto de evidencia de la auditoría" });
    expect(screen.queryByRole("button", { name: "Foto siguiente" })).not.toBeInTheDocument();
  });

  it("muestra tema, observaciones, auditor y el nivel", async () => {
    mockObtenerAuditoria.mockResolvedValue({ ...AUDITORIA, descripcion: "Todo en orden." });
    render(<AuditoriaResultadoModal idAuditoria="a1" onClose={vi.fn()} />);

    expect(await screen.findByText("Separación en la fuente")).toBeInTheDocument();
    expect(screen.getByText("Todo en orden.")).toBeInTheDocument();
    expect(screen.getByText("Juan")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ver más" })).not.toBeInTheDocument();
  });
});

// ¿Qué? Issue #619: el Admin del Sistema ya tiene la auditoría en su tabla y el servidor le rechaza GET /{id}, así que
//       el modal acepta la ficha ya cargada y un pie propio (la sección "Contenido recomendado").
describe("AuditoriaResultadoModal — con la auditoría ya cargada", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra la ficha sin pedirla al servidor y pinta el pie", () => {
    render(
      <AuditoriaResultadoModal
        auditoria={AUDITORIA}
        pie={<p>Pie del administrador</p>}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText("Los Alpes")).toBeInTheDocument();
    expect(screen.getByText("Juan")).toBeInTheDocument();
    expect(screen.getByText("Pie del administrador")).toBeInTheDocument();
    expect(mockObtenerAuditoria).not.toHaveBeenCalled();
  });

  it("sin pie no agrega ninguna sección extra", () => {
    render(<AuditoriaResultadoModal auditoria={AUDITORIA} onClose={vi.fn()} />);
    expect(screen.queryByText("Pie del administrador")).not.toBeInTheDocument();
  });
});
