import { expect } from "@playwright/test";
import { leerConjuntoDePrueba } from "./conjunto-de-prueba.js";

// ¿Qué? Contraseña con mayúscula, minúscula, número y símbolo (lo que pide el registro).
export const PASSWORD = "ClaveE2E2026*";

// ¿Qué? Llena y envía el formulario de registro de Residente con un correo nuevo.
// ¿Para qué? Los tests que necesitan un usuario recién creado no dependen de
//           ninguna cuenta que ya existiera en la BD.
// ¿Impacto? El correo lleva Date.now(): es único por ejecución, así que repetir
//           la suite no choca con el usuario de la corrida anterior. El conjunto y su
//           código salen de e2e/.auth/ (los deja el proyecto "setup").
export async function registrarResidente(page) {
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
