import { describe, expect, it } from "vitest";

import { separarCuerpo, unirCuerpo, tarjetaVacia } from "@/lib/leccionFormulario";

describe("leccionFormulario", () => {
  it("una tarjeta con dos párrafos, imagen y lista vuelve igual", () => {
    const tarjeta = {
      ...tarjetaVacia(),
      titulo: "Qué va",
      texto: "Primero.\n\n- papel\n- vidrio",
      imagen: "/uploads/adjuntos/a.png",
    };

    const de = separarCuerpo(unirCuerpo("De qué trata.", [tarjeta], "Decreto 596"));

    expect(de.introduccion).toBe("De qué trata.");
    expect(de.fuente).toBe("Decreto 596");
    expect(de.tarjetas).toHaveLength(1);
    expect(de.tarjetas[0]).toMatchObject({
      titulo: tarjeta.titulo,
      texto: tarjeta.texto,
      imagen: tarjeta.imagen,
    });
  });

  it("una lección anterior no pierde introducción, secciones ni fuente", () => {
    const vieja =
      "Intro.\n\n**Bolsa blanca:** limpio.\n\nBolsa negra: resto.\n\nFuente: Resolución 2184.";

    const de = separarCuerpo(vieja);
    const otraVez = separarCuerpo(unirCuerpo(de.introduccion, de.tarjetas, de.fuente));

    expect(otraVez.introduccion).toBe("Intro.");
    expect(otraVez.tarjetas.map((t) => [t.titulo, t.texto])).toEqual([
      ["Bolsa blanca", "limpio."],
      ["Bolsa negra", "resto."],
    ]);
    expect(otraVez.fuente).toBe("Resolución 2184.");
  });
});
