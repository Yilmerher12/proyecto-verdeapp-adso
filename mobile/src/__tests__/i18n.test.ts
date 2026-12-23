import { getLocales } from "expo-localization";

import i18n from "@/i18n";
import { idiomaDelTelefono } from "@/i18n/idioma";
import en from "@/i18n/locales/en.json";
import es from "@/i18n/locales/es.json";

// ¿Qué? Pruebas del idioma de la app: cómo se elige según el teléfono y que los dos idiomas estén completos.
// ¿Para qué? Si alguien rompe la elección del idioma o deja un texto sin traducir, el CI lo avisa.
// ¿Impacto? getLocales (la pregunta al teléfono) se reemplaza por una función de prueba que
//           cada caso configura con el idioma que quiere simular. Empieza en español porque
//           @/i18n pregunta el idioma una vez al importarse, antes de que corra cualquier caso.
jest.mock("expo-localization", () => ({
  getLocales: jest.fn(() => [{ languageCode: "es" }]),
}));

const localesDelTelefono = jest.mocked(getLocales);

function telefonoEn(languageCode: string | null) {
  localesDelTelefono.mockReturnValue([{ languageCode } as ReturnType<typeof getLocales>[number]]);
}

// ¿Qué? Convierte un objeto de textos anidado en una lista de claves ("common.save", "auth.login.title").
function claves(textos: object, prefijo = ""): string[] {
  return Object.entries(textos).flatMap(([clave, valor]) =>
    typeof valor === "object" && valor !== null
      ? claves(valor, `${prefijo}${clave}.`)
      : [`${prefijo}${clave}`],
  );
}

describe("idiomaDelTelefono", () => {
  it("usa español cuando el teléfono está en español", () => {
    telefonoEn("es");
    expect(idiomaDelTelefono()).toBe("es");
  });

  it("usa inglés cuando el teléfono está en inglés", () => {
    telefonoEn("en");
    expect(idiomaDelTelefono()).toBe("en");
  });

  it("usa español cuando el teléfono está en un idioma que la app no soporta", () => {
    telefonoEn("fr");
    expect(idiomaDelTelefono()).toBe("es");
  });

  it("usa español cuando el teléfono no informa el idioma", () => {
    telefonoEn(null);
    expect(idiomaDelTelefono()).toBe("es");
  });
});

describe("traducciones", () => {
  afterEach(async () => {
    await i18n.changeLanguage("es");
  });

  it("el mismo texto cambia al cambiar de idioma", async () => {
    await i18n.changeLanguage("es");
    expect(i18n.t("common.save")).toBe("Guardar");

    await i18n.changeLanguage("en");
    expect(i18n.t("common.save")).toBe("Save");
  });

  it("español e inglés tienen exactamente las mismas claves", () => {
    expect(claves(en).sort()).toEqual(claves(es).sort());
  });

  // ¿Qué? En inglés, un conjunto residencial siempre es «building» (como en la web); no «property» ni «housing complex».
  // ¿Para qué? Evita que cada pantalla invente su propia palabra. «Horizontal Property» es un término legal y se permite.
  it("en inglés el conjunto residencial siempre se llama «building»", () => {
    const sueltos = claves(en)
      .map((clave) => [clave, i18n.t(clave, { lng: "en" })] as const)
      .filter(([, texto]) =>
        /propert|housing complex/i.test(texto.replace(/Horizontal Property/g, "")),
      );
    expect(sueltos).toEqual([]);
  });

  // ¿Qué? En inglés, una localidad de Bogotá siempre es «district». Antes un mismo selector decía «All districts» en una
  //       pantalla y «All localities» en otra.
  it("en inglés la localidad siempre se llama «district»", () => {
    const sueltos = claves(en)
      .map((clave) => [clave, i18n.t(clave, { lng: "en" })] as const)
      .filter(([, texto]) => /localit/i.test(texto));
    expect(sueltos).toEqual([]);
  });

  it("ningún texto está vacío", () => {
    const vacios = [...claves(es), ...claves(en)].filter((clave) => i18n.t(clave).trim() === "");
    expect(vacios).toEqual([]);
  });
});
