import { renderHook } from "@testing-library/react-native";
import { useColorScheme } from "react-native";

import { Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pruebas de useTheme: qué grupo de colores devuelve según el modo del teléfono.
// ¿Para qué? Si alguien rompe el hook, el CI lo avisa antes de que una pantalla salga con colores equivocados.
// ¿Impacto? El preset de Jest de React Native ya reemplaza useColorScheme por una función de prueba
//           (jest.fn) que siempre devuelve "light"; cada prueba le fija el modo que quiere simular.
const modoDelTelefono = jest.mocked(useColorScheme);

describe("useTheme", () => {
  it("devuelve los colores oscuros cuando el teléfono está en modo oscuro", async () => {
    modoDelTelefono.mockReturnValue("dark");

    const { result } = await renderHook(() => useTheme());

    expect(result.current).toBe(Colors.dark);
  });

  it("devuelve los colores claros cuando el teléfono está en modo claro", async () => {
    modoDelTelefono.mockReturnValue("light");

    const { result } = await renderHook(() => useTheme());

    expect(result.current).toBe(Colors.light);
  });

  it("devuelve los colores claros cuando el teléfono no informa el modo", async () => {
    modoDelTelefono.mockReturnValue(null);

    const { result } = await renderHook(() => useTheme());

    expect(result.current).toBe(Colors.light);
  });
});
