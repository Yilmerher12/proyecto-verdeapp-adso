import {
  MAXIMO_URGENTES_FIJADOS,
  organizarComunicados,
  type Comunicado,
  type TipoComunicado,
} from "@/comunicados/organizar";

// ¿Qué? Pruebas de cómo se organiza el feed de comunicados: urgentes fijados arriba (máximo 3), «esta semana» y
//       «anteriores», filtro por tipo.
// ¿Para qué? Si esta regla se rompe, un aviso urgente queda enterrado. Son los mismos casos de la web
//           (fe/src/__tests__/lib/organizarComunicados.test.ts): la app y la web deben ordenar igual.
// ¿Impacto? Son funciones puras; la fecha de «ahora» se fija para que la prueba no dependa del día en que corre.
const AHORA = new Date("2026-10-30T12:00:00Z");
const haceDias = (dias: number) =>
  new Date(AHORA.getTime() - dias * 24 * 60 * 60 * 1000).toISOString();

function comunicado(id: string, tipo: TipoComunicado, dias: number): Comunicado {
  return {
    id_comunicado: id,
    id_conjunto_residencial: "c1",
    nombre_conjunto: "Conjunto",
    destinatarios: "AMBOS",
    tipo,
    texto: `Texto ${id}`,
    url_adjunto: null,
    fecha_evento: null,
    fecha_expiracion: "2099-12-31T00:00:00Z",
    created_at: haceDias(dias),
    editado: false,
  };
}

const ids = (lista: Comunicado[]) => lista.map((c) => c.id_comunicado);

describe("organizarComunicados", () => {
  it("fija los urgentes arriba aunque sean más viejos que otros avisos", () => {
    const r = organizarComunicados(
      [comunicado("info", "INFORMATIVO", 1), comunicado("urgente", "URGENTE", 5)],
      null,
      AHORA,
    );

    expect(ids(r.fijados)).toEqual(["urgente"]);
    expect(ids(r.estaSemana)).toEqual(["info"]);
  });

  it(`fija como máximo ${MAXIMO_URGENTES_FIJADOS} urgentes; los demás siguen en la lista por fecha`, () => {
    const urgentes = ["a", "b", "c", "d"].map((id, i) => comunicado(id, "URGENTE", i + 1));

    const r = organizarComunicados(urgentes, null, AHORA);

    expect(ids(r.fijados)).toEqual(["a", "b", "c"]);
    expect(ids(r.estaSemana)).toEqual(["d"]);
  });

  it("separa «esta semana» (últimos 7 días) de «anteriores» y ordena del más nuevo al más viejo", () => {
    const r = organizarComunicados(
      [
        comunicado("viejo", "RECICLAJE", 20),
        comunicado("nuevo", "RECICLAJE", 1),
        comunicado("medio", "RECICLAJE", 6),
      ],
      null,
      AHORA,
    );

    expect(ids(r.estaSemana)).toEqual(["nuevo", "medio"]);
    expect(ids(r.anteriores)).toEqual(["viejo"]);
  });

  it("el filtro por tipo se aplica a todo, también a los urgentes fijados", () => {
    const todos = [
      comunicado("u", "URGENTE", 1),
      comunicado("r", "RECICLAJE", 2),
      comunicado("m", "MANTENIMIENTO", 3),
    ];

    const reciclaje = organizarComunicados(todos, "RECICLAJE", AHORA);
    expect(reciclaje.fijados).toEqual([]);
    expect(ids(reciclaje.estaSemana)).toEqual(["r"]);

    const urgente = organizarComunicados(todos, "URGENTE", AHORA);
    expect(ids(urgente.fijados)).toEqual(["u"]);
    expect(urgente.estaSemana).toEqual([]);
  });

  it("no modifica la lista original", () => {
    const original = [comunicado("a", "INFORMATIVO", 10), comunicado("b", "INFORMATIVO", 1)];

    organizarComunicados(original, null, AHORA);

    expect(ids(original)).toEqual(["a", "b"]);
  });

  it("sin comunicados devuelve las tres listas vacías", () => {
    expect(organizarComunicados([], null, AHORA)).toEqual({
      fijados: [],
      estaSemana: [],
      anteriores: [],
    });
  });
});
