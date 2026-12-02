import { act, renderHook, waitFor } from "@testing-library/react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { SesionProvider, useSesion } from "@/auth/SesionProvider";
import { borrarTokens, guardarTokens, leerTokens } from "@/auth/tokens";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas del estado de la sesión: qué pasa al abrir la app y al iniciar sesión.
// ¿Para qué? Es lo que decide si el usuario ve el login o la pantalla inicial, y si los tokens quedan
//           guardados o borrados. Un error aquí deja sesiones a medias o saca al usuario sin motivo.
// ¿Impacto? No hay backend: src/test-utils/adaptador-falso.ts responde lo que cada prueba pide.
const PERFIL = {
  id: "u1",
  email: "residente.prueba@verdeapp.com",
  role_id: 2,
  first_name: "Ana",
  last_name: "Pérez",
  locale: "es",
};

const TOKENS = { access_token: "acceso-1", refresh_token: "renovacion-1", token_type: "bearer" };

const abrirApp = () => renderHook(() => useSesion(), { wrapper: SesionProvider });

describe("sesión", () => {
  beforeEach(async () => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("sin tokens guardados, se abre sin sesión y sin llamar al backend", async () => {
    simular(() => ({ status: 200 }));

    const { result } = await abrirApp();

    await waitFor(() => expect(result.current.estado).toBe("sin-sesion"));
    expect(llamadas).toHaveLength(0);
  });

  it("con tokens guardados, pide el perfil y se abre con sesión", async () => {
    await guardarTokens(TOKENS);
    simular(() => ({ status: 200, data: PERFIL }));

    const { result } = await abrirApp();

    await waitFor(() => expect(result.current.estado).toBe("con-sesion"));
    expect(result.current.perfil).toEqual(PERFIL);
  });

  it("con tokens pero sin conexión, muestra el login y NO borra los tokens", async () => {
    await guardarTokens(TOKENS);
    simular(() => "sin-conexion");

    const { result } = await abrirApp();

    await waitFor(() => expect(result.current.estado).toBe("sin-sesion"));
    expect(result.current.sesionExpirada).toBe(false);
    expect(await leerTokens()).not.toBeNull();
  });

  it("con tokens vencidos que no se pueden renovar, borra la sesión y lo avisa", async () => {
    await guardarTokens(TOKENS);
    simular(() => ({ status: 401 }));

    const { result } = await abrirApp();

    await waitFor(() => expect(result.current.estado).toBe("sin-sesion"));
    expect(result.current.sesionExpirada).toBe(true);
    expect(await leerTokens()).toBeNull();
  });

  it("iniciar sesión guarda los tokens, carga el perfil y activa la sesión", async () => {
    simular((config) =>
      esRuta(config, "/auth/login") ? { status: 200, data: TOKENS } : { status: 200, data: PERFIL },
    );
    const { result } = await abrirApp();
    await waitFor(() => expect(result.current.estado).toBe("sin-sesion"));

    await act(async () => {
      await result.current.iniciarSesion("residente.prueba@verdeapp.com", "AdminVerde2026*");
    });

    expect(result.current.estado).toBe("con-sesion");
    expect(result.current.perfil).toEqual(PERFIL);
    expect(await leerTokens()).toEqual({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    const login = llamadas.find((config) => esRuta(config, "/auth/login"));
    expect(JSON.parse(login?.data)).toEqual({
      correo_electronico: "residente.prueba@verdeapp.com",
      password: "AdminVerde2026*",
    });
  });

  it("con contraseña incorrecta falla y no guarda nada", async () => {
    simular(() => ({ status: 401 }));
    const { result } = await abrirApp();
    await waitFor(() => expect(result.current.estado).toBe("sin-sesion"));

    await act(async () => {
      await expect(result.current.iniciarSesion("a@b.com", "mala")).rejects.toMatchObject({
        response: { status: 401 },
      });
    });

    expect(result.current.estado).toBe("sin-sesion");
    expect(await leerTokens()).toBeNull();
  });

  it("si el login sale bien pero el perfil falla, borra los tokens: no deja una sesión a medias", async () => {
    simular((config) =>
      esRuta(config, "/auth/login") ? { status: 200, data: TOKENS } : { status: 500 },
    );
    const { result } = await abrirApp();
    await waitFor(() => expect(result.current.estado).toBe("sin-sesion"));

    await act(async () => {
      await expect(result.current.iniciarSesion("a@b.com", "clave")).rejects.toMatchObject({
        response: { status: 500 },
      });
    });

    expect(result.current.estado).toBe("sin-sesion");
    expect(await leerTokens()).toBeNull();
  });

  it("cerrar sesión avisa al backend con el token de renovación y borra los tokens", async () => {
    await guardarTokens(TOKENS);
    simular(() => ({ status: 200, data: PERFIL }));
    const { result } = await abrirApp();
    await waitFor(() => expect(result.current.estado).toBe("con-sesion"));

    await act(async () => {
      await result.current.cerrarSesion();
    });

    const logout = llamadas.find((config) => esRuta(config, "/auth/logout"));
    expect(JSON.parse(logout?.data)).toEqual({ refresh_token: "renovacion-1" });
    expect(logout?.headers.Authorization).toBe("Bearer acceso-1");
    expect(await leerTokens()).toBeNull();
    expect(result.current.estado).toBe("sin-sesion");
    expect(result.current.perfil).toBeNull();
  });

  it("cerrar sesión funciona aunque el backend no responda: igual se cierra en el teléfono", async () => {
    await guardarTokens(TOKENS);
    simular((config) =>
      esRuta(config, "/auth/logout") ? "sin-conexion" : { status: 200, data: PERFIL },
    );
    const { result } = await abrirApp();
    await waitFor(() => expect(result.current.estado).toBe("con-sesion"));

    await act(async () => {
      await result.current.cerrarSesion();
    });

    expect(await leerTokens()).toBeNull();
    expect(result.current.estado).toBe("sin-sesion");
  });

  it("cerrar sesión sin tokens guardados no llama al backend", async () => {
    simular(() => ({ status: 200 }));
    const { result } = await abrirApp();
    await waitFor(() => expect(result.current.estado).toBe("sin-sesion"));

    await act(async () => {
      await result.current.cerrarSesion();
    });

    expect(llamadas).toHaveLength(0);
    expect(result.current.estado).toBe("sin-sesion");
  });

  it("useSesion fuera de SesionProvider lanza un error claro", async () => {
    const consola = jest.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(renderHook(() => useSesion())).rejects.toThrow(
      "useSesion debe usarse dentro de SesionProvider",
    );

    consola.mockRestore();
  });
});
