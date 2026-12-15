import { renderHook, waitFor } from "@testing-library/react-native";

import { usePaginado, type Bloque } from "@/hooks/use-paginado";

// ¿Qué? Pruebas de la opción `activo` de `usePaginado`: con false no pide nada; al pasar a true pide el primer bloque.
// ¿Para qué? El panel de Desempeño llama al hook siempre, pero el historial solo debe pedirse al abrir «Todas las auditorías»
//           (issue #843). El resto del hook lo prueban las pruebas de `ListaPaginada`.
// ¿Impacto? El servidor se simula con una función de prueba que cuenta cuántas veces se la llama.
const servidor = () =>
  jest.fn(async (): Promise<Bloque<{ id: number }>> => ({ items: [{ id: 1 }], total: 1 }));

describe("usePaginado · activo", () => {
  it("sin activo no pide nada, y al activarse pide el primer bloque una sola vez", async () => {
    const pedir = servidor();
    const { result, rerender } = await renderHook(
      ({ activo }: { activo: boolean }) => usePaginado(pedir, "a", activo),
      { initialProps: { activo: false } },
    );

    expect(pedir).not.toHaveBeenCalled();
    expect(result.current.items).toEqual([]);

    await rerender({ activo: true });
    await waitFor(() => expect(result.current.items).toEqual([{ id: 1 }]));
    expect(pedir).toHaveBeenCalledTimes(1);
    expect(pedir).toHaveBeenCalledWith(20, 0);

    await rerender({ activo: false });
    await rerender({ activo: true });
    expect(pedir).toHaveBeenCalledTimes(2);
  });

  it("por defecto está activo y pide al montarse", async () => {
    const pedir = servidor();
    const { result } = await renderHook(() => usePaginado(pedir, "a"));

    await waitFor(() => expect(result.current.items).toEqual([{ id: 1 }]));
    expect(pedir).toHaveBeenCalledTimes(1);
  });
});
