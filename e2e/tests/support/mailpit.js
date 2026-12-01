import { expect } from "@playwright/test";

// ¿Qué? Dirección de la API de Mailpit, el buzón de pruebas donde el backend
//       deja los correos que envía.
// ¿Para qué? Leer el correo de verificación igual que lo haría una persona, sin
//           pedirle el token al backend por una puerta trasera.
// ¿Impacto? Mailpit debe estar encendido (docker compose up -d verde_mailpit).
const MAILPIT = "http://localhost:8025/api/v1";

// ¿Qué? Busca en Mailpit el correo de verificación de ese usuario y abre su enlace.
// ¿Para qué? Sin verificar el correo el backend no deja iniciar sesión.
// ¿Impacto? El backend envía el correo en segundo plano, después de responder al
//           registro: por eso se espera (poll) a que aparezca en vez de leerlo ya.
export async function verificarCorreo(page, request, correo) {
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
