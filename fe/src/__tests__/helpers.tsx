/**
 * Archivo: __tests__/helpers.tsx
 * Descripción: Utilidades compartidas para tests — wrappers de renderizado con providers.
 * ¿Para qué? Proveer AuthContext y Router a los componentes bajo test.
 * ¿Impacto? Sin estos helpers, cada test tendría que configurar providers manualmente,
 * causando duplicación y posibles inconsistencias.
 */

import { render, type RenderOptions } from "@testing-library/react";
import { vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "@/context/authContextDef";
import type { AuthContextType, PerfilResponse } from "@/types/auth";
import type { ReactNode } from "react";

// ¿Qué? Usuario fake para tests que necesitan sesión activa.
// ¿Para qué? Simular un usuario autenticado sin llamar al backend.
// ¿Impacto? Trae los 15 campos de PerfilResponse (lo que devuelve GET /users/me, tipo generado de
//           be/openapi.json): si el backend agrega o quita un campo, `pnpm typecheck` falla aquí.
export const mockUser: PerfilResponse = {
  id: "00000000-0000-7000-8000-000000000001",
  email: "test@example.com",
  first_name: "Test",
  last_name: "User",
  role_id: 2, // Rol de residente por defecto para las pruebas
  locale: "es",
  numero_telefonico: "3001234567",
  nombre_conjunto: null,
  torre: null,
  apto: null,
  asociacion: null,
  nombre_localidad: null,
  conjuntos_administrados: null,
  mostrar_contacto_directorio: true,
  foto_perfil_url: null,
};

// ¿Qué? Valor por defecto del AuthContext para tests.
// ¿Para qué? Proveer un contexto de auth controlado por cada test.
export const defaultAuthContext: AuthContextType = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  changePassword: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
};

/**
 * ¿Qué? Opciones de renderizado personalizadas para tests.
 * ¿Para qué? Permitir inyectar un AuthContext custom y una ruta inicial.
 */
interface CustomRenderOptions extends Omit<RenderOptions, "wrapper"> {
  authContext?: Partial<AuthContextType>;
  initialRoute?: string;
}

/**
 * ¿Qué? Función de render personalizada que envuelve el componente con providers.
 * ¿Para qué? Simplificar los tests — no es necesario repetir AuthContext.Provider + MemoryRouter.
 */
export function renderWithProviders(
  ui: ReactNode,
  { authContext = {}, initialRoute = "/", ...options }: CustomRenderOptions = {},
) {
  const value: AuthContextType = { ...defaultAuthContext, ...authContext };

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initialRoute]}>
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
      </MemoryRouter>
    );
  }

  return {
    ...render(ui, { wrapper: Wrapper, ...options }),
    authContext: value,
  };
}

// ¿Qué? Simula cuánto ocupan las pestañas del SelectorConjunto y cuánto espacio tiene: con `caben` verdadero hay de sobra; con
//       falso las pestañas necesitan 900 px y el contenedor solo tiene 500.
// ¿Para qué? jsdom no calcula anchos (todo mide 0, y 0 cabe en 0, así que siempre salen pestañas). El componente decide entre
//           pestañas y selector comparando esas dos medidas.
// ¿Impacto? Usa `vi.spyOn`: quien lo llame debe restaurarlo con `vi.restoreAllMocks()` en un `afterEach`.
export function simularAnchoSelectorConjunto(caben: boolean) {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.dataset.selectorConjunto === "medida" ? (caben ? 100 : 900) : 0;
  });
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) {
    return (this as HTMLElement).dataset?.selectorConjunto === "raiz" ? 500 : 0;
  });
}
