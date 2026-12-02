// ¿Qué? Versión falsa de expo-secure-store para las pruebas: guarda en un Map en memoria.
// ¿Para qué? El almacén seguro real es del teléfono (Keystore de Android y Keychain de iPhone) y no existe
//           dentro de Jest. Jest usa este archivo solo, sin jest.mock, porque está en __mocks__ junto a
//           node_modules.
// ¿Impacto? Cada archivo de pruebas empieza con el Map vacío; dentro de un archivo, hay que borrar lo
//           guardado entre pruebas (borrarTokens en beforeEach).
const almacen = new Map<string, string>();

export const getItemAsync = jest.fn(async (clave: string) => almacen.get(clave) ?? null);

export const setItemAsync = jest.fn(async (clave: string, valor: string) => {
  almacen.set(clave, valor);
});

export const deleteItemAsync = jest.fn(async (clave: string) => {
  almacen.delete(clave);
});
