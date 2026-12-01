import { test as setup, expect } from "@playwright/test";
import { SESION_ADMIN_CONJUNTO } from "./support/sesiones.js";

// ¿Qué? Fuerza el idioma del navegador a español de Colombia (igual que los demás tests).
// ¿Para qué? Sin esto los textos saldrían en inglés y los locators no los encontrarían.
setup.use({ locale: "es-CO" });

// ¿Qué? Inicia sesión una sola vez como Administrador de Conjunto y guarda lo que el
//       navegador recuerda (la cookie de sesión) en SESION_ADMIN_CONJUNTO.
// ¿Para qué? Los tests que necesitan esa cuenta (por ejemplo, publicar un comunicado)
//           arrancan con esa sesión ya puesta y no repiten el login por la pantalla.
// ¿Impacto? Playwright corre este archivo antes que los demás tests (proyecto "setup"
//           de playwright.config.js). Si falla, no corre ningún otro test.
setup("inicia sesión como Administrador de Conjunto y guarda la sesión", async ({ page }) => {
  // Arrange
  const correo = process.env.E2E_ADMIN_CONJUNTO_EMAIL;
  const clave = process.env.E2E_ADMIN_CONJUNTO_PASSWORD;
  if (!correo || !clave) {
    throw new Error("Faltan E2E_ADMIN_CONJUNTO_EMAIL y E2E_ADMIN_CONJUNTO_PASSWORD: copia los valores de e2e/.env.example a e2e/.env");
  }
  await page.goto("/login");

  // Act
  await page.getByLabel("Correo electrónico").fill(correo);
  await page.getByLabel("Contraseña", { exact: true }).fill(clave);
  await page.getByRole("button", { name: "Iniciar Sesión" }).click();

  // Assert
  // ¿Qué? Espera a ver el rol en el menú lateral antes de guardar.
  // ¿Para qué? Si se guardara antes de que el login termine, el archivo quedaría sin la cookie.
  await expect(page.getByRole("complementary").getByText("Admin. de Conjunto", { exact: true })).toBeVisible();
  await page.context().storageState({ path: SESION_ADMIN_CONJUNTO });
});
