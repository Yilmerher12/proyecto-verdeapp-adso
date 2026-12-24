import "@testing-library/react-native/matchers";

import { render, screen, userEvent, waitFor } from "@testing-library/react-native";

import CambiarContrasena from "@/app/(comun)/cambiar-contrasena";
import { borrarTokens, leerTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { errorDeContrasena } from "@/validacion/contrasena";

// La pantalla se prueba sola, sin el proveedor de márgenes del teléfono.
jest.mock(
  "react-native-safe-area-context",
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  () => require("react-native-safe-area-context/jest/mock").default,
);

// ¿Qué? Pruebas de «Cambiar contraseña»: las reglas de la contraseña nueva y lo que pasa al enviar.
// ¿Para qué? Que el botón no se active con datos malos, que los tokens nuevos del backend se guarden (si no,
//           la sesión se rompe justo después del éxito) y que cada error diga lo que corresponde.
// ¿Impacto? La pantalla se prueba sola, sin la navegación. El idioma se fija en español para leer los textos.
const TOKENS = { access_token: "acceso-2", refresh_token: "renovacion-2", token_type: "bearer" };

async function abrir() {
  await render(<CambiarContrasena />);
  const usuario = userEvent.setup();
  async function llenar(actual: string, nueva: string, confirmacion: string) {
    await usuario.type(screen.getByLabelText("Contraseña actual"), actual);
    await usuario.type(screen.getByLabelText("Nueva contraseña"), nueva);
    await usuario.type(screen.getByLabelText("Confirmar nueva contraseña"), confirmacion);
  }
  return { usuario, llenar, boton: screen.getByRole("button", { name: "Cambiar contraseña" }) };
}

describe("reglas de la contraseña nueva", () => {
  it.each([
    ["Abc12", "corta"],
    ["abcdefg1", "sin-mayuscula"],
    ["ABCDEFG1", "sin-minuscula"],
    ["Abcdefgh", "sin-numero"],
    ["Abcdefg1", null],
  ])("%s -> %s", (password, esperado) => {
    expect(errorDeContrasena(password)).toBe(esperado);
  });
});

describe("pantalla cambiar contraseña", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });
  beforeEach(async () => {
    reiniciarLlamadas();
    await borrarTokens();
  });

  it("el botón está apagado hasta que todo esté bien", async () => {
    const { llenar, boton } = await abrir();
    expect(boton).toBeDisabled();

    await llenar("Vieja123", "Nueva1234", "Otra12345");
    expect(boton).toBeDisabled();
  });

  it("muestra el error de la contraseña nueva al salir del campo", async () => {
    const { usuario } = await abrir();

    await usuario.type(screen.getByLabelText("Nueva contraseña"), "abc");
    await usuario.type(screen.getByLabelText("Confirmar nueva contraseña"), "x");

    expect(await screen.findByText("Mínimo 8 caracteres")).toBeOnTheScreen();
  });

  it("al enviar manda las dos contraseñas, guarda los tokens nuevos y limpia el formulario", async () => {
    simular(() => ({ status: 200, data: TOKENS }));
    const { usuario, llenar, boton } = await abrir();

    await llenar("Vieja123", "Nueva1234", "Nueva1234");
    expect(boton).toBeEnabled();
    await usuario.press(boton);

    expect(await screen.findByText(/Contraseña actualizada exitosamente/)).toBeOnTheScreen();
    const pedido = llamadas.find((c) => esRuta(c, "change-password"));
    expect(JSON.parse(pedido?.data as string)).toEqual({
      current_password: "Vieja123",
      new_password: "Nueva1234",
    });
    expect(await leerTokens()).toEqual({ access_token: "acceso-2", refresh_token: "renovacion-2" });
    expect(screen.getByLabelText("Contraseña actual")).toHaveDisplayValue("");
  });

  it("si la respuesta no trae tokens, no guarda nada", async () => {
    simular(() => ({ status: 200, data: { message: "ok" } }));
    const { usuario, llenar, boton } = await abrir();

    await llenar("Vieja123", "Nueva1234", "Nueva1234");
    await usuario.press(boton);

    expect(await screen.findByText(/Contraseña actualizada exitosamente/)).toBeOnTheScreen();
    expect(await leerTokens()).toBeNull();
  });

  it("con la contraseña actual incorrecta muestra lo que dice el backend y conserva lo escrito", async () => {
    simular(() => ({
      status: 400,
      data: { detail: "La contraseña actual ingresada es incorrecta." },
    }));
    const { usuario, llenar, boton } = await abrir();

    await llenar("Mala1234", "Nueva1234", "Nueva1234");
    await usuario.press(boton);

    expect(
      await screen.findByText("La contraseña actual ingresada es incorrecta."),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Nueva contraseña")).toHaveDisplayValue("Nueva1234");
  });

  it("avisa de demasiados intentos y de falta de conexión", async () => {
    simular(() => ({ status: 429 }));
    const { usuario, llenar, boton } = await abrir();
    await llenar("Vieja123", "Nueva1234", "Nueva1234");

    await usuario.press(boton);
    expect(await screen.findByText(/demasiadas peticiones/)).toBeOnTheScreen();

    simular(() => "sin-conexion");
    await usuario.press(boton);
    await waitFor(() =>
      expect(screen.getByText(/No se pudo conectar con el servidor/)).toBeOnTheScreen(),
    );
  });

  it("el botón Mostrar descubre la contraseña", async () => {
    const { usuario } = await abrir();
    const campo = screen.getByLabelText("Nueva contraseña");
    expect(campo.props.secureTextEntry).toBe(true);

    await usuario.press(screen.getAllByRole("button", { name: "Mostrar contraseña" })[1]);

    expect(screen.getByLabelText("Nueva contraseña").props.secureTextEntry).toBe(false);
  });
});
