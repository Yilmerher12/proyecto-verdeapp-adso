import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";

// ¿Qué? Fuerza el idioma del navegador a español de Colombia.
// ¿Para qué? Sin esto Chromium abre en en-US, la app se muestra en inglés y los
//           locators por nombre (etiquetas y botones) no encuentran nada.
// ¿Impacto? Solo afecta a este archivo de test, no a la app.
test.use({ locale: "es-CO" });

// ¿Qué? Dirección de la API de Mailpit, el buzón de pruebas donde el backend
//       deja los correos que envía.
// ¿Para qué? Leer el correo de verificación igual que lo haría una persona, sin
//           pedirle el token al backend por una puerta trasera.
// ¿Impacto? Mailpit debe estar encendido (docker compose up -d verde_mailpit).
const MAILPIT = "http://localhost:8025/api/v1";

// ¿Qué? Contraseña con mayúscula, minúscula, número y símbolo (lo que pide el registro).
const PASSWORD = "ClaveE2E2026*";

// ¿Qué? Busca en la BD de pruebas un conjunto verificado cuyo nombre sea único
//       en su localidad, junto con su código de acceso.
// ¿Para qué? Registrarse exige elegir un conjunto y escribir su código, que
//           reparte el Admin de Conjunto fuera de la app. Aquí no hay Admin de
//           Conjunto sembrado que usar, así que el código se lee de la BD.
// ¿Impacto? Entra al contenedor verde_db_test por docker (sin librería nueva).
//           Si esa BD no está encendida, el test falla aquí con un error claro
//           en vez de fallar más adelante en el formulario.
function leerConjuntoDePrueba() {
  const consulta = `
    SELECT c.nombre_conjunto, l.nombre_localidad, c.codigo_acceso
    FROM conjuntos_residenciales c
    JOIN localidades l USING (id_localidad)
    WHERE c.verificado
      AND c.nombre_conjunto ~ '^[A-Za-z]+( [A-Za-z]+)*$'
      AND (SELECT count(*) FROM conjuntos_residenciales x
           WHERE x.id_localidad = c.id_localidad
             AND x.nombre_conjunto ILIKE '%' || c.nombre_conjunto || '%') = 1
    ORDER BY c.nombre_conjunto
    LIMIT 1`;
  const salida = execFileSync(
    "docker",
    ["exec", "verde_db_test", "psql", "-U", "verde_user", "-d", "verdeapp_test_db", "-t", "-A", "-F", "|", "-c", consulta],
    { encoding: "utf8" },
  ).trim();
  const [nombre, localidad, codigo] = salida.split("|");
  if (!codigo) throw new Error("La BD de pruebas no tiene conjuntos: corre `uv run python -m app.seed` apuntando a verdeapp_test_db.");
  return { nombre, localidad, codigo };
}

// ¿Qué? Llena y envía el formulario de registro de Residente con un correo nuevo.
// ¿Para qué? Las dos pruebas necesitan un usuario recién creado; así no dependen
//           de ninguna cuenta que ya existiera en la BD.
// ¿Impacto? El correo lleva Date.now(): es único por ejecución, así que repetir
//           la suite no choca con el usuario de la corrida anterior.
async function registrarResidente(page) {
  const correo = `e2e.${Date.now()}@verdeapp.com`;
  const conjunto = leerConjuntoDePrueba();

  await page.goto("/register?rol=residente");
  await page.getByLabel("Nombres *").fill("Prueba");
  await page.getByLabel("Apellidos *").fill("Automatica");
  await page.getByLabel("Localidad", { exact: true }).selectOption({ label: conjunto.localidad });
  await page.getByRole("combobox", { name: "Conjunto Residencial" }).fill(conjunto.nombre);
  await page.getByRole("option", { name: conjunto.nombre }).click();
  await page.getByLabel("Nº / Letra").fill("1");
  await page.getByLabel("Apartamento", { exact: true }).fill("101");
  await page.getByLabel("Código de acceso del conjunto").fill(conjunto.codigo);
  await page.getByLabel("Correo Electrónico *", { exact: true }).fill(correo);
  await page.getByLabel("Confirmar Correo Electrónico *").fill(correo);
  await page.getByLabel("Contraseña *", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirmar Contraseña *").fill(PASSWORD);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Registrar Cuenta" }).click();

  await expect(page.getByRole("heading", { name: "¡Revisa tu bandeja!" })).toBeVisible();
  return correo;
}

// ¿Qué? Busca en Mailpit el correo de verificación de ese usuario y abre su enlace.
// ¿Para qué? Sin verificar el correo el backend no deja iniciar sesión.
// ¿Impacto? El backend envía el correo en segundo plano, después de responder al
//           registro: por eso se espera (poll) a que aparezca en vez de leerlo ya.
async function verificarCorreo(page, request, correo) {
  let idMensaje;
  await expect
    .poll(
      async () => {
        const respuesta = await request.get(`${MAILPIT}/search`, { params: { query: `to:${correo}` } });
        idMensaje = (await respuesta.json()).messages?.[0]?.ID;
        return idMensaje;
      },
      { message: "el correo de verificación no llegó a Mailpit", timeout: 15_000 },
    )
    .toBeTruthy();

  const mensaje = await (await request.get(`${MAILPIT}/message/${idMensaje}`)).json();
  // Solo se toma la ruta y el token, no el dominio: el correo trae FRONTEND_URL y
  // el test usa su propio baseURL (puede ser otro puerto si cambió FRONT_PORT).
  const enlace = mensaje.Text.match(/\/verify-email\?token=[^\s"<>]+/)?.[0];
  expect(enlace, "el correo no trae el enlace de verificación").toBeTruthy();

  await page.goto(enlace);
  await expect(page.getByText("¡Tu email ha sido verificado exitosamente!")).toBeVisible();
}

test.describe("Residente nuevo creado desde la pantalla", () => {
  test("se registra y verifica su correo con el enlace que llega a Mailpit", async ({ page, request }) => {
    const correo = await registrarResidente(page);

    await verificarCorreo(page, request, correo);
  });

  test("inicia sesión con su cuenta recién creada y ve el panel del Residente", async ({ page, request }) => {
    const correo = await registrarResidente(page);
    await verificarCorreo(page, request, correo);

    await page.goto("/login");
    await page.getByLabel("Correo electrónico").fill(correo);
    await page.getByLabel("Contraseña", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Iniciar Sesión" }).click();

    await expect(page.getByRole("complementary").getByText("Residente", { exact: true })).toBeVisible();
  });
});
