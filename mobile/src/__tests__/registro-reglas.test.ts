import {
  camposDe,
  errorDeCampo,
  pasoCompleto,
  pasosDe,
  registroCompleto,
  type ValoresDeRegistro,
} from "@/validacion/registro";

// ¿Qué? Pruebas de las reglas de cada campo del registro y de cuándo el formulario está completo.
// ¿Para qué? Son las mismas reglas que la web y el backend: si alguien las cambia aquí sin cambiarlas allá, esta prueba lo nota.
// ¿Impacto? Se prueba la función sola, sin pantalla. Devuelve la clave de i18n del error, no el texto.
const BUENOS: ValoresDeRegistro = {
  nombre: "Ana María",
  apellidos: "Pérez Gómez",
  telefono: "3001234567",
  localidadId: "1",
  conjuntoId: "c-1",
  numeroUnidad: "12-B",
  apto: "402",
  codigoAcceso: "ABC234",
  correo: "ana@correo.com",
  confirmarCorreo: "ana@correo.com",
  password: "Abcdefg1",
  confirmarPassword: "Abcdefg1",
};
const con = (cambio: Partial<ValoresDeRegistro>) => ({ ...BUENOS, ...cambio });
const clave = (campo: Parameters<typeof errorDeCampo>[0], cambio: Partial<ValoresDeRegistro>) =>
  errorDeCampo(campo, con(cambio))?.clave ?? null;
const V = "auth.register.validation";

describe("reglas del registro", () => {
  it("con todo bien no hay errores", () => {
    for (const campo of camposDe("residente")) expect(errorDeCampo(campo, BUENOS)).toBeNull();
  });

  it.each([
    ["nombre", { nombre: "" }, `${V}.firstNameMin`],
    ["nombre", { nombre: "A" }, `${V}.firstNameMin`],
    ["nombre", { nombre: "Juan123" }, `${V}.nameFormat`],
    ["apellidos", { apellidos: "" }, `${V}.lastNameMin`],
    ["telefono", { telefono: "123" }, `${V}.phoneInvalid`],
    ["numeroUnidad", { numeroUnidad: "" }, `${V}.required`],
    ["numeroUnidad", { numeroUnidad: "!!!" }, `${V}.unitFormatInvalid`],
    ["apto", { apto: "1--B" }, `${V}.unitFormatInvalid`],
    ["codigoAcceso", { codigoAcceso: "" }, `${V}.required`],
    ["codigoAcceso", { codigoAcceso: "ABC0O1" }, `${V}.codigoAccesoFormat`],
    ["correo", { correo: "ana" }, `${V}.emailInvalid`],
    ["confirmarCorreo", { confirmarCorreo: "" }, `${V}.confirmEmailRequired`],
    ["confirmarCorreo", { confirmarCorreo: "otra@correo.com" }, `${V}.emailsMismatch`],
    ["password", { password: "abc" }, `${V}.passwordMin`],
    ["password", { password: "abcdefg1" }, `${V}.passwordUppercase`],
    ["confirmarPassword", { confirmarPassword: "" }, `${V}.passwordsMismatch`],
    ["confirmarPassword", { confirmarPassword: "Otra1234" }, `${V}.passwordsMismatch`],
  ] as const)("%s %j -> %s", (campo, cambio, esperado) => {
    expect(clave(campo, cambio)).toBe(esperado);
  });

  it("el teléfono es opcional", () => {
    expect(clave("telefono", { telefono: "" })).toBeNull();
  });

  it("el Reciclador no pide conjunto, unidad ni código", () => {
    expect(camposDe("reciclador")).not.toContain("codigoAcceso");
    expect(
      registroCompleto(
        "reciclador",
        con({ conjuntoId: "", numeroUnidad: "", apto: "", codigoAcceso: "" }),
      ),
    ).toBe(true);
  });

  it("el Residente necesita localidad y conjunto", () => {
    expect(registroCompleto("residente", BUENOS)).toBe(true);
    expect(registroCompleto("residente", con({ conjuntoId: "" }))).toBe(false);
    expect(registroCompleto("residente", con({ localidadId: "" }))).toBe(false);
    expect(registroCompleto("reciclador", con({ localidadId: "" }))).toBe(false);
  });

  it("el Residente tiene 3 pasos y el Reciclador 2, y «cuenta» es siempre el último", () => {
    expect(pasosDe("residente")).toEqual(["datos", "conjunto", "cuenta"]);
    expect(pasosDe("reciclador")).toEqual(["datos", "cuenta"]);
  });

  it("cada paso está completo solo con sus campos válidos", () => {
    expect(pasoCompleto("residente", "datos", BUENOS)).toBe(true);
    expect(pasoCompleto("residente", "datos", con({ nombre: "A" }))).toBe(false);
    expect(pasoCompleto("residente", "conjunto", BUENOS)).toBe(true);
    expect(pasoCompleto("residente", "conjunto", con({ conjuntoId: "" }))).toBe(false);
    expect(pasoCompleto("residente", "conjunto", con({ codigoAcceso: "ABC" }))).toBe(false);
    expect(pasoCompleto("residente", "cuenta", BUENOS)).toBe(true);
    expect(pasoCompleto("residente", "cuenta", con({ confirmarPassword: "otra" }))).toBe(false);
  });

  it("el Reciclador pide su localidad ya en «datos»", () => {
    expect(pasoCompleto("reciclador", "datos", BUENOS)).toBe(true);
    expect(pasoCompleto("reciclador", "datos", con({ localidadId: "" }))).toBe(false);
  });
});
