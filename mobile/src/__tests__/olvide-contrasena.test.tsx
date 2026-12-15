import "@testing-library/react-native/matchers";

import { render, screen, userEvent, waitFor } from "@testing-library/react-native";

import OlvideContrasena from "@/app/olvide-contrasena";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { correoValido } from "@/validacion/correo";

// ¿Qué? Pruebas de «Olvidé mi contraseña»: la regla del correo y lo que pasa al pedir el enlace.
// ¿Para qué? Que el botón no se active con un correo mal escrito, que el mensaje de éxito sea siempre el mismo y que el
//           límite de intentos y la falta de conexión se digan con su texto.
// ¿Impacto? La pantalla se prueba sola, sin la navegación. El idioma se fija en español para leer los textos.
const MENSAJE = "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.";

async function abrir() {
  await render(<OlvideContrasena />);
  const usuario = userEvent.setup();
  return {
    usuario,
    campo: screen.getByLabelText("Correo electrónico"),
    boton: screen.getByRole("button", { name: "Enviar enlace" }),
  };
}

describe("regla del correo", () => {
  it.each([
    ["ana@correo.com", true],
    [" ana@correo.com ", true],
    ["ana", false],
    ["ana@correo", false],
    ["", false],
  ])("%s -> %s", (correo, esperado) => {
    expect(correoValido(correo)).toBe(esperado);
  });
});

describe("pantalla olvidé mi contraseña", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });
  beforeEach(() => reiniciarLlamadas());

  it("el botón está apagado hasta escribir un correo válido y el error sale al salir del campo", async () => {
    const { usuario, campo, boton } = await abrir();
    expect(boton).toBeDisabled();

    await usuario.type(campo, "ana");
    await usuario.press(boton); // al tocar otra cosa, el campo pierde el foco
    expect(screen.getByText("El formato del correo no es válido.")).toBeTruthy();
    expect(boton).toBeDisabled();

    await usuario.clear(campo);
    await usuario.type(campo, "ana@correo.com");
    expect(screen.getByRole("button", { name: "Enviar enlace" })).toBeEnabled();
  });

  it("manda el correo y muestra siempre el mismo mensaje", async () => {
    simular(() => ({ status: 200, data: { message: "cualquier cosa del backend" } }));
    const { usuario, campo, boton } = await abrir();

    await usuario.type(campo, " ana@correo.com ");
    await usuario.press(boton);

    await waitFor(() => expect(screen.getByText(MENSAJE)).toBeTruthy());
    const pedido = llamadas.find((c) => esRuta(c, "/auth/forgot-password"));
    expect(JSON.parse(pedido?.data as string)).toEqual({ email: "ana@correo.com" });
    expect(screen.getByLabelText("Correo electrónico").props.value).toBe("");
  });

  it("dice «demasiados intentos» si el backend responde 429", async () => {
    simular(() => ({ status: 429 }));
    const { usuario, campo, boton } = await abrir();
    await usuario.type(campo, "ana@correo.com");
    await usuario.press(boton);
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/demasiadas peticiones/),
    );
    expect(screen.queryByText(MENSAJE)).toBeNull();
  });

  it("dice que no hay conexión si el servidor no responde", async () => {
    simular(() => "sin-conexion");
    const { usuario, campo, boton } = await abrir();
    await usuario.type(campo, "ana@correo.com");
    await usuario.press(boton);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/No se pudo conectar/));
  });
});
