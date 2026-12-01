import { test, expect } from "@playwright/test";
import { verificarCorreo } from "./support/mailpit.js";
import { PASSWORD, registrarResidente } from "./support/residente.js";

// ¿Qué? Fuerza el idioma del navegador a español de Colombia.
// ¿Para qué? Sin esto Chromium abre en en-US, la app se muestra en inglés y los
//           locators por nombre (etiquetas y botones) no encuentran nada.
// ¿Impacto? Solo afecta a este archivo de test, no a la app.
test.use({ locale: "es-CO" });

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
