import { act, renderHook } from "@testing-library/react-native";

import { Curvas, MAX_TARJETAS_ANIMADAS, Tiempos } from "@/constants/animaciones";
import { fijarReducirMovimiento, useReducirMovimiento } from "@/hooks/use-reducir-movimiento";

// ¿Qué? Pruebas del hook de «Reducir movimiento» y del archivo de tiempos.
// ¿Para qué? Si el hook dejara de leer el ajuste del teléfono, quien lo tiene activado vería animaciones que pidió no ver (issue #860).
// ¿Impacto? El hook pregunta al teléfono una sola vez al cargar el archivo; aquí se finge que el teléfono avisa un cambio con
//           `fijarReducirMovimiento`, que es lo mismo que hace el aviso real.
describe("useReducirMovimiento", () => {
  afterEach(async () => {
    await act(async () => fijarReducirMovimiento(false));
  });

  it("dice false mientras el teléfono no pida reducir el movimiento", async () => {
    const { result } = await renderHook(() => useReducirMovimiento());

    expect(result.current).toBe(false);
  });

  it("dice true si el teléfono lo tiene activado, ya resuelto para quien se monte después", async () => {
    await act(async () => fijarReducirMovimiento(true));
    const { result } = await renderHook(() => useReducirMovimiento());

    expect(result.current).toBe(true);
  });

  it("se actualiza si la persona cambia el ajuste con la app abierta", async () => {
    const { result } = await renderHook(() => useReducirMovimiento());

    await act(async () => fijarReducirMovimiento(true));

    expect(result.current).toBe(true);
  });
});

describe("archivo de tiempos", () => {
  it("todas las duraciones están entre 100 y 600 ms", () => {
    for (const ms of Object.values(Tiempos)) {
      expect(ms).toBeGreaterThanOrEqual(100);
      expect(ms).toBeLessThanOrEqual(600);
    }
  });

  it("solo se animan las primeras 6 tarjetas y las curvas existen", () => {
    expect(MAX_TARJETAS_ANIMADAS).toBe(6);
    expect(Curvas.salida).toBeDefined();
    expect(Curvas.entrada).toBeDefined();
  });
});
