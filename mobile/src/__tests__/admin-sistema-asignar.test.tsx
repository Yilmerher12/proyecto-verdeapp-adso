import "@testing-library/react-native/matchers";

import { screen, userEvent, within, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de «Asignar conjunto»: buscar al administrador, elegir localidad y conjunto sin administrador, confirmar y volver a la lista.
// ¿Para qué? Asignar un conjunto cambia quién lo administra: el administrador y el conjunto enviados tienen que ser los elegidos, y un
//           fallo no debe borrar lo elegido.
// ¿Impacto? El backend se simula; se revisa lo que se manda (`POST /admin-conjunto/asignar-conjunto-adicional`) y lo que se dibuja.
const LOCALIDADES = [{ id_localidad: 8, nombre_localidad: "Kennedy" }];
const SIN_ADMIN = [
  {
    id_conjunto_residencial: "c-z",
    nombre_conjunto: "Parques del Sur",
    nombre_localidad: "Kennedy",
  },
];
const ANA = {
  id_administrador: "a-1",
  nombre: "Ana",
  apellidos: "Pérez",
  correo_electronico: "ana@correo.com",
  conjuntos_actuales: ["Torres del Sol"],
};
const LUIS = {
  id_administrador: "a-2",
  nombre: "Luis",
  apellidos: "Mora",
  correo_electronico: "luis@correo.com",
  conjuntos_actuales: [],
};
const fila = {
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
let administradores: unknown[] = [ANA, LUIS];

async function abrirFormulario() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "asignar-conjunto-adicional")) return respuesta;
    if (esRuta(config, "admin-conjunto/listar")) return { status: 200, data: administradores };
    if (esRuta(config, "geography/localidades")) return { status: 200, data: LOCALIDADES };
    if (esRuta(config, "conjuntos/sin-administrador")) return { status: 200, data: SIN_ADMIN };
    if (esRuta(config, "admin/administradores-conjunto")) {
      return { status: 200, data: { items: [fila], total: 9 } };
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
  await usuario.press(await screen.findByRole("button", { name: "Asignar conjuntos" }));
  await screen.findByLabelText("Buscar administrador");
  return usuario;
}

async function elegirAna(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.type(screen.getByLabelText("Buscar administrador"), "ana");
  await usuario.press(
    await screen.findByRole("button", { name: "Ana Pérez, ana@correo.com" }, { timeout: 4000 }),
  );
}

async function elegirConjunto(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.press(
    screen.getByRole("button", { name: "Localidad: Selecciona una localidad..." }),
  );
  await usuario.press(await screen.findByRole("radio", { name: "Kennedy" }));
  await usuario.press(screen.getByRole("button", { name: "Buscar conjunto sin administrador" }));
  await usuario.press(await screen.findByRole("button", { name: "Parques del Sur, Kennedy" }));
}

const asignaciones = () => llamadas.filter((c) => esRuta(c, "asignar-conjunto-adicional"));

async function confirmarAlerta(indice = 1) {
  const nombre = indice === 0 ? "Cancelar" : "Sí, asignar";
  // El formulario también tiene su propio «Cancelar»: se busca solo dentro de la ventana.
  const ventana = within(screen.getByTestId("ventana-confirmacion"));
  await userEvent.setup().press(ventana.getByRole("button", { name: nombre }));
}

