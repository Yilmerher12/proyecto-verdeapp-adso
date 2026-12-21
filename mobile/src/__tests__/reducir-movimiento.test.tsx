import { act, renderHook, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import { Curvas, MAX_TARJETAS_ANIMADAS, Tiempos } from "@/constants/animaciones";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";

// ¿Qué? Pruebas del hook de «Reducir movimiento» y del archivo de tiempos.
// ¿Para qué? Si el hook dejara de leer el ajuste del teléfono, quien lo tiene activado vería animaciones que pidió no ver (issue #860).
// ¿Impacto? Se finge el ajuste del teléfono con `AccessibilityInfo`; el valor de arranque de Reanimated en Jest es `false`.
describe("useReducirMovimiento", () => {
  afterEach(() => jest.restoreAllMocks());

  it("dice false cuando el teléfono no pidió reducir el movimiento", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
    const { result } = await renderHook(() => useReducirMovimiento());

    await waitFor(() => expect(result.current).toBe(false));
  });

  it("dice true cuando el teléfono lo tiene activado", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    const { result } = await renderHook(() => useReducirMovimiento());

    await waitFor(() => expect(result.current).toBe(true));
  });

  it("se actualiza si la persona cambia el ajuste con la app abierta", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
    let avisar: (valor: boolean) => void = () => {};
    jest.spyOn(AccessibilityInfo, "addEventListener").mockImplementation((_evento, alCambiar) => {
      avisar = alCambiar as (valor: boolean) => void;
      return { remove: jest.fn() };
    });
    const { result } = await renderHook(() => useReducirMovimiento());
    await waitFor(() => expect(result.current).toBe(false));

    await act(async () => avisar(true));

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
