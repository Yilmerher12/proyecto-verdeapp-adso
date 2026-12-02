import { api, registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens, leerTokens } from "@/auth/tokens";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas del cliente de peticiones: qué cabeceras manda y cómo renueva la sesión.
// ¿Para qué? Es la parte más delicada de la sesión: si renueva dos veces a la vez, el segundo token de
//           renovación ya está gastado y el usuario sale de la app sin motivo.
// ¿Impacto? No se llama a ningún backend: src/test-utils/adaptador-falso.ts responde lo que cada prueba pide.
const renovaciones = () => llamadas.filter((config) => esRuta(config, "/auth/refresh"));

const TOKENS_NUEVOS = {
  access_token: "acceso-2",
  refresh_token: "renovacion-2",
  token_type: "bearer",
};

// ¿Qué? Responde como un backend con el token de acceso vencido: rechaza "acceso-1" y acepta lo demás.
const conAccesoVencido = (config: Parameters<Parameters<typeof simular>[0]>[0]) => {
  if (esRuta(config, "/auth/refresh")) return { status: 200, data: TOKENS_NUEVOS };
  return config.headers.Authorization === "Bearer acceso-1"
    ? { status: 401 }
    : { status: 200, data: { ok: true } };
};

describe("cliente de peticiones", () => {
  beforeEach(async () => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("manda X-Client: mobile y el token de acceso en Authorization", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular(() => ({ status: 200 }));

    await api.get("/api/v1/users/me");

    expect(llamadas[0].headers["X-Client"]).toBe("mobile");
    expect(llamadas[0].headers.Authorization).toBe("Bearer acceso-1");
  });

  it("sin sesión no manda Authorization", async () => {
    simular(() => ({ status: 200 }));

    await api.get("/api/v1/directorio");

    expect(llamadas[0].headers.Authorization).toBeUndefined();
  });

  it("si el token de acceso venció, renueva la sesión y repite la petición", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular(conAccesoVencido);

    const respuesta = await api.get("/api/v1/users/me");

    expect(respuesta.data).toEqual({ ok: true });
    expect(JSON.parse(renovaciones()[0].data)).toEqual({ refresh_token: "renovacion-1" });
    expect(await leerTokens()).toEqual({ access_token: "acceso-2", refresh_token: "renovacion-2" });
  });

  it("dos peticiones que fallan a la vez renuevan la sesión una sola vez", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular(conAccesoVencido);

    const [a, b] = await Promise.all([api.get("/api/v1/users/me"), api.get("/api/v1/novedades")]);

    expect(a.data).toEqual({ ok: true });
    expect(b.data).toEqual({ ok: true });
    expect(renovaciones()).toHaveLength(1);
  });

  it("si no se puede renovar, borra los tokens, avisa que la sesión terminó y falla", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    const alExpirar = jest.fn();
    registrarAlExpirarSesion(alExpirar);
    simular(() => ({ status: 401 }));

    await expect(api.get("/api/v1/users/me")).rejects.toMatchObject({
      response: { status: 401 },
    });

    expect(await leerTokens()).toBeNull();
    expect(alExpirar).toHaveBeenCalledTimes(1);
  });

  it("un 401 en el login (contraseña incorrecta) no intenta renovar", async () => {
    simular(() => ({ status: 401 }));

    await expect(api.post("/api/v1/auth/login", {})).rejects.toMatchObject({
      response: { status: 401 },
    });

    expect(llamadas).toHaveLength(1);
  });

  it("un 401 sin tokens guardados no intenta renovar", async () => {
    simular(() => ({ status: 401 }));

    await expect(api.get("/api/v1/users/me")).rejects.toMatchObject({ response: { status: 401 } });

    expect(llamadas).toHaveLength(1);
  });
});
