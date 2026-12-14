import {
  estaVencido,
  expiracionComoInstante,
  expiracionSugerida,
  fechaASelector,
  fechaDeSelector,
  fechaUTCDeIso,
  motivoFecha,
  rangoFechas,
} from "@/comunicados/reglas";

// ¿Qué? Pruebas de las reglas de fechas y expiración de los comunicados.
// ¿Para qué? Un día de más o de menos en la fecha del evento o en la expiración cambia cuándo ven (o dejan de ver) el comunicado los
//           residentes; son cálculos que el formulario no puede equivocar.
// ¿Impacto? Se fija un «ahora» para que no dependan del día en que se corren.
const AHORA = Date.UTC(2026, 11, 6, 15, 0, 0); // 6 de diciembre de 2026, 15:00 UTC

describe("fechaDeSelector y fechaASelector", () => {
  it("escribe el día elegido sin pasar por UTC", () => {
    // 6 dic, 9 de la noche en la hora local: con `toISOString()` en Bogotá saldría 7 dic.
    expect(fechaDeSelector(new Date(2026, 11, 6, 21, 0))).toBe("2026-12-06");
    expect(fechaDeSelector(new Date(2026, 0, 5, 0, 5))).toBe("2026-01-05");
  });

  it("ida y vuelta devuelve el mismo día", () => {
    expect(fechaDeSelector(fechaASelector("2026-12-06"))).toBe("2026-12-06");
    expect(fechaASelector("2026-03-01").getHours()).toBe(12);
  });
});

describe("fechaUTCDeIso", () => {
  it("toma el día en UTC de un instante del backend", () => {
    expect(fechaUTCDeIso("2026-12-07T23:59:59Z")).toBe("2026-12-07");
    expect(fechaUTCDeIso("2026-12-07T23:59:59+00:00")).toBe("2026-12-07");
  });
});

describe("rangoFechas y motivoFecha", () => {
  it("va de hoy a 365 días adelante, en UTC", () => {
    expect(rangoFechas(AHORA)).toEqual({ min: "2026-12-06", max: "2027-12-06" });
  });

  it("vacía sirve, hoy sirve, ayer no, y pasado el tope tampoco", () => {
    expect(motivoFecha("", AHORA)).toBeNull();
    expect(motivoFecha("2026-12-06", AHORA)).toBeNull();
    expect(motivoFecha("2027-12-06", AHORA)).toBeNull();
    expect(motivoFecha("2026-12-05", AHORA)).toBe("datePast");
    expect(motivoFecha("2027-12-07", AHORA)).toBe("dateTooFar");
  });
});

describe("expiracionSugerida", () => {
  it.each([
    ["INFORMATIVO", "2027-01-05"], // +30 días
    ["URGENTE", "2026-12-08"], // +48 horas
    ["MANTENIMIENTO", "2026-12-13"], // +7 días
    ["RECICLAJE", "2026-12-20"], // +14 días
  ] as const)("%s expira el %s", (tipo, esperada) => {
    expect(expiracionSugerida(tipo, "", AHORA)).toBe(esperada);
  });

  it("Convocatoria expira el día siguiente al evento, y sin evento no hay sugerida", () => {
    expect(expiracionSugerida("CONVOCATORIA", "2026-12-12", AHORA)).toBe("2026-12-13");
    expect(expiracionSugerida("CONVOCATORIA", "2026-12-31", AHORA)).toBe("2027-01-01");
    expect(expiracionSugerida("CONVOCATORIA", "", AHORA)).toBeNull();
  });
});

describe("expiracionComoInstante y estaVencido", () => {
  it("manda el final del día elegido, o nada", () => {
    expect(expiracionComoInstante("2026-12-10")).toBe("2026-12-10T23:59:59");
    expect(expiracionComoInstante("")).toBeNull();
  });

  it("un comunicado vence cuando su expiración ya pasó", () => {
    expect(estaVencido("2026-12-05T23:59:59Z", AHORA)).toBe(true);
    expect(estaVencido("2026-12-07T23:59:59Z", AHORA)).toBe(false);
  });
});
