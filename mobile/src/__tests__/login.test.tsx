import "@testing-library/react-native/matchers";

import { render, screen, userEvent, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { registrarAlExpirarSesion } from "@/api/cliente";
import Login from "@/app/login";
import { SesionProvider } from "@/auth/SesionProvider";
import { borrarTokens, guardarTokens, leerTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pantalla de login: lo que el usuario escribe, ve y toca.
// ¿Para qué? Que el botón no funcione con el formulario incompleto, que los errores se vean y que el
//           login mande el correo y la contraseña que se escribieron.
// ¿Impacto? La pantalla se prueba sola, sin la navegación: Stack.Protected (que la reemplaza al entrar)
//           se comprueba a mano. El idioma se fija en español para leer los textos.
const TOKENS = { access_token: "acceso-1", refresh_token: "renovacion-1", token_type: "bearer" };
const PERFIL = perfilDePrueba();

async function abrirLogin() {
  // Sin navegación no hay quien dé los márgenes del teléfono, que la cabecera necesita.
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, bottom: 34, left: 0, right: 0 },
      }}
    >
      <SesionProvider>
        <Login />
      </SesionProvider>
    </SafeAreaProvider>,
  );
  const usuario = userEvent.setup();
  return {
    usuario,
    correo: screen.getByLabelText("Correo electrónico"),
    password: screen.getByLabelText("Contraseña"),
    boton: screen.getByRole("button", { name: "Iniciar sesión" }),
  };
}

describe("pantalla de login", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(async () => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("el ojito muestra y oculta la contraseña", async () => {
    const { usuario } = await abrirLogin();
    expect(screen.getByLabelText("Contraseña").props.secureTextEntry).toBe(true);

    await usuario.press(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(screen.getByLabelText("Contraseña").props.secureTextEntry).toBe(false);

    await usuario.press(screen.getByRole("button", { name: "Ocultar contraseña" }));
    expect(screen.getByLabelText("Contraseña").props.secureTextEntry).toBe(true);
  });

  it("el botón está deshabilitado hasta escribir el correo y la contraseña", async () => {
    simular(() => ({ status: 200 }));
    const { usuario, correo, password, boton } = await abrirLogin();
    expect(boton).toBeDisabled();

    await usuario.type(correo, "ana@correo.com");
    expect(boton).toBeDisabled();

    await usuario.type(password, "secreta123");
    expect(boton).toBeEnabled();
  });

  it("manda el correo y la contraseña escritos y guarda la sesión", async () => {
    simular((config) =>
      esRuta(config, "/auth/login") ? { status: 200, data: TOKENS } : { status: 200, data: PERFIL },
    );
    const { usuario, correo, password, boton } = await abrirLogin();

    await usuario.type(correo, "  ana@correo.com ");
    await usuario.type(password, "secreta123");
    await usuario.press(boton);

    await waitFor(async () => expect(await leerTokens()).not.toBeNull());
    const login = llamadas.find((config) => esRuta(config, "/auth/login"));
    expect(JSON.parse(login?.data)).toEqual({
      correo_electronico: "ana@correo.com",
      password: "secreta123",
    });
  });

  it("con credenciales incorrectas muestra el error y deja volver a intentar", async () => {
    simular(() => ({ status: 401 }));
    const { usuario, correo, password, boton } = await abrirLogin();

    await usuario.type(correo, "ana@correo.com");
    await usuario.type(password, "mala");
    await usuario.press(boton);

    expect(
      await screen.findByText("Credenciales incorrectas. Verifica tu correo y contraseña."),
    ).toBeOnTheScreen();
    expect(boton).toBeEnabled();
    expect(await leerTokens()).toBeNull();
  });

  it("si la sesión terminó sola, avisa que expiró", async () => {
    await guardarTokens(TOKENS);
    simular(() => ({ status: 401 }));

    await abrirLogin();

    expect(await screen.findByText("Tu sesión expiró. Vuelve a iniciar sesión.")).toBeOnTheScreen();
  });
});
