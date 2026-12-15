import "@testing-library/react-native/matchers";

import { renderHook, waitFor } from "@testing-library/react-native";

import { api, registrarAlExpirarSesion } from "@/api/cliente";
import { marcarConexion, useSinConexion } from "@/api/conexion";
import { borrarTokens } from "@/auth/tokens";
import { llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas del reintento de lecturas (issue #825): un GET que falla por la red se repite una vez antes de prender la franja
//       roja de «sin conexión»; un POST nunca se repite.
// ¿Para qué? El Wi-Fi del teléfono pierde paquetes de vez en cuando. Un fallo aislado no debe mostrar la franja, pero repetir un
//           POST podría duplicar una acción (dos invitaciones, dos comentarios).
// ¿Impacto? No se llama a ningún backend: el adaptador falso responde lo que cada prueba pide.
describe("reintento de lecturas por fallo de red", () => {
  beforeEach(async () => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    marcarConexion(true);
  });

  it("un GET que falla una vez por la red se repite y la franja no aparece", async () => {
    let intento = 0;
    simular(() => (++intento === 1 ? "sin-conexion" : { status: 200, data: { ok: true } }));
    const { result } = await renderHook(() => useSinConexion());

    const respuesta = await api.get("/api/v1/novedades/todas");

    expect(respuesta.data).toEqual({ ok: true });
    expect(llamadas).toHaveLength(2);
    expect(result.current).toBe(false);
  });

  it("si el GET falla las dos veces, falla y prende la franja (solo se repite una vez)", async () => {
    simular(() => "sin-conexion");
    const { result } = await renderHook(() => useSinConexion());

    await expect(api.get("/api/v1/novedades/todas")).rejects.toThrow("Network Error");

    expect(llamadas).toHaveLength(2);
    await waitFor(() => expect(result.current).toBe(true));
  });

  it("un POST que falla por la red NO se repite y prende la franja", async () => {
    simular(() => "sin-conexion");
    const { result } = await renderHook(() => useSinConexion());

    await expect(api.post("/api/v1/novedades", {})).rejects.toThrow("Network Error");

    expect(llamadas).toHaveLength(1);
    await waitFor(() => expect(result.current).toBe(true));
  });

  it("un GET que recibe respuesta de error (500) no se repite", async () => {
    simular(() => ({ status: 500 }));

    await expect(api.get("/api/v1/novedades/todas")).rejects.toBeDefined();

    expect(llamadas).toHaveLength(1);
  });
});
