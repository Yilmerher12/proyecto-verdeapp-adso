/**
 * Archivo: __tests__/components/BusquedasSinResultado.test.tsx
 * Descripción: Lista del Administrador del Sistema con las búsquedas sin resultado (issue #961).
 */
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, beforeEach } from "vitest";
import { BusquedasSinResultado } from "@/components/educativo/BusquedasSinResultado";
import type { ContenidoEducativo } from "@/lib/contenidoEducativoApi";
import { renderWithProviders } from "../helpers";

const mockListar = vi.fn();
const mockAsignar = vi.fn();
const mockDescartar = vi.fn();
vi.mock("@/lib/busquedasApi", () => ({
  listarBusquedas: (...args: unknown[]) => mockListar(...args),
  asignarBusqueda: (...args: unknown[]) => mockAsignar(...args),
  descartarBusqueda: (...args: unknown[]) => mockDescartar(...args),
}));

const modulos = [{ id_contenido: "m1", titulo_tema: "Plástico" }] as ContenidoEducativo[];
const icopor = { id_busqueda: "b1", palabra: "icopor", veces: 12, ultima_vez: "2026-12-28" };

const pintar = () => renderWithProviders(<BusquedasSinResultado modulos={modulos} />);

describe("BusquedasSinResultado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListar.mockResolvedValue({ items: [icopor], total: 1 });
    mockAsignar.mockResolvedValue(undefined);
    mockDescartar.mockResolvedValue(undefined);
  });

  it("muestra la palabra y cuántas veces se buscó", async () => {
    pintar();

    expect(await screen.findByText("icopor")).toBeInTheDocument();
    expect(screen.getByText("12 veces")).toBeInTheDocument();
  });

  it("no deja asignar sin elegir módulo, y asigna el elegido", async () => {
    pintar();
    const user = userEvent.setup();
    const asignar = await screen.findByRole("button", { name: "Asignar" });
    expect(asignar).toBeDisabled();

    await user.selectOptions(screen.getByRole("combobox"), "m1");
    await user.click(asignar);

    expect(mockAsignar).toHaveBeenCalledWith("b1", "m1");
    await waitFor(() => expect(mockListar).toHaveBeenCalledTimes(2));
  });

  it("descartar pide confirmación", async () => {
    pintar();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Descartar" }));
    expect(mockDescartar).not.toHaveBeenCalled();
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Sí, descartar" }),
    );

    expect(mockDescartar).toHaveBeenCalledWith("b1");
  });

  it("sin búsquedas lo dice", async () => {
    mockListar.mockResolvedValue({ items: [], total: 0 });
    pintar();

    expect(await screen.findByText("Todavía no hay búsquedas sin resultado.")).toBeInTheDocument();
  });
});
