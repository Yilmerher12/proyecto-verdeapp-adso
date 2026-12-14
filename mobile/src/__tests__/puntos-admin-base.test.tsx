import {
  agregarComentario,
  alCambiarPuntos,
  avisarCambioDePuntos,
  crearPunto,
  darDeBajaPunto,
  editarPunto,
  eliminarPuntoParaSiempre,
  elegirPunto,
  pedirComentarios,
  pedirPuntos,
  pedirResumenPuntos,
  puntoElegido,
  reactivarPunto,
} from "@/puntos/admin";
import {
  PUNTO_VACIO,
  conteoDeEstado,
  cuerpoDePunto,
  datosDeUnPunto,
  errorDeCampo,
  parametrosDePuntos,
  type PuntoAdmin,
  type ResumenPuntos,
} from "@/puntos/reglas";
import { llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas de la base de los puntos de acopio del Administrador del Sistema: los filtros que se mandan al backend, las reglas del
//       formulario, las nueve llamadas y el aviso entre pantallas.
// ¿Para qué? Un filtro mal armado muestra puntos que no son, y un cuerpo mal armado (teléfono vacío como texto, motivo en una creación)
//           hace que el backend rechace o guarde datos raros.
// ¿Impacto? Las reglas y las llamadas se prueban sin pantalla, con el backend simulado.
describe("reglas de Puntos de acopio", () => {
  it("siempre manda el estado y solo manda lo demás si se eligió", () => {
    expect(parametrosDePuntos("todos", null, "")).toEqual({ estado: "todos" });
    expect(parametrosDePuntos("baja", 8, "  kennedy ")).toEqual({
      estado: "baja",
      id_localidad: 8,
      q: "kennedy",
    });
    expect(parametrosDePuntos("activos", null, "   ")).toEqual({ estado: "activos" });
  });

  it("cuenta cada pastilla con el resumen, y cero si aún no llegó", () => {
    const resumen = { total: 9, activos: 7, de_baja: 2, localidades: [] } as ResumenPuntos;

    expect(conteoDeEstado(resumen, "todos")).toBe(9);
    expect(conteoDeEstado(resumen, "activos")).toBe(7);
    expect(conteoDeEstado(resumen, "baja")).toBe(2);
    expect(conteoDeEstado(null, "todos")).toBe(0);
  });

  it("exige nombre, dirección y localidad, y nada más", () => {
    expect(errorDeCampo("nombre", PUNTO_VACIO)).toBe("nombreRequerido");
    expect(errorDeCampo("direccion", PUNTO_VACIO)).toBe("direccionRequerida");
    expect(errorDeCampo("idLocalidad", PUNTO_VACIO)).toBe("localidadRequerida");
    expect(errorDeCampo("nombre", { ...PUNTO_VACIO, nombre: "   " })).toBe("nombreRequerido");
    expect(
      errorDeCampo("nombre", { ...PUNTO_VACIO, nombre: "ECA Suba", idLocalidad: "11" }),
    ).toBeUndefined();
  });

  it("arma el cuerpo sin espacios y con vacío como null; el motivo solo al editar", () => {
    const datos = {
      nombre: "  ECA Suba ",
      direccion: " Cra 100 # 1-2 ",
      idLocalidad: "11",
      encargado: "  ",
      telefono: " 3001234567 ",
      motivo: " Cambió la dirección ",
    };

    expect(cuerpoDePunto(datos, null, false)).toEqual({
      nombre: "ECA Suba",
      direccion: "Cra 100 # 1-2",
      id_localidad: 11,
      nombre_encargado: null,
      telefono_contacto: "3001234567",
      url_foto: null,
    });
    expect(cuerpoDePunto(datos, "/uploads/puntos/a.png", true)).toMatchObject({
      url_foto: "/uploads/puntos/a.png",
      motivo_cambio: "Cambió la dirección",
    });
  });

  it("pasa un punto guardado a los datos del formulario", () => {
    const punto = {
      nombre: "ECA Kennedy",
      direccion: "Cra 84",
      id_localidad: 8,
      nombre_encargado: null,
      telefono_contacto: "3001234567",
    } as PuntoAdmin;

    expect(datosDeUnPunto(punto)).toEqual({
      nombre: "ECA Kennedy",
      direccion: "Cra 84",
      idLocalidad: "8",
      encargado: "",
      telefono: "3001234567",
      motivo: "",
    });
  });
});

describe("llamadas de Puntos de acopio", () => {
  beforeEach(() => {
    reiniciarLlamadas();
    simular(() => ({ status: 200, data: { items: [], total: 0, id_punto_acopio: "p-1" } }));
  });

  it("pide un bloque con los filtros y la paginación", async () => {
    await pedirPuntos("activos", 8, "eca")(20, 40);

    expect(llamadas[0].url).toBe("/api/v1/admin/puntos-acopio");
    expect(llamadas[0].params).toEqual({
      limit: 20,
      offset: 40,
      estado: "activos",
      id_localidad: 8,
      q: "eca",
    });
  });

  it("pide el resumen aparte, sin filtros", async () => {
    await pedirResumenPuntos();

    expect(llamadas[0].url).toBe("/api/v1/admin/puntos-acopio/resumen");
    expect(llamadas[0].params).toBeUndefined();
  });

  it("crea con POST y edita con PUT", async () => {
    const cuerpo = { nombre: "ECA", direccion: "Calle 1", id_localidad: 1 };
    await crearPunto(cuerpo);
    await editarPunto("p-1", { ...cuerpo, motivo_cambio: "Corrección" });

    expect(llamadas[0].method).toBe("post");
    expect(llamadas[0].url).toBe("/api/v1/admin/puntos-acopio");
    expect(llamadas[1].method).toBe("put");
    expect(llamadas[1].url).toBe("/api/v1/admin/puntos-acopio/p-1");
    expect(JSON.parse(llamadas[1].data)).toMatchObject({ motivo_cambio: "Corrección" });
  });

  it("dar de baja, reactivar y eliminar usan cada uno su ruta", async () => {
    await darDeBajaPunto("p-1");
    await reactivarPunto("p-1");
    await eliminarPuntoParaSiempre("p-1");

    expect(llamadas.map((c) => [c.method, c.url])).toEqual([
      ["delete", "/api/v1/admin/puntos-acopio/p-1"],
      ["post", "/api/v1/admin/puntos-acopio/p-1/reactivar"],
      ["delete", "/api/v1/admin/puntos-acopio/p-1/definitivo"],
    ]);
  });

  it("pide y agrega comentarios", async () => {
    await pedirComentarios("p-1");
    await agregarComentario("p-1", "Cambió de encargado");

    expect(llamadas[0].url).toBe("/api/v1/admin/puntos-acopio/p-1/comentarios");
    expect(llamadas[1].method).toBe("post");
    expect(JSON.parse(llamadas[1].data)).toEqual({ texto: "Cambió de encargado" });
  });
});

describe("aviso y punto elegido", () => {
  it("avisa a quien se suscribió y deja de avisar al darse de baja", () => {
    const oyente = jest.fn();
    const baja = alCambiarPuntos(oyente);

    avisarCambioDePuntos("Punto de acopio creado.");
    baja();
    avisarCambioDePuntos("otro");

    expect(oyente).toHaveBeenCalledTimes(1);
    expect(oyente).toHaveBeenCalledWith("Punto de acopio creado.");
  });

  it("guarda el punto tocado para el detalle", () => {
    const punto = { id_punto_acopio: "p-9" } as PuntoAdmin;
    elegirPunto(punto);

    expect(puntoElegido("p-9")).toBe(punto);
    expect(puntoElegido("p-0")).toBeUndefined();
  });
});
