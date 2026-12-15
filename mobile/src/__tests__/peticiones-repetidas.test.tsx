import "@testing-library/react-native/matchers";

import { act, renderHook, waitFor } from "@testing-library/react-native";
import { useEffect } from "react";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens } from "@/auth/tokens";
import { avisarCambioDeNotificaciones } from "@/hooks/cambios-de-notificaciones";
import { useNoLeidas } from "@/hooks/use-no-leidas";
import { useTotalesAdmin } from "@/hooks/use-totales-admin";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas de que la app no repite peticiones iguales (issue #825): un solo contador de notificaciones para toda la app y los
//       totales del Inicio del Administrador del Sistema sin pedirse dos veces al abrir.
// ¿Para qué? Antes salían ráfagas de 11 a 16 peticiones idénticas; cada una perdida por el Wi-Fi era una oportunidad de que saliera
//           la franja roja de «sin conexión».
// ¿Impacto? No se llama a ningún backend: el adaptador falso cuenta las peticiones que salen.
const contadores = () => llamadas.filter((c) => esRuta(c, "no-leidas-count"));

describe("contador de notificaciones compartido", () => {
  let cantidad = 3;

  beforeEach(async () => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    cantidad = 3;
    simular(() => ({ status: 200, data: { count: cantidad } }));
  });

  it("varias campanas abiertas a la vez hacen una sola petición", async () => {
    const primera = await renderHook(() => [useNoLeidas(), useNoLeidas()]);
    const segunda = await renderHook(() => useNoLeidas());
    const tercera = await renderHook(() => useNoLeidas());

    await waitFor(() => expect(segunda.result.current).toBe(3));
    expect(primera.result.current).toEqual([3, 3]);
    expect(tercera.result.current).toBe(3);
    expect(contadores()).toHaveLength(1);
  });

  it("una ráfaga de avisos de cambio se junta en una sola repetición", async () => {
    const { result } = await renderHook(() => useNoLeidas());
    await waitFor(() => expect(result.current).toBe(3));
    reiniciarLlamadas();

    cantidad = 1;
    await act(async () => {
      for (let i = 0; i < 12; i++) avisarCambioDeNotificaciones();
    });

    await waitFor(() => expect(result.current).toBe(1));
    expect(contadores().length).toBeLessThanOrEqual(2);
  });

  it("al cerrar la última campana el número se borra: la siguiente no ve el de la vez anterior", async () => {
    const primera = await renderHook(() => useNoLeidas());
    await waitFor(() => expect(primera.result.current).toBe(3));
    await primera.unmount();

    // ¿Qué? La campana siguiente (por ejemplo, de otra persona tras cerrar sesión) no logra pedir el número.
    // ¿Impacto? Si el número de la vez anterior no se hubiera borrado, aquí saldría 3.
    simular(() => ({ status: 500 }));
    const segunda = await renderHook(() => useNoLeidas());

    expect(segunda.result.current).toBe(0);
  });
});

describe("totales del Inicio del Administrador del Sistema", () => {
  beforeEach(async () => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    simular((config) => {
      if (esRuta(config, "solicitudes-desvinculacion")) return { status: 200, data: [] };
      if (esRuta(config, "novedades-enviadas/soporte")) {
        return { status: 200, data: { items: [], total: 2 } };
      }
      return { status: 200, data: { items: [], total: 5 } };
    });
  });

  it("pedir otra vez mientras la primera va en camino no repite las 8 peticiones", async () => {
    // ¿Qué? Imita lo que pasa al abrir la pantalla: el efecto del hook y `useFocusEffect` piden en el mismo instante.
    const { result } = await renderHook(() => {
      const totales = useTotalesAdmin();
      const { recargar } = totales;
      useEffect(() => {
        void recargar();
      }, [recargar]);
      return totales;
    });

    await waitFor(() => expect(result.current.pendientes).toBe(2));
    expect(llamadas).toHaveLength(8);
    expect(result.current.totales.residentes).toBe(5);
  });

  it("una petición que empieza después de terminar la anterior sí vuelve a pedir", async () => {
    const { result } = await renderHook(() => useTotalesAdmin());
    await waitFor(() => expect(result.current.pendientes).toBe(2));
    expect(llamadas).toHaveLength(8);

    await act(async () => {
      await result.current.recargar();
    });

    expect(llamadas).toHaveLength(16);
  });
});
