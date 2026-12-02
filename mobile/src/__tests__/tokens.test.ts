import * as SecureStore from "expo-secure-store";

import { borrarTokens, guardarTokens, leerTokens } from "@/auth/tokens";

// ¿Qué? Pruebas de dónde y cómo se guardan los tokens de sesión.
// ¿Para qué? Que nadie guarde los tokens en otro lugar por error: tienen que ir al almacén seguro
//           (expo-secure-store), y solo hay sesión si están los dos.
// ¿Impacto? El almacén seguro es el falso de mobile/__mocks__/expo-secure-store.ts.
describe("tokens de sesión", () => {
  beforeEach(async () => {
    await borrarTokens();
    jest.clearAllMocks();
  });

  it("devuelve null cuando no hay nada guardado", async () => {
    expect(await leerTokens()).toBeNull();
  });

  it("guarda los dos tokens en el almacén seguro y los lee de vuelta", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });

    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(2);
    expect(await leerTokens()).toEqual({
      access_token: "acceso-1",
      refresh_token: "renovacion-1",
    });
  });

  it("borrar deja la app sin sesión", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });

    await borrarTokens();

    expect(await leerTokens()).toBeNull();
  });

  it("sin uno de los dos tokens no hay sesión", async () => {
    await SecureStore.setItemAsync("verdeapp.access_token", "acceso-1");

    expect(await leerTokens()).toBeNull();
  });
});
