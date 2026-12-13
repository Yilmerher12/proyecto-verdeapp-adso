import "@testing-library/react-native/matchers";

import { render, screen, userEvent, waitFor } from "@testing-library/react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { SesionProvider } from "@/auth/SesionProvider";
import { borrarTokens, guardarTokens, leerTokens } from "@/auth/tokens";
import InicioProvisional from "@/components/InicioProvisional";
import i18n from "@/i18n";
import { reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del inicio provisional: el saludo, el rol, la foto y el botón de cerrar sesión.
// ¿Para qué? Es lo único que comprueba a mano el login y el cierre de sesión mientras no exista «Cuenta».
// ¿Impacto? Se entra con una sesión ya guardada; el perfil sale del backend simulado.
const TOKENS = { access_token: "acceso-1", refresh_token: "renovacion-1" };

async function abrirInicio(roleId: number, fotoPerfilUrl: string | null = null) {
  await guardarTokens(TOKENS);
  simular(() => ({
    status: 200,
    data: perfilDePrueba({ role_id: roleId, foto_perfil_url: fotoPerfilUrl }),
  }));
  await render(
    <SesionProvider>
      <InicioProvisional />
    </SesionProvider>,
  );
}

describe("pantalla inicial", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(async () => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("saluda por el nombre y muestra el rol", async () => {
    await abrirInicio(2);

    expect(await screen.findByText("Hola, Ana")).toBeOnTheScreen();
    expect(screen.getByText("Residente")).toBeOnTheScreen();
  });

  it("muestra la foto de perfil con la dirección completa del backend", async () => {
    await abrirInicio(2, "/uploads/perfiles/ffdad4e2-29bf-4bde-b79d-da0112f61964.jpg");

    const foto = await screen.findByLabelText("Tu foto de perfil");

    // expo-image entrega `source` como una lista de un elemento.
    expect(foto.props.source).toEqual([
      { uri: "http://localhost:8000/uploads/perfiles/ffdad4e2-29bf-4bde-b79d-da0112f61964.jpg" },
    ]);
  });

  it("sin foto de perfil no muestra ninguna imagen", async () => {
    await abrirInicio(2, null);
    await screen.findByText("Hola, Ana");

    expect(screen.queryByLabelText("Tu foto de perfil")).toBeNull();
  });

  it("si la ruta de la foto no es segura, no muestra ninguna imagen", async () => {
    await abrirInicio(2, "@sitio-malo.com/foto.jpg");
    await screen.findByText("Hola, Ana");

    expect(screen.queryByLabelText("Tu foto de perfil")).toBeNull();
  });

  it("el botón Cerrar sesión borra la sesión guardada", async () => {
    await abrirInicio(3);
    await screen.findByText("Hola, Ana");

    await userEvent.setup().press(screen.getByRole("button", { name: "Cerrar sesión" }));

    await waitFor(async () => expect(await leerTokens()).toBeNull());
  });
});
