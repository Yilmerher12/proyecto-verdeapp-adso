import path from "node:path";

// ¿Qué? Ruta del archivo donde se guarda la sesión ya iniciada del Administrador
//       de Conjunto del seed (e2e/.auth/admin-conjunto.json).
// ¿Para qué? Que auth.setup.js (quien lo crea) y los tests que lo cargan con
//           test.use({ storageState: SESION_ADMIN_CONJUNTO }) usen exactamente la
//           misma ruta, sin escribirla dos veces.
// ¿Impacto? Es una ruta absoluta (no depende de desde qué carpeta se corre
//           Playwright). El archivo trae la cookie de sesión: está en .gitignore
//           y cada computador lo crea solo al correr los tests.
export const SESION_ADMIN_CONJUNTO = path.join(import.meta.dirname, "..", "..", ".auth", "admin-conjunto.json");