describe("Asignar conjunto (Administrador del Sistema)", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    respuesta = { status: 200, data: {} };
    administradores = [ANA, LUIS];
  });

  afterEach(() => jest.restoreAllMocks());

  it("busca administradores al dejar de escribir y muestra sus conjuntos actuales", async () => {
    const usuario = await abrirFormulario();
    expect(
      screen.getByText("Escribe para buscar. Los resultados salen mientras escribes."),
    ).toBeOnTheScreen();

    await usuario.type(screen.getByLabelText("Buscar administrador"), " ana ");

    expect(
      await screen.findByRole("button", { name: "Ana Pérez, ana@correo.com" }, { timeout: 4000 }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Administra: Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByText("Ningún conjunto todavía")).toBeOnTheScreen();
    const busquedas = llamadas.filter((c) => esRuta(c, "admin-conjunto/listar"));
    expect(busquedas).toHaveLength(1);
    expect(busquedas[0].params).toEqual({ query: "ana" });
  });

  it("un administrador con varios conjuntos dice cuántos son y nombra los primeros", async () => {
    administradores = [{ ...ANA, conjuntos_actuales: ["Uno", "Dos", "Tres", "Cuatro", "Cinco"] }];
    const usuario = await abrirFormulario();

    await usuario.type(screen.getByLabelText("Buscar administrador"), "ana");

    expect(
      await screen.findByText("5 conjuntos: Uno, Dos y 3 más", {}, { timeout: 4000 }),
    ).toBeOnTheScreen();
  });

  it("sin resultados lo dice", async () => {
    administradores = [];
    const usuario = await abrirFormulario();

    await usuario.type(screen.getByLabelText("Buscar administrador"), "zzz");

    expect(
      await screen.findByText("No se encontraron administradores.", {}, { timeout: 4000 }),
    ).toBeOnTheScreen();
  });

  it("localidad y conjunto aparecen al elegir un administrador, y asignar espera al conjunto", async () => {
    const usuario = await abrirFormulario();
    expect(screen.queryByRole("button", { name: /^Localidad:/ })).not.toBeOnTheScreen();

    await elegirAna(usuario);

    expect(await screen.findByRole("button", { name: /^Localidad:/ })).toBeOnTheScreen();
    expect(screen.queryByLabelText("Buscar administrador")).not.toBeOnTheScreen();
    expect(screen.getByText("Elige primero una localidad")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Asignar conjunto" })).toBeDisabled();
  });

  it("busca solo conjuntos sin administrador, acotados a la localidad", async () => {
    const usuario = await abrirFormulario();
    await elegirAna(usuario);

    await elegirConjunto(usuario);

    const busqueda = llamadas.filter((c) => esRuta(c, "conjuntos/sin-administrador")).at(-1);
    expect(busqueda?.params).toEqual({ limit: 20, id_localidad: 8 });
    expect(screen.getByText("Parques del Sur")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Asignar conjunto" })).toBeEnabled();
  });

  it("«Cambiar» y elegir a otro administrador borra la localidad y el conjunto elegidos", async () => {
    const usuario = await abrirFormulario();
    await elegirAna(usuario);
    await elegirConjunto(usuario);

    await usuario.press(screen.getByRole("button", { name: "Cambiar" }));
    await usuario.press(screen.getByRole("button", { name: "Luis Mora, luis@correo.com" }));

    expect(screen.getByText("Elige primero una localidad")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Asignar conjunto" })).toBeDisabled();
  });

  it("confirma antes de asignar, y cancelar no manda nada", async () => {
    const usuario = await abrirFormulario();
    await elegirAna(usuario);
    await elegirConjunto(usuario);

    await usuario.press(screen.getByRole("button", { name: "Asignar conjunto" }));

    expect(screen.getByText("¿Asignar este conjunto?")).toBeOnTheScreen();
    expect(screen.getByText("Parques del Sur quedará a cargo de Ana Pérez.")).toBeOnTheScreen();
    await confirmarAlerta(0);
    expect(asignaciones()).toHaveLength(0);
  });

  it("al confirmar manda el administrador y el conjunto, vuelve a la lista y avisa", async () => {
    const usuario = await abrirFormulario();
    await elegirAna(usuario);
    await elegirConjunto(usuario);
    await usuario.press(screen.getByRole("button", { name: "Asignar conjunto" }));

    await confirmarAlerta();

    await waitFor(() => expect(asignaciones()).toHaveLength(1));
    expect(JSON.parse(asignaciones()[0].data)).toEqual({
      id_administrador: "a-1",
      id_conjunto_residencial: "c-z",
    });
    expect(await screen.findByText("Conjunto asignado correctamente.")).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Administradores 9" })).toBeSelected();
  });

  it("si el servidor rechaza, dice el motivo y conserva lo elegido", async () => {
    respuesta = { status: 409, data: { detail: "El conjunto ya tiene administrador." } };
    const usuario = await abrirFormulario();
    await elegirAna(usuario);
    await elegirConjunto(usuario);
    await usuario.press(screen.getByRole("button", { name: "Asignar conjunto" }));

    await confirmarAlerta();

    expect(await screen.findByText("El conjunto ya tiene administrador.")).toBeOnTheScreen();
    expect(screen.getByText("Parques del Sur")).toBeOnTheScreen();
    respuesta = { status: 200, data: {} };
    await usuario.press(screen.getByRole("button", { name: "Asignar conjunto" }));
    await confirmarAlerta();
    await waitFor(() => expect(asignaciones()).toHaveLength(2));
  });

  it("cancelar vuelve a la lista sin mandar nada", async () => {
    const usuario = await abrirFormulario();

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(await screen.findByRole("tab", { name: "Administradores 9" })).toBeOnTheScreen();
    expect(asignaciones()).toHaveLength(0);
  });
});
