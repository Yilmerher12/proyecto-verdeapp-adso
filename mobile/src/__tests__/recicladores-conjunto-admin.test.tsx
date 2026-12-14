import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { Alert } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pestaña «Recicladores» del detalle de un conjunto: autorizados, revocar con confirmación e invitaciones con su
//       estado.
// ¿Para qué? Revocar quita a una persona del conjunto y la notifica: sin confirmación, un toque sin querer causa daño. Y el estado de
//           cada invitación debe leerse por su palabra, no solo por el color.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado. El conjunto es único, así que el Inicio muestra su detalle.
const CONJUNTO = {
  id_conjunto_residencial: "c-a",
  nombre_conjunto: "Torres del Sol",
  nit: null,
  direccion: "Cra 80 # 12-20",
  nombre_localidad: "Kennedy",
  tiene_solicitud_pendiente: false,
  codigo_acceso: "K7M2QX",
  total_apartamentos: 100,
  apartamentos_registrados: 58,
  residentes_registrados: 70,
};

const ANA = {
  id_reciclador: "r-1",
  nombre: "Ana",
  apellidos: "Ruiz",
  correo_electronico: "ana@correo.co",
  numero_telefonico: null,
  asociacion: "Asoreciclar",
};

function invitacion(id: string, estado: string, nombre: string) {
  return {
    id,
    nombre_reciclador: nombre,
    apellidos_reciclador: "Pérez",
    correo_reciclador: `${nombre.toLowerCase()}@correo.co`,
    nombre_conjunto: "Torres del Sol",
    estado,
    created_at: null,
  };
}

let autorizados: unknown[] = [];
let invitaciones: unknown[] = [];
let respuestaAutorizados: "ok" | "error" = "ok";
let respuestaRevocar: { status: number; data?: unknown } = { status: 204 };

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "delete" && esRuta(config, "/autorizados/r-1")) {
      if (respuestaRevocar.status === 204) autorizados = [];
      return respuestaRevocar;
    }
    if (esRuta(config, "/autorizados")) {
      return respuestaAutorizados === "error"
        ? { status: 500, data: { detail: "falló" } }
        : { status: 200, data: autorizados };
    }
    if (esRuta(config, "/invitaciones")) return { status: 200, data: invitaciones };
    if (esRuta(config, "no-leidas-por-conjunto")) return { status: 200, data: [] };
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [CONJUNTO] };
    if (esRuta(config, "mis-notificaciones")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto" });
  await screen.findByText("Torres del Sol");
  const usuario = userEvent.setup();
  await usuario.press(screen.getByRole("tab", { name: /^Recicladores/ }));
  return usuario;
}

async function responderAlerta(alerta: jest.SpyInstance, texto: string) {
  const botones = (alerta.mock.calls.at(-1)?.[2] ?? []) as {
    text?: string;
    onPress?: () => void;
  }[];
  await act(async () => botones.find((b) => b.text === texto)?.onPress?.());
}

describe("Detalle del conjunto · Recicladores", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    autorizados = [ANA];
    invitaciones = [
      invitacion("i-1", "PENDIENTE", "Luis"),
      invitacion("i-2", "ACEPTADA", "Sara"),
      invitacion("i-3", "RECHAZADA", "Marta"),
    ];
    respuestaAutorizados = "ok";
    respuestaRevocar = { status: 204 };
  });

  it("lista los autorizados y las invitaciones con su estado en texto", async () => {
    await abrir();

    expect(await screen.findByText("Ana Ruiz")).toBeOnTheScreen();
    expect(screen.getByText("ana@correo.co")).toBeOnTheScreen();
    expect(screen.getByText("Asoreciclar")).toBeOnTheScreen();
    expect(screen.getByLabelText("Luis Pérez. luis@correo.co. Pendiente")).toBeOnTheScreen();
    expect(screen.getByLabelText("Sara Pérez. sara@correo.co. Aceptada")).toBeOnTheScreen();
    expect(screen.getByLabelText("Marta Pérez. marta@correo.co. Rechazada")).toBeOnTheScreen();
    expect(screen.getByText("Pendiente")).toBeOnTheScreen();
    expect(screen.getByText("Aceptada")).toBeOnTheScreen();
    expect(screen.getByText("Rechazada")).toBeOnTheScreen();
  });

  it("sin autorizados ni invitaciones, lo dice", async () => {
    autorizados = [];
    invitaciones = [];
    await abrir();

    expect(
      await screen.findByText("Todavía no tienes ningún reciclador autorizado en este conjunto."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Todavía no has enviado ninguna invitación.")).toBeOnTheScreen();
  });

  it("revocar siempre pide confirmación y no actúa si se cancela", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const usuario = await abrir();

    await usuario.press(await screen.findByLabelText("Revocar acceso de Ana Ruiz"));

    expect(alerta).toHaveBeenCalledTimes(1);
    expect(alerta.mock.calls[0][0]).toBe("¿Revocar el acceso de Ana Ruiz?");
    expect(llamadas.some((c) => c.method === "delete")).toBe(false);

    await responderAlerta(alerta, "Cancelar");
    expect(llamadas.some((c) => c.method === "delete")).toBe(false);
    expect(screen.getByText("Ana Ruiz")).toBeOnTheScreen();
  });

  it("al confirmar, revoca y la lista se actualiza", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const usuario = await abrir();

    await usuario.press(await screen.findByLabelText("Revocar acceso de Ana Ruiz"));
    await responderAlerta(alerta, "Sí, revocar");

    await waitFor(() => expect(screen.queryByText("Asoreciclar")).not.toBeOnTheScreen());
    expect(
      llamadas.some((c) => c.method === "delete" && String(c.url).endsWith("/autorizados/r-1")),
    ).toBe(true);
  });

  it("si revocar falla, muestra el motivo del servidor y conserva al reciclador", async () => {
    respuestaRevocar = { status: 400, data: { detail: "El reciclador ya no está autorizado." } };
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const usuario = await abrir();

    await usuario.press(await screen.findByLabelText("Revocar acceso de Ana Ruiz"));
    await responderAlerta(alerta, "Sí, revocar");

    expect(await screen.findByText("El reciclador ya no está autorizado.")).toBeOnTheScreen();
    expect(screen.getByText("Ana Ruiz")).toBeOnTheScreen();
  });

  it("si fallan los autorizados, ofrece «Reintentar» y las invitaciones se ven igual", async () => {
    respuestaAutorizados = "error";
    const usuario = await abrir();

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
    expect(screen.getByText("Luis Pérez")).toBeOnTheScreen();

    respuestaAutorizados = "ok";
    await usuario.press(screen.getByText("Reintentar"));
    expect(await screen.findByText("Ana Ruiz")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    autorizados = [];
    invitaciones = [];
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "/autorizados") || esRuta(config, "/invitaciones")) {
        return { status: 200, data: [] };
      }
      if (esRuta(config, "no-leidas-por-conjunto")) return { status: 200, data: [] };
      if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [CONJUNTO] };
      if (esRuta(config, "mis-notificaciones")) return { status: 200, data: [] };
      return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
    });
    await renderRouter("./src/app", { initialUrl: "/admin-conjunto" });
    await screen.findByText("Torres del Sol");
    await userEvent.setup().press(screen.getByRole("tab", { name: /^Recyclers/ }));

    expect(await screen.findByText("Authorized")).toBeOnTheScreen();
  });
});
