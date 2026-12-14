import { nombreArchivoDesempeno, slugDeNombre } from "@/api/descargas";
import {
  hoyEnBogota,
  mimeDelFormato,
  nombreArchivoHistorialAgenda,
  rangoDelPeriodo,
  rangoPersonalizadoValido,
} from "@/agenda/reglas";

// ¿Qué? Pruebas de las reglas de la agenda: los períodos de la descarga con la fecha de Bogotá, el rango personalizado y los nombres
//       de archivo.
// ¿Para qué? Un «Este mes» que cambia de mes un día antes, o un archivo con tildes en el nombre, ensucian el acta que anexa el comité.
// ¿Impacto? Son funciones puras: se prueban sin pantalla ni backend.
describe("hoyEnBogota", () => {
  it("usa la fecha de Bogotá y no la de UTC (9 de la noche en Bogotá ya es mañana en UTC)", () => {
    expect(hoyEnBogota(new Date("2026-12-31T02:30:00Z"))).toBe("2026-12-30");
    expect(hoyEnBogota(new Date("2026-12-31T05:00:00Z"))).toBe("2026-12-31");
  });
});

describe("rangoDelPeriodo", () => {
  const vacio = { desde: "", hasta: "" };

  it("«Todo» no tiene límites", () => {
    expect(rangoDelPeriodo("TODO", vacio, "2026-12-13")).toEqual({ desde: "", hasta: "" });
  });

  it("«Este mes» va del primero al último día del mes de hoy", () => {
    expect(rangoDelPeriodo("ESTE_MES", vacio, "2026-12-13")).toEqual({
      desde: "2026-12-01",
      hasta: "2026-12-31",
    });
    expect(rangoDelPeriodo("ESTE_MES", vacio, "2026-02-10")).toEqual({
      desde: "2026-02-01",
      hasta: "2026-02-28",
    });
  });

  it("«Mes pasado» cruza el año en enero y respeta los bisiestos", () => {
    expect(rangoDelPeriodo("MES_PASADO", vacio, "2026-01-05")).toEqual({
      desde: "2025-12-01",
      hasta: "2025-12-31",
    });
    expect(rangoDelPeriodo("MES_PASADO", vacio, "2028-03-05")).toEqual({
      desde: "2028-02-01",
      hasta: "2028-02-29",
    });
  });

  it("«Personalizado» devuelve lo elegido", () => {
    const elegido = { desde: "2026-11-02", hasta: "2026-11-20" };
    expect(rangoDelPeriodo("PERSONALIZADO", elegido, "2026-12-13")).toBe(elegido);
  });
});

describe("rangoPersonalizadoValido", () => {
  it("pide las dos fechas y que «Hasta» no sea anterior a «Desde»", () => {
    expect(rangoPersonalizadoValido({ desde: "", hasta: "2026-12-01" })).toBe(false);
    expect(rangoPersonalizadoValido({ desde: "2026-12-01", hasta: "" })).toBe(false);
    expect(rangoPersonalizadoValido({ desde: "2026-12-02", hasta: "2026-12-01" })).toBe(false);
    expect(rangoPersonalizadoValido({ desde: "2026-12-01", hasta: "2026-12-01" })).toBe(true);
    expect(rangoPersonalizadoValido({ desde: "2026-11-30", hasta: "2026-12-01" })).toBe(true);
  });
});

describe("nombres de archivo", () => {
  it("slugDeNombre quita tildes, símbolos y espacios; sin letras devuelve «conjunto»", () => {
    expect(slugDeNombre("Altos de Usaquén #2")).toBe("altos-de-usaquen-2");
    expect(slugDeNombre("***")).toBe("conjunto");
  });

  it("el historial lleva el conjunto, el rango y el formato", () => {
    expect(nombreArchivoHistorialAgenda("Torres del Sol", "2026-12-01", "2026-12-31", "pdf")).toBe(
      "historial-agenda-torres-del-sol-2026-12-01_2026-12-31.pdf",
    );
  });

  it("sin límites usa «inicio» y «hoy»", () => {
    expect(nombreArchivoHistorialAgenda("Villa Verde", "", "", "csv")).toBe(
      "historial-agenda-villa-verde-inicio_hoy.csv",
    );
  });

  it("el de desempeño sigue igual después de compartir el slug", () => {
    expect(nombreArchivoDesempeno("Altos de Usaquén #2", 4, new Date("2026-12-13T10:00:00Z"))).toBe(
      "desempeno-altos-de-usaquen-2-4semanas-2026-12-13.pdf",
    );
  });

  it("el tipo de archivo de cada formato", () => {
    expect(mimeDelFormato("csv")).toBe("text/csv");
    expect(mimeDelFormato("pdf")).toBe("application/pdf");
  });
});
