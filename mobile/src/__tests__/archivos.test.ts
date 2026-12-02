import { urlDeArchivo } from "@/api/archivos";

// ¿Qué? Pruebas de la dirección completa de los archivos subidos (fotos de perfil, puntos de acopio...).
// ¿Para qué? Es la barrera contra rutas con trucos: si alguien guarda "@sitio-malo.com/login" o una ruta
//           con ".." en la base de datos, la app no debe armar una dirección con eso.
// ¿Impacto? Sin EXPO_PUBLIC_API_URL, la dirección del backend es http://localhost:8000.
describe("urlDeArchivo", () => {
  it("completa una ruta de /uploads con la dirección del backend", () => {
    expect(urlDeArchivo("/uploads/adjuntos/0151aba1-5d34-4dc4-b4a8-9ddc188b767b.jpg")).toBe(
      "http://localhost:8000/uploads/adjuntos/0151aba1-5d34-4dc4-b4a8-9ddc188b767b.jpg",
    );
  });

  it("deja igual un enlace https://", () => {
    expect(urlDeArchivo("https://ejemplo.com/foto.png")).toBe("https://ejemplo.com/foto.png");
  });

  it("acepta %2f dentro de un enlace https:// (es normal en enlaces externos)", () => {
    expect(urlDeArchivo("https://ejemplo.com/a%2fb.png")).toBe("https://ejemplo.com/a%2fb.png");
  });

  it.each([
    ["una dirección que se parece a un sitio ajeno", "@sitio-malo.com/login"],
    ["una ruta con ..", "/uploads/../api/v1/users/me"],
    ["una ruta con .. codificado (%2e)", "/uploads/%2e%2e/api/v1/users/me"],
    ["una ruta con / codificada (%2F)", "/uploads/adjuntos%2F..%2Fsecreto.jpg"],
    ["http:// sin cifrado", "http://ejemplo.com/foto.png"],
    ["una ruta fuera de /uploads", "/api/v1/users/me"],
    ["un enlace // sin esquema", "//sitio-malo.com/foto.png"],
    ["un texto cualquiera", "foto.png"],
  ])("rechaza %s", (_descripcion, ruta) => {
    expect(urlDeArchivo(ruta)).toBeNull();
  });

  it.each([null, undefined, ""])("devuelve null cuando no hay ruta (%p)", (ruta) => {
    expect(urlDeArchivo(ruta)).toBeNull();
  });

  it("ignora la barra del final de la dirección del backend", () => {
    // ¿Qué? La dirección se lee una sola vez, al cargar el módulo: por eso se carga una copia nueva
    //       (isolateModules) después de cambiar la variable.
    const anterior = process.env.EXPO_PUBLIC_API_URL;
    process.env.EXPO_PUBLIC_API_URL = "http://192.168.20.22:8000/";
    try {
      jest.isolateModules(() => {
        const { urlDeArchivo: recargada } =
          jest.requireActual<typeof import("@/api/archivos")>("@/api/archivos");
        expect(recargada("/uploads/perfiles/a.jpg")).toBe(
          "http://192.168.20.22:8000/uploads/perfiles/a.jpg",
        );
      });
    } finally {
      if (anterior === undefined) delete process.env.EXPO_PUBLIC_API_URL;
      else process.env.EXPO_PUBLIC_API_URL = anterior;
    }
  });
});
