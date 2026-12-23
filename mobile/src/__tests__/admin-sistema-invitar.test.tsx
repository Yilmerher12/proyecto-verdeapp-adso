import "@testing-library/react-native/matchers";

import { screen, userEvent, within, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de «Invitar administrador»: el botón de la pestaña, el formulario (correo, localidad y conjuntos), la confirmación y el
//       regreso a la lista con su aviso.
// ¿Para qué? Una invitación asigna conjuntos a una persona nueva: el correo y los conjuntos enviados tienen que ser exactamente los que
//           se eligieron, y un fallo no debe borrar lo que se escribió.
// ¿Impacto? El backend se simula; se revisa lo que se manda (`POST /admin-conjunto/invitar`) y lo que la pantalla dibuja después.
const LOCALIDADES = [
  { id_localidad: 8, nombre_localidad: "Kennedy" },
  { id_localidad: 1, nombre_localidad: "Usaquén" },
];
const CONJUNTOS = [
  {
    id_conjunto_residencial: "c-a",
    nombre_conjunto: "Torres del Sol",
    nombre_localidad: "Kennedy",
  },
  { id_conjunto_residencial: "c-b", nombre_conjunto: "Villa Verde", nombre_localidad: "Kennedy" },
];
const administrador = {
  Correo: "ana@correo.com",
  Nombre: "Ana",
  Apellido: "Pérez",
  Teléfono: null,
  Habilitado: true,
  Fecha_Desactivacion: null,
  Motivo_Desactivacion: null,
  Conjuntos: "Torres del Sol",
};

let respuesta: { status: number; data?: unknown } = { status: 200, data: {} };

async function abrirFormulario() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "admin-conjunto/invitar")) return respuesta;
    if (esRuta(config, "geography/localidades")) return { status: 200, data: LOCALIDADES };
    if (esRuta(config, "geography/conjuntos/todos")) return { status: 200, data: CONJUNTOS };
    if (esRuta(config, "admin/administradores-conjunto")) {
      return { status: 200, data: { items: [administrador], total: 9 } };
    }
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
  await usuario.press(await screen.findByRole("tab", { name: "Administradores 9" }));
  await usuario.press(await screen.findByRole("button", { name: "Invitar o asignar" }));
  await usuario.press(await screen.findByRole("button", { name: "Invitar administrador" }));
  await screen.findByLabelText("Correo del administrador a invitar");
  return usuario;
}

async function elegirConjuntos(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.press(
    screen.getByRole("button", { name: "Localidad: Selecciona una localidad..." }),
  );
  await usuario.press(await screen.findByRole("radio", { name: "Kennedy" }));
  await usuario.press(await screen.findByRole("button", { name: "Buscar conjuntos" }));
  await usuario.press(await screen.findByRole("checkbox", { name: "Torres del Sol, Kennedy" }));
  await usuario.press(screen.getByRole("checkbox", { name: "Villa Verde, Kennedy" }));
  await usuario.press(screen.getByRole("button", { name: "Listo, 2 conjuntos" }));
}

const invitaciones = () => llamadas.filter((c) => esRuta(c, "admin-conjunto/invitar"));

async function confirmarAlerta(indice = 1) {
  const nombre = indice === 0 ? "Cancelar" : "Sí, enviar";
  // El formulario también tiene su propio «Cancelar»: se busca solo dentro de la ventana.
  const ventana = within(screen.getByTestId("ventana-confirmacion"));
  await userEvent.setup().press(ventana.getByRole("button", { name: nombre }));
}

