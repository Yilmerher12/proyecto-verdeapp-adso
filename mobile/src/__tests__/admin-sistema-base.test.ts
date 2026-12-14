import {
  cambiarHabilitado,
  contarSolicitudesPendientes,
  contarUsuarios,
  pedirPerfil,
  pedirUsuarios,
} from "@/admin-sistema/api";
import {
  SIN_FILTROS,
  parametrosDeUsuarios,
  resumenDeUsuario,
  type AdministradorConjunto,
  type Reciclador,
  type Residente,
} from "@/admin-sistema/reglas";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas de la base del Inicio del Administrador del Sistema: los filtros que se mandan, el resumen de cada tipo de usuario y las
//       llamadas al backend.
// ¿Para qué? Un filtro de conjunto mandado a la lista de recicladores, o un correo sin codificar, cambia a quién se le hace la acción.
// ¿Impacto? Son funciones y llamadas puras: se prueban sin pantalla, con el backend simulado.
const residente: Residente = {
  Correo: "laura@correo.com",
  Nombre: "Laura",
  Apellido: "Gómez",
  Teléfono: null,
  Conjunto: "Torres del Sol",
  Bloque: "2",
  Apartamento: "301",
  id_localidad: 8,
  Localidad: "Kennedy",
  Habilitado: true,
  id_conjunto_residencial: "c-a",
  Fecha_Desactivacion: null,
  Motivo_Desactivacion: null,
};
const reciclador: Reciclador = {
  Correo: "pedro@correo.com",
  Nombre_Completo: "Pedro Ruiz",
  Asociacion: "Eco Bogotá",
  id_localidad: 8,
  Localidad: "Kennedy",
  Habilitado: false,
  Fecha_Desactivacion: null,
  Motivo_Desactivacion: null,
};
const administrador: AdministradorConjunto = {
  Correo: "ana@correo.com",
  Nombre: "Ana",
  Apellido: "Pérez",
  Teléfono: null,
  Habilitado: true,
  Fecha_Desactivacion: null,
  Motivo_Desactivacion: null,
  Conjuntos: "Torres del Sol, Villa Verde",
};

describe("parametrosDeUsuarios", () => {
  it("sin filtros no manda nada", () => {
    expect(parametrosDeUsuarios("residentes", SIN_FILTROS)).toEqual({});
  });

  it("manda solo lo elegido, con el texto sin espacios sobrantes", () => {
    expect(
      parametrosDeUsuarios("residentes", {
        search: "  laura ",
        localidadId: 8,
        conjuntoId: "c-a",
        soloInactivos: true,
      }),
    ).toEqual({ search: "laura", localidad_id: 8, conjunto_id: "c-a", habilitado: false });
  });

  it("el conjunto solo se manda en Residentes", () => {
    const filtro = { ...SIN_FILTROS, conjuntoId: "c-a", localidadId: 8 };
    expect(parametrosDeUsuarios("recicladores", filtro)).toEqual({ localidad_id: 8 });
    expect(parametrosDeUsuarios("administradores", filtro)).toEqual({ localidad_id: 8 });
  });
});

describe("resumenDeUsuario", () => {
  it("residente: nombre completo, conjunto y localidad", () => {
    expect(resumenDeUsuario("residentes", residente)).toEqual({
      correo: "laura@correo.com",
      nombre: "Laura Gómez",
      detalle: "Torres del Sol · Kennedy",
      habilitado: true,
    });
  });

  it("reciclador: su nombre, asociación y localidad, y si está inactivo", () => {
    expect(resumenDeUsuario("recicladores", reciclador)).toEqual({
      correo: "pedro@correo.com",
      nombre: "Pedro Ruiz",
      detalle: "Eco Bogotá · Kennedy",
      habilitado: false,
    });
  });

  it("reciclador sin asociación ni localidad deja el detalle vacío", () => {
    expect(
      resumenDeUsuario("recicladores", { ...reciclador, Asociacion: null, Localidad: null })
        .detalle,
    ).toBe("");
  });

  it("administrador: nombre y los conjuntos que administra", () => {
    expect(resumenDeUsuario("administradores", administrador)).toEqual({
      correo: "ana@correo.com",
      nombre: "Ana Pérez",
      detalle: "Torres del Sol, Villa Verde",
      habilitado: true,
    });
  });
});

describe("llamadas al backend", () => {
  beforeEach(() => {
    reiniciarLlamadas();
  });

  it("pide un bloque de la pestaña con sus filtros y la paginación", async () => {
    simular(() => ({ status: 200, data: { items: [residente], total: 128 } }));

    const bloque = await pedirUsuarios("residentes", { ...SIN_FILTROS, search: "laura" })(20, 40);

    expect(bloque.total).toBe(128);
    expect(llamadas[0].url).toBe("/api/v1/admin/vista-residentes");
    expect(llamadas[0].params).toEqual({ search: "laura", limit: 20, offset: 40 });
  });

  it("cada pestaña tiene su propia dirección", async () => {
    simular(() => ({ status: 200, data: { items: [], total: 0 } }));

    await pedirUsuarios("recicladores", SIN_FILTROS)(20, 0);
    await pedirUsuarios("administradores", SIN_FILTROS)(20, 0);

    expect(llamadas[0].url).toBe("/api/v1/admin/sp-recicladores");
    expect(llamadas[1].url).toBe("/api/v1/admin/administradores-conjunto");
  });

  it("cuenta con un solo elemento y lee el total, también de los inactivos", async () => {
    simular((config) => ({
      status: 200,
      data: { items: [], total: config.params?.habilitado === false ? 3 : 128 },
    }));

    expect(await contarUsuarios("residentes")).toBe(128);
    expect(await contarUsuarios("residentes", true)).toBe(3);
    expect(llamadas[0].params).toEqual({ limit: 1 });
    expect(llamadas[1].params).toEqual({ limit: 1, habilitado: false });
  });

  it("codifica el correo en la dirección de la ficha", async () => {
    simular(() => ({ status: 200, data: { correo_electronico: "a+b@correo.com", detalle: {} } }));

    await pedirPerfil("a+b@correo.com");

    expect(llamadas[0].url).toBe("/api/v1/admin/usuarios/a%2Bb%40correo.com");
  });

  it("desactivar manda el motivo sin espacios; sin motivo no lo manda", async () => {
    simular(() => ({ status: 200, data: {} }));

    await cambiarHabilitado("laura@correo.com", false, "  Cuenta duplicada  ");
    await cambiarHabilitado("laura@correo.com", true);

    expect(llamadas[0].method).toBe("patch");
    expect(llamadas[0].url).toBe("/api/v1/admin/usuarios/laura%40correo.com/habilitado");
    expect(JSON.parse(llamadas[0].data)).toEqual({ habilitado: false, motivo: "Cuenta duplicada" });
    expect(JSON.parse(llamadas[1].data)).toEqual({ habilitado: true });
  });

  it("suma las consultas de soporte y las solicitudes de desvinculación", async () => {
    simular((config) =>
      esRuta(config, "novedades-enviadas/soporte")
        ? { status: 200, data: { items: [], total: 3 } }
        : { status: 200, data: [{ id: "d1" }, { id: "d2" }] },
    );

    expect(await contarSolicitudesPendientes()).toBe(5);
  });

  it("si una de las dos falla, falla todo", async () => {
    simular((config) =>
      esRuta(config, "novedades-enviadas/soporte") ? { status: 500 } : { status: 200, data: [] },
    );

    await expect(contarSolicitudesPendientes()).rejects.toBeDefined();
  });
});
