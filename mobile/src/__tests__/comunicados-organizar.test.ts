import { ordenarComunicados, type Comunicado, type TipoComunicado } from "@/comunicados/organizar";

// ¿Qué? Pruebas de cómo se organiza el feed de comunicados: los urgentes primero y el filtro por
//       tipo.
// ¿Para qué? Si esta regla se rompe, un aviso urgente queda enterrado. La web agrupa distinto (issue #907).
// ¿Impacto? Son funciones puras; las fechas salen de un «ahora» fijo.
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

describe("ordenarComunicados", () => {
  it("pone todos los urgentes primero, sin tope, y cada parte del más nuevo al más viejo", () => {
    const urgentes = ["a", "b", "c", "d"].map((id, i) => comunicado(id, "URGENTE", i + 5));
    const original = [
      comunicado("viejo", "RECICLAJE", 20),
      comunicado("nuevo", "INFORMATIVO", 1),
      ...urgentes,
    ];

    expect(ids(ordenarComunicados(original))).toEqual(["a", "b", "c", "d", "nuevo", "viejo"]);
    expect(ids(original)[0]).toBe("viejo");
  });

  it("con un tipo deja solo ese tipo", () => {
    const todos = [comunicado("u", "URGENTE", 1), comunicado("r", "RECICLAJE", 2)];

    expect(ids(ordenarComunicados(todos, "RECICLAJE"))).toEqual(["r"]);
    expect(ids(ordenarComunicados(todos, "URGENTE"))).toEqual(["u"]);
  });
});