describe("Invitar administrador (Administrador del Sistema)", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    respuesta = { status: 200, data: {} };
  });

  afterEach(() => jest.restoreAllMocks());

  it("el botón solo está en la pestaña Administradores", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) =>
      esRuta(config, "admin/")
        ? { status: 200, data: { items: [], total: 0 } }
        : esRuta(config, "geography")
          ? { status: 200, data: [] }
          : esRuta(config, "no-leidas-count")
            ? { status: 200, data: { count: 0 } }
            : esRuta(config, "novedades-enviadas")
              ? { status: 200, data: { items: [], total: 0 } }
              : esRuta(config, "solicitudes-desvinculacion")
                ? { status: 200, data: [] }
                : { status: 200, data: perfilDePrueba({ role_id: 1 }) },
    );
    const usuario = userEvent.setup();
    await renderRouter("./src/app", { initialUrl: "/admin-sistema" });
    await screen.findByRole("tab", { name: /^Residentes/ });
    expect(screen.queryByRole("button", { name: "Invitar o asignar" })).not.toBeOnTheScreen();

    await usuario.press(screen.getByRole("tab", { name: /^Administradores/ }));

    await usuario.press(await screen.findByRole("button", { name: "Invitar o asignar" }));

    expect(screen.getByRole("button", { name: "Invitar administrador" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Asignar conjuntos" })).toBeOnTheScreen();
  });

  it("pide primero la localidad para poder buscar conjuntos", async () => {
    await abrirFormulario();

    expect(screen.getByText("Elige primero una localidad")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Buscar conjuntos" })).toBeDisabled();
  });

  it("elige varios conjuntos, los muestra con su cuenta y se pueden quitar", async () => {
    const usuario = await abrirFormulario();

    await elegirConjuntos(usuario);

    expect(screen.getByText("2 conjuntos seleccionados")).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Quitar Villa Verde" }));
    expect(screen.getByText("1 conjunto seleccionado")).toBeOnTheScreen();
    expect(screen.queryByText("Villa Verde")).not.toBeOnTheScreen();
  });

  it("sin correo ni conjuntos no confirma ni envía, y dice qué falta", async () => {
    const usuario = await abrirFormulario();

    await usuario.press(screen.getByRole("button", { name: "Enviar invitación" }));

    expect(await screen.findByText("Escribe el correo de la persona a invitar.")).toBeOnTheScreen();
    expect(
      screen.getByText("Selecciona al menos un conjunto residencial para asignar."),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("ventana-confirmacion")).not.toBeOnTheScreen();
    expect(invitaciones()).toHaveLength(0);
  });

  it("un correo mal escrito se marca al salir del campo", async () => {
    const usuario = await abrirFormulario();

    await usuario.type(screen.getByLabelText("Correo del administrador a invitar"), "ana@");
    await usuario.press(screen.getByRole("button", { name: "Enviar invitación" }));

    expect(await screen.findByText("El formato del correo no es válido.")).toBeOnTheScreen();
    expect(invitaciones()).toHaveLength(0);
  });

  it("confirma antes de enviar, y cancelar no envía nada", async () => {
    const usuario = await abrirFormulario();
    await usuario.type(
      screen.getByLabelText("Correo del administrador a invitar"),
      "nuevo@correo.com",
    );
    await elegirConjuntos(usuario);

    await usuario.press(screen.getByRole("button", { name: "Enviar invitación" }));

    expect(screen.getByText("¿Enviar esta invitación?")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Se enviará una invitación a nuevo@correo.com para administrar 2 conjuntos.",
      ),
    ).toBeOnTheScreen();
    await confirmarAlerta(0);
    expect(invitaciones()).toHaveLength(0);
  });

  it("al confirmar manda el correo y los conjuntos, vuelve a la lista y avisa", async () => {
    const usuario = await abrirFormulario();
    await usuario.type(
      screen.getByLabelText("Correo del administrador a invitar"),
      " nuevo@correo.com ",
    );
    await elegirConjuntos(usuario);
    await usuario.press(screen.getByRole("button", { name: "Enviar invitación" }));

    await confirmarAlerta();

    await waitFor(() => expect(invitaciones()).toHaveLength(1));
    expect(JSON.parse(invitaciones()[0].data)).toEqual({
      correo_electronico: "nuevo@correo.com",
      ids_conjuntos: ["c-a", "c-b"],
    });
    expect(await screen.findByText(/Invitación enviada a nuevo@correo\.com\./)).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Administradores 9" })).toBeSelected();
    expect(screen.getByText("Ana Pérez")).toBeOnTheScreen();
  });

  it("si el servidor rechaza, dice el motivo y conserva lo escrito y lo elegido", async () => {
    respuesta = {
      status: 409,
      data: { detail: "El conjunto Torres del Sol ya tiene administrador." },
    };
    const usuario = await abrirFormulario();
    await usuario.type(
      screen.getByLabelText("Correo del administrador a invitar"),
      "nuevo@correo.com",
    );
    await elegirConjuntos(usuario);
    await usuario.press(screen.getByRole("button", { name: "Enviar invitación" }));

    await confirmarAlerta();

    expect(
      await screen.findByText("El conjunto Torres del Sol ya tiene administrador."),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Correo del administrador a invitar")).toHaveDisplayValue(
      "nuevo@correo.com",
    );
    expect(screen.getByText("2 conjuntos seleccionados")).toBeOnTheScreen();
    respuesta = { status: 200, data: {} };
    await usuario.press(screen.getByRole("button", { name: "Enviar invitación" }));
    await confirmarAlerta();
    await waitFor(() => expect(invitaciones()).toHaveLength(2));
  });

  it("cancelar vuelve a la lista sin enviar nada", async () => {
    const usuario = await abrirFormulario();

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(await screen.findByRole("tab", { name: "Administradores 9" })).toBeOnTheScreen();
    expect(invitaciones()).toHaveLength(0);
  });
});
