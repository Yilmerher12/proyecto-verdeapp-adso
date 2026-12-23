import "@testing-library/react-native/matchers";

import { screen, userEvent } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { Alert } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la barra de pestañas (issue #824): las pantallas internas no dejan hueco en la barra y empiezan limpias
//       cada vez que se abren.
// ¿Para qué? Una pestaña nunca se cierra sola: sin esto, al salir de un formulario y volver seguía lo escrito (y el modal y el
//           «enviando» de la vez anterior), y los botones de la barra quedaban juntos a un lado.
// ¿Impacto? Se usa el formulario «Invitar administrador» del Administrador del Sistema como ejemplo de pantalla interna;
//           el backend se simula.
async function abrirPestanaAdministradores() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
    if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "novedades-enviadas/soporte")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "solicitudes-desvinculacion")) return { status: 200, data: [] };
    if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
    return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-sistema" });
  const usuario = userEvent.setup();
  await usuario.press(await screen.findByRole("tab", { name: /^Administradores/ }));
  return usuario;
}

describe("Pantallas internas de la barra de pestañas", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it("al salir de un formulario y volver a abrirlo, empieza vacío", async () => {
    const usuario = await abrirPestanaAdministradores();
    await usuario.press(await screen.findByRole("button", { name: "Invitar o asignar" }));
    await usuario.press(await screen.findByRole("button", { name: "Invitar administrador" }));
    const campo = await screen.findByLabelText("Correo del administrador a invitar");
    await usuario.type(campo, "ana@correo.com");
    expect(campo).toHaveDisplayValue("ana@correo.com");

    await usuario.press(screen.getByRole("button", { name: "Volver" }));
    await usuario.press(await screen.findByRole("button", { name: "Invitar o asignar" }));
    await usuario.press(await screen.findByRole("button", { name: "Invitar administrador" }));

    expect(await screen.findByLabelText("Correo del administrador a invitar")).toHaveDisplayValue(
      "",
    );
  });

  it("las pantallas internas no reservan un hueco en la barra de abajo", async () => {
    await abrirPestanaAdministradores();

    // ¿Qué? Cada pestaña interna lleva `display: none` en su contenedor de la barra: así no ocupa ancho.
    const oculto = JSON.stringify(screen.toJSON()).match(/"display":"none"/g) ?? [];
    expect(oculto.length).toBeGreaterThanOrEqual(1);
  });
});
