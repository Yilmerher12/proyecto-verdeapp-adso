import type { Perfil } from "@/auth/SesionProvider";

// ¿Qué? Un perfil de Residente completo, con los 15 campos que devuelve GET /users/me, para las pruebas.
// ¿Para qué? Antes cada prueba armaba el perfil a mano con 4 o 5 campos. Como el tipo `Perfil` sale ahora de
//           be/openapi.json, este objeto tiene que traer todos: si el backend agrega un campo, `pnpm typecheck`
//           falla aquí y las pruebas no quedan describiendo un perfil que el backend ya no manda.
// ¿Impacto? `cambios` pisa solo lo que la prueba necesita distinto (por ejemplo `role_id` o `foto_perfil_url`).
export function perfilDePrueba(cambios: Partial<Perfil> = {}): Perfil {
  return {
    id: "6f1c1f0e-2b7a-4c55-9d3e-0a1b2c3d4e5f",
    email: "residente.prueba@verdeapp.com",
    role_id: 2,
    locale: "es",
    first_name: "Ana",
    last_name: "Pérez",
    numero_telefonico: "3001234567",
    nombre_conjunto: "Conjunto Prueba",
    torre: "1",
    apto: "101",
    asociacion: null,
    nombre_localidad: "Usaquén",
    conjuntos_administrados: null,
    mostrar_contacto_directorio: true,
    foto_perfil_url: null,
    ...cambios,
  };
}
