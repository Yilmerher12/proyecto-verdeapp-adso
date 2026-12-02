import { AxiosError } from "axios";

import { mensajeDelLogin } from "@/auth/errores";
import i18n from "@/i18n";

// ¿Qué? Pruebas del texto que ve el usuario cuando falla el login.
// ¿Para qué? Que cada causa (contraseña mala, sin red, demasiados intentos, error del backend) diga lo correcto.
// ¿Impacto? Se usa el i18n real en español, así también se comprueba que las claves existen.
function errorHttp(status: number, data: unknown = {}) {
  return new AxiosError("falló", String(status), undefined, null, {
    status,
    data,
    statusText: "",
    headers: {},
    config: {} as never,
  });
}

describe("mensajeDelLogin", () => {
  const t = i18n.getFixedT("es");

  it("401: credenciales incorrectas", () => {
    expect(mensajeDelLogin(errorHttp(401), t)).toBe(
      "Credenciales incorrectas. Verifica tu correo y contraseña.",
    );
  });

  it("sin respuesta del servidor: no se pudo conectar", () => {
    expect(mensajeDelLogin(new AxiosError("Network Error", "ERR_NETWORK"), t)).toBe(
      i18n.t("serverError.message", { lng: "es" }),
    );
  });

  it("429: demasiados intentos", () => {
    expect(mensajeDelLogin(errorHttp(429), t)).toBe(
      "Hiciste demasiadas peticiones. Espera un momento e intenta de nuevo.",
    );
  });

  it("otro error con un mensaje del backend: muestra ese mensaje", () => {
    expect(mensajeDelLogin(errorHttp(403, { detail: "Tu cuenta no está activa." }), t)).toBe(
      "Tu cuenta no está activa.",
    );
  });

  it("otro error sin mensaje: texto genérico", () => {
    expect(mensajeDelLogin(errorHttp(500), t)).toBe(
      "No se pudo completar la acción. Inténtalo de nuevo.",
    );
    expect(mensajeDelLogin(new Error("algo raro"), t)).toBe(
      "No se pudo completar la acción. Inténtalo de nuevo.",
    );
  });
});
