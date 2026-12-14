import {
  alCambiarNovedades,
  archivarNovedad,
  avisarCambioDeNovedades,
  crearNovedad,
  editarNovedad,
  elegirNovedad,
  novedadElegida,
  pedirNovedadesAdmin,
} from "@/novedades/admin";
import {
  diasParaExpirar,
  expiracionSugeridaNovedad,
  parametrosDeNovedades,
  videoValido,
  type NovedadAdmin,
} from "@/novedades/reglas";
import { llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas de la base de las novedades del Administrador del Sistema: los filtros que se mandan al backend, cuándo sale
//       «Expira pronto», qué videos sirven, las cuatro llamadas y el aviso entre pantallas.
// ¿Para qué? Un filtro mal armado muestra novedades que no son (o archivadas cuando no se pidieron), y una etiqueta «Expira pronto»
//           fuera de tiempo hace que el administrador crea que algo vence cuando no.
// ¿Impacto? Las reglas y las llamadas se prueban sin pantalla, con el backend simulado.
const DIA = 24 * 60 * 60 * 1000;
const AHORA = Date.UTC(2026, 11, 10, 12);
const enDias = (n: number) => new Date(AHORA + n * DIA).toISOString();

describe("reglas de Novedades", () => {
  it("siempre manda incluir_archivadas y solo manda lo que se eligió", () => {
    expect(parametrosDeNovedades("TODAS", false, "")).toEqual({ incluir_archivadas: false });
    expect(parametrosDeNovedades("RESIDENTES", true, "  reunión  ")).toEqual({
      incluir_archivadas: true,
      alcance: "RESIDENTES",
      search: "reunión",
    });
    expect(parametrosDeNovedades("ADMIN_CONJUNTO", false, "   ")).toEqual({
      incluir_archivadas: false,
      alcance: "ADMIN_CONJUNTO",
    });
  });

  it("«Expira pronto» sale con 1 a 7 días, no antes ni después", () => {
    const n = (dias: number, archivada = false) => ({
      archivada,
      fecha_expiracion: enDias(dias),
    });
    expect(diasParaExpirar(n(1), AHORA)).toBe(1);
    expect(diasParaExpirar(n(7), AHORA)).toBe(7);
    expect(diasParaExpirar(n(8), AHORA)).toBeNull();
    expect(diasParaExpirar(n(-1), AHORA)).toBeNull();
    expect(diasParaExpirar({ archivada: false, fecha_expiracion: enDias(0.2) }, AHORA)).toBe(1);
  });

  it("una novedad archivada nunca dice «Expira pronto»", () => {
    expect(diasParaExpirar({ archivada: true, fecha_expiracion: enDias(3) }, AHORA)).toBeNull();
  });

  it("la expiración sugerida es 30 días adelante, en UTC", () => {
    expect(expiracionSugeridaNovedad(AHORA)).toBe("2027-01-09");
  });

  it("el video es opcional, pero si se escribe debe ser de YouTube", () => {
    expect(videoValido("")).toBe(true);
    expect(videoValido("   ")).toBe(true);
    expect(videoValido("https://youtu.be/dQw4w9WgXcQ")).toBe(true);
    expect(videoValido("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(true);
    expect(videoValido("http://youtu.be/dQw4w9WgXcQ")).toBe(false);
    expect(videoValido("https://vimeo.com/123456789")).toBe(false);
  });
});

describe("llamadas de Novedades", () => {
  beforeEach(() => {
    reiniciarLlamadas();
    simular(() => ({ status: 200, data: { items: [], total: 0, id_novedad: "n-1" } }));
  });

  it("pide un bloque con los filtros y la paginación", async () => {
    await pedirNovedadesAdmin("RECICLADORES", true, "agua")(20, 40);

    expect(llamadas[0].url).toBe("/api/v1/novedades/todas");
    expect(llamadas[0].params).toEqual({
      limit: 20,
      offset: 40,
      incluir_archivadas: true,
      alcance: "RECICLADORES",
      search: "agua",
    });
  });

  it("publica con el cuerpo que se le da", async () => {
    await crearNovedad({
      alcance: "TODOS",
      texto: "Aviso",
      url_adjunto: null,
      url_video: null,
      conjuntos: [],
      fecha_expiracion: null,
    });

    expect(llamadas[0].method).toBe("post");
    expect(llamadas[0].url).toBe("/api/v1/novedades");
    expect(JSON.parse(llamadas[0].data)).toMatchObject({ alcance: "TODOS", conjuntos: [] });
  });

  it("edita con PATCH y devuelve la novedad cambiada", async () => {
    const nueva = await editarNovedad("n-1", { texto: "Nuevo" });

    expect(llamadas[0].method).toBe("patch");
    expect(llamadas[0].url).toBe("/api/v1/novedades/n-1");
    expect(JSON.parse(llamadas[0].data)).toEqual({ texto: "Nuevo" });
    expect(nueva.id_novedad).toBe("n-1");
  });

  it("archiva con POST, no con PATCH", async () => {
    await archivarNovedad("n-1");

    expect(llamadas[0].method).toBe("post");
    expect(llamadas[0].url).toBe("/api/v1/novedades/n-1/archivar");
  });
});

describe("aviso y novedad elegida", () => {
  it("avisa a quien se suscribió y deja de avisar al darse de baja", () => {
    const oyente = jest.fn();
    const baja = alCambiarNovedades(oyente);

    avisarCambioDeNovedades("Novedad publicada.");
    baja();
    avisarCambioDeNovedades("otra");

    expect(oyente).toHaveBeenCalledTimes(1);
    expect(oyente).toHaveBeenCalledWith("Novedad publicada.");
  });

  it("guarda la novedad tocada para el detalle", () => {
    const novedad = { id_novedad: "n-9" } as NovedadAdmin;
    elegirNovedad(novedad);

    expect(novedadElegida("n-9")).toBe(novedad);
    expect(novedadElegida("n-0")).toBeUndefined();
  });
});
