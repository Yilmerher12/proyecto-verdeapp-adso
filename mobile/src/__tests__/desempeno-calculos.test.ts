import { Colors } from "@/constants/theme";
import {
  CAMPOS_POR_NIVEL,
  lunesInicial,
  rangoSemana,
  rankingTemas,
  regularOMalo,
  temaAReforzar,
  totalBuenas,
  totalSemana,
  totalTema,
  type DesempenoConjunto,
  type SemanaDesempeno,
  type TemaDesempeno,
} from "@/desempeno/calculos";
import { domingoDeLunesUTC, formatearDiaMes } from "@/fechas/formato";

// ¿Qué? Pruebas de los cálculos del desempeño y de los colores de nivel.
// ¿Para qué? Que la app cuente igual que la web (ranking, tema a reforzar, semana inicial) y que el número dentro de cada
//           tramo se pueda leer sobre su color en claro y oscuro.
// ¿Impacto? Son funciones puras: no necesitan pantalla ni backend.
const semana = (lunes: string, bueno = 0, regular = 0, malo = 0): SemanaDesempeno => ({
  lunes,
  bueno,
  regular,
  malo,
});
const tema = (nombre: string, bueno = 0, regular = 0, malo = 0): TemaDesempeno => ({
  tema: nombre,
  bueno,
  regular,
  malo,
});

describe("totales", () => {
  it("suma los tres niveles de una semana y de un tema", () => {
    expect(totalSemana(semana("2026-12-07", 3, 2, 1))).toBe(6);
    expect(totalTema(tema("Papel", 4, 1, 2))).toBe(7);
    expect(regularOMalo(tema("Papel", 4, 1, 2))).toBe(3);
  });

  it("cuenta las auditorías Bueno de todas las semanas", () => {
    const desempeno = {
      id_conjunto_residencial: "c-1",
      total: 8,
      semanas: [semana("2026-11-30", 2, 1, 0), semana("2026-12-07", 3, 1, 1)],
      temas: [],
    } satisfies DesempenoConjunto;

    expect(totalBuenas(desempeno)).toBe(5);
  });

  it("apila los niveles en el orden Bueno, Regular, Malo", () => {
    expect(CAMPOS_POR_NIVEL.map((c) => c.campo)).toEqual(["bueno", "regular", "malo"]);
  });
});

describe("ranking de temas", () => {
  it("pone arriba el que más Regular o Malo tiene, y desempata por total y por nombre", () => {
    const orden = rankingTemas([
      tema("Vidrio", 5, 0, 0),
      tema("Papel", 1, 2, 1),
      tema("Plástico", 4, 3, 0),
      tema("Cartón", 0, 3, 0),
    ]).map((t) => t.tema);

    expect(orden).toEqual(["Plástico", "Papel", "Cartón", "Vidrio"]);
  });

  it("no cambia la lista que recibe", () => {
    const original = [tema("B", 0, 1, 0), tema("A", 0, 2, 0)];
    rankingTemas(original);
    expect(original.map((t) => t.tema)).toEqual(["B", "A"]);
  });

  it("el tema a reforzar es el primero, solo si tiene Regular o Malo", () => {
    expect(temaAReforzar([tema("Papel", 2, 1, 0), tema("Vidrio", 5, 0, 0)])?.tema).toBe("Papel");
    expect(temaAReforzar([tema("Vidrio", 5, 0, 0)])).toBeNull();
    expect(temaAReforzar([])).toBeNull();
  });
});

describe("semana inicial", () => {
  it("es la más reciente con auditorías", () => {
    const semanas = [semana("2026-11-23", 2), semana("2026-11-30", 1), semana("2026-12-07")];
    expect(lunesInicial(semanas)).toBe("2026-11-30");
  });

  it("sin auditorías es la última semana (la en curso)", () => {
    expect(lunesInicial([semana("2026-11-30"), semana("2026-12-07")])).toBe("2026-12-07");
  });

  it("sin semanas no hay lunes", () => {
    expect(lunesInicial([])).toBeNull();
  });
});

describe("fechas de una semana", () => {
  it("el domingo es seis días después del lunes", () => {
    expect(domingoDeLunesUTC("2026-12-07").toISOString().slice(0, 10)).toBe("2026-12-13");
    expect(domingoDeLunesUTC("2026-12-28").toISOString().slice(0, 10)).toBe("2027-01-03");
  });

  it("escribe día y mes corto en el idioma pedido, sin correrse de día", () => {
    expect(formatearDiaMes("2026-12-07", "es")).toMatch(/7 de dic/);
    expect(formatearDiaMes("2026-12-07", "en")).toBe("Dec 7");
  });

  it("el rango de una semana va de lunes a domingo, también al cambiar de mes", () => {
    expect(rangoSemana("2026-11-30", "es")).toEqual({
      desde: formatearDiaMes("2026-11-30", "es"),
      hasta: formatearDiaMes("2026-12-06", "es"),
    });
  });
});

// ¿Qué? Contraste entre dos colores (fórmula de WCAG): 4,5 o más para texto, 3 o más para gráficos.
function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contraste = (a: string, b: string) => {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
};

describe("colores de nivel", () => {
  it.each(["light", "dark"] as const)(
    "en modo %s el número se lee sobre cada tramo y el tramo se ve sobre la tarjeta",
    (modo) => {
      const c = Colors[modo];
      for (const [tramo, numero] of [
        [c.nivelBueno, c.onNivelBueno],
        [c.nivelRegular, c.onNivelRegular],
        [c.nivelMalo, c.onNivelMalo],
      ]) {
        expect(contraste(tramo, numero)).toBeGreaterThanOrEqual(4.5);
      }
      if (modo === "dark") {
        for (const tramo of [c.nivelBueno, c.nivelRegular, c.nivelMalo]) {
          expect(contraste(tramo, c.card)).toBeGreaterThanOrEqual(3);
        }
      }
    },
  );
});
