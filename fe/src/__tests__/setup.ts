/**
 * Archivo: __tests__/setup.ts
 * Descripción: Configuración global de los tests — se ejecuta antes de cada archivo de test.
 * ¿Para qué? Importar matchers de jest-dom y configurar el entorno DOM simulado.
 * ¿Impacto? Sin este setup, los matchers como toBeInTheDocument() no estarían disponibles
 *           y los tests no podrían interactuar con el DOM.
 */

import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import React from "react";
import { afterEach, vi } from "vitest";
import esTranslations from "@/locales/es/translation.json";

// ¿Qué? Resuelve una clave de traducción anidada en el objeto JSON de español.
// ¿Para qué? El mock de t() necesita devolver el texto real (no la clave) para que
//            los tests puedan buscar elementos por texto visible ("Iniciar sesión", etc.).
// ¿Impacto? Si el mock devuelve la clave, todos los getByText/getByLabelText fallan.
function resolveKey(
  obj: Record<string, unknown>,
  key: string,
  opts?: Record<string, unknown>,
): string {
  // ¿Qué? Con opts.count, la clave real lleva sufijo de plural ("total_one" / "total_other"),
  //       como resuelve i18next en español: 1 → _one, cualquier otro número → _other.
  // ¿Para qué? Poder probar textos como "3 puntos" / "1 punto" sin i18next real.
  const ultima = typeof opts?.count === "number" ? `_${opts.count === 1 ? "one" : "other"}` : "";
  const parts = key.split(".");
  let current: unknown = obj;
  for (const [i, part] of parts.entries()) {
    if (typeof current !== "object" || current === null) return key;
    const hijos = current as Record<string, unknown>;
    const sufijado = i === parts.length - 1 ? hijos[part + ultima] : undefined;
    current = typeof hijos[part] === "string" ? hijos[part] : (sufijado ?? hijos[part]);
  }
  if (typeof current !== "string") return key;
  // ¿Qué? Sustituir interpolaciones como {{name}} con los valores de opts.
  // ¿Para qué? Tests que verifican "Bienvenido, Test" necesitan la interpolación resuelta.
  if (opts) {
    return Object.entries(opts).reduce(
      (acc, [k, v]) => acc.replace(new RegExp(`\\{\\{${k}\\}\\}`, "g"), String(v)),
      current,
    );
  }
  return current;
}

// ¿Qué? Mock global de react-i18next para todos los tests.
// ¿Para qué? Los componentes usan useTranslation() y t() — sin mock causarían error en jsdom.
// ¿Impacto? El mock resuelve las claves a texto en español real, manteniendo
//           la legibilidad de los tests (los assertions buscan texto real visible).
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      resolveKey(esTranslations as Record<string, unknown>, key, opts),
    i18n: {
      changeLanguage: vi.fn().mockResolvedValue(undefined),
      language: "es",
    },
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
  Trans: ({ children }: { children: React.ReactNode }) => children,
}));

// ¿Qué? El navegador de las pruebas habla español.
// ¿Para qué? AuthContext importa i18n.ts, que arranca el detector de idioma; jsdom dice "en-US" y el idioma global de i18next
//           quedaba en inglés aunque el mock de arriba diga "es". Las fechas escritas (lib/dateFormat.ts) leen ese idioma global:
//           con el mismo idioma en los dos lados, las pruebas dan lo mismo en cualquier computador.
// ¿Impacto? Una prueba que necesite otro idioma lo cambia con i18n.changeLanguage o pasa el idioma a la función.
Object.defineProperty(window.navigator, "language", { value: "es-CO", configurable: true });
Object.defineProperty(window.navigator, "languages", {
  value: ["es-CO", "es"],
  configurable: true,
});

// ¿Qué? Limpia el DOM después de cada test.
// ¿Para qué? Evitar que el estado de un test interfiera con el siguiente.
// ¿Impacto? Sin cleanup, elementos renderizados en un test quedarían en el DOM del siguiente.
afterEach(() => {
  cleanup();
});

// ¿Qué? Mock de matchMedia — no disponible en jsdom.
// ¿Para qué? ThemeToggle usa window.matchMedia para detectar prefers-color-scheme.
// ¿Impacto? Sin este mock, los tests que usen ThemeToggle lanzarían "matchMedia is not a function".
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// ¿Qué? Mock de ResizeObserver — no disponible en jsdom.
// ¿Para qué? El Combobox de Headless UI (ConjuntoCombobox/ConjuntoComboboxMultiple)
//           lo usa internamente para posicionar el menú de opciones flotante.
// ¿Impacto? Sin este mock, cualquier test que abra un Combobox lanza
//           "ResizeObserver is not defined" al montarlo.
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.defineProperty(window, "ResizeObserver", {
  writable: true,
  value: ResizeObserverMock,
});

// ¿Qué? ResponsiveContainer de recharts con un tamaño fijo (640 x 300).
// ¿Para qué? Mide su contenedor y en jsdom mide 0, así que la gráfica de
//           desempeño semanal no dibujaría nada (la usan la página del Admin de
//           Conjunto y el panel del Residente). El resto de recharts es el real.
// ¿Impacto? Sin este mock, las pruebas que buscan las barras de la gráfica no
//           las encuentran.
vi.mock("recharts", async (importOriginal) => {
  const original = await importOriginal<typeof import("recharts")>();
  return {
    ...original,
    ResponsiveContainer: ({
      children,
    }: {
      children: React.ReactElement<{ width?: number; height?: number }>;
    }) => React.cloneElement(children, { width: 640, height: 300 }),
  };
});

// ¿Qué? Limpieza de sessionStorage y localStorage después de cada test.
// ¿Para qué? La marca de sesión (lib/sesionActiva.ts) vive en localStorage y
//           el aviso de sesión vencida en sessionStorage.
// ¿Impacto? jsdom implementa los dos, pero sin limpiarlos un test le dejaría
//           una sesión "iniciada" al siguiente.
afterEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});
