import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// ¿Qué? Carga las variables de "e2e/.env" (credenciales de las cuentas de prueba).
// ¿Para qué? Que los tests las lean con process.env y no las lleven escritas.
// ¿Impacto? Si el archivo no existe (por ejemplo en el CI, que trae las variables
//           por su cuenta) no hace nada y no falla.
if (existsSync(".env")) process.loadEnvFile();

// ¿Qué? Puerto del frontend (el mismo de "pnpm dev" en fe/).
// ¿Para qué? Si el 5173 está ocupado, se cambia con la variable FRONT_PORT
//           sin tocar este archivo.
const port = Number(process.env.FRONT_PORT ?? 5173);

export default defineConfig({
  testDir: "./tests",
  use: {
    baseURL: `http://localhost:${port}`,
    // ¿Qué? Guarda la traza (paso a paso del navegador) solo si un test falla
    //       y se reintenta. Se abre con "pnpm report".
    trace: "on-first-retry",
  },
  reporter: [["list"], ["html", { open: "never" }]],
  retries: process.env.CI ? 1 : 0,
  // ¿Qué? Dos proyectos: "setup" corre los archivos *.setup.js (inicia sesión una vez y
  //       busca el conjunto de prueba, guardando ambos en e2e/.auth/) y "chromium" corre
  //       los tests de verdad, después de "setup".
  // ¿Para qué? Que la sesión del Administrador de Conjunto y el conjunto para registrarse
  //           se preparen UNA vez y los tests solo los lean (test.use({ storageState })).
  // ¿Impacto? Cada "pnpm test" hace un login y una consulta extra antes de los demás tests.
  //           Si "setup" falla (cuenta del seed inexistente, backend o BD apagados), no
  //           corre ningún test.
  projects: [
    { name: "setup", testMatch: /\.setup\.js$/ },
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, dependencies: ["setup"] },
  ],
  // ¿Qué? Playwright levanta el frontend solo; el backend y la BD se levantan
  //       antes a mano (ver "Método B" del README raíz).
  // ¿Para qué? Se lanza vite con node y no con "pnpm dev": con pnpm de por
  //           medio, el proceso a veces queda vivo al terminar los tests.
  // ¿Impacto? Si "pnpm dev" ya está corriendo, lo reutiliza en vez de abrir
  //           otro (fuera del CI).
  webServer: {
    command: `node node_modules/vite/bin/vite.js --port ${port} --strictPort`,
    cwd: "../fe",
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  },
});
