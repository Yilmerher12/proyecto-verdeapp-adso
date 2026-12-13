import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de las invitaciones del Inicio del Reciclador: se muestran compactas, «Aceptar» y «Rechazar» responden al servidor
//       y vuelven a cargar, y un fallo se explica dentro de la tarjeta sin perder la invitación.
// ¿Para qué? Aceptar es lo que le da conjuntos al Reciclador: tiene que funcionar y, si falla, poder reintentarse.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado (con estado: al responder, la invitación sale de la lista).
const invitacion = (id: string, nombre: string) => ({
  id,
  nombre_conjunto: nombre,
  direccion_conjunto: `Calle ${id} # 1-2`,
  invitado_por_nombre: "Laura Gómez",
  estado: "PENDIENTE",
});
const CONJUNTO = {
  id_conjunto_residencial: "c-1",
  nombre_conjunto: "Torres del Sol",
  direccion: "Cra 80 # 12-20",
  nombre_localidad: "Kennedy",
};

type Opciones = { falla?: { status: number; detail?: string } };

async function abrir(pendientes: ReturnType<typeof invitacion>[], opciones: Opciones = {}) {
  let invitaciones = [...pendientes];
  let conjuntos: unknown[] = [];
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "invitaciones/") && config.method === "post") {
      if (opciones.falla) {
        return { status: opciones.falla.status, data: { detail: opciones.falla.detail } };
      }
      const id = String(config.url).split("/invitaciones/")[1].split("/")[0];
      const aceptar = JSON.parse(String(config.data)).aceptar;
      invitaciones = invitaciones.filter((i) => i.id !== id);
      if (aceptar) conjuntos = [CONJUNTO];
      return { status: 200, data: {} };
    }
    if (esRuta(config, "mis-invitaciones")) return { status: 200, data: invitaciones };
    if (esRuta(config, "mis-conjuntos-autorizados")) return { status: 200, data: conjuntos };
    if (esRuta(config, "mi-estado-reciclador")) return { status: 200, data: [] };
    if (esRuta(config, "mias/ultimas")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 3 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/reciclador" });
}

const respuestas = () => llamadas.filter((c) => esRuta(c, "invitaciones/") && c.method === "post");

describe("Inicio del Reciclador · invitaciones", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("muestra cada invitación con el conjunto, la dirección y quién invita", async () => {
    await abrir([invitacion("i1", "Torres del Sol"), invitacion("i2", "Villa Verde")]);

    expect(await screen.findByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByText("Villa Verde")).toBeOnTheScreen();
    expect(screen.getByText("Calle i1 # 1-2")).toBeOnTheScreen();
    expect(screen.getAllByText("Invitado por Laura Gómez")).toHaveLength(2);
  });

  it("sin invitaciones no dibuja nada de invitaciones", async () => {
    await abrir([]);
    await screen.findByText("Sin conjuntos autorizados");

    expect(screen.queryByText(/Invitado por/)).toBeNull();
    expect(screen.queryByRole("button", { name: /Aceptar/ })).toBeNull();
  });

  it("las invitaciones se ven aunque todavía no tenga conjuntos", async () => {
    await abrir([invitacion("i1", "Torres del Sol")]);

    expect(await screen.findByText("Invitado por Laura Gómez")).toBeOnTheScreen();
    expect(screen.getByText("Sin conjuntos autorizados")).toBeOnTheScreen();
  });

  it("«Aceptar» responde que sí y el conjunto pasa a «Mis conjuntos»", async () => {
    await abrir([invitacion("i1", "Torres del Sol")]);

    await userEvent.press(
      await screen.findByRole("button", { name: "Aceptar la invitación a Torres del Sol" }),
    );

    await waitFor(() => expect(screen.queryByText(/Invitado por/)).toBeNull());
    expect(await screen.findByText("Cra 80 # 12-20 · Kennedy")).toBeOnTheScreen();
    const enviada = respuestas()[0];
    expect(String(enviada.url)).toContain("/invitaciones/i1/responder");
    expect(JSON.parse(String(enviada.data))).toEqual({ aceptar: true });
  });

  it("«Rechazar» responde que no y la invitación desaparece sin dar un conjunto", async () => {
    await abrir([invitacion("i1", "Torres del Sol")]);

    await userEvent.press(
      await screen.findByRole("button", { name: "Rechazar la invitación a Torres del Sol" }),
    );

    await waitFor(() => expect(screen.queryByText(/Invitado por/)).toBeNull());
    expect(JSON.parse(String(respuestas()[0].data))).toEqual({ aceptar: false });
    expect(await screen.findByText("Sin conjuntos autorizados")).toBeOnTheScreen();
  });

  it("si el servidor rechaza, muestra el motivo en la tarjeta y deja reintentar", async () => {
    await abrir([invitacion("i1", "Torres del Sol")], {
      falla: { status: 400, detail: "La invitación ya no está vigente." },
    });

    await userEvent.press(
      await screen.findByRole("button", { name: "Aceptar la invitación a Torres del Sol" }),
    );

    expect(await screen.findByText("La invitación ya no está vigente.")).toBeOnTheScreen();
    expect(screen.getByText("Invitado por Laura Gómez")).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Aceptar la invitación a Torres del Sol" }),
    ).toBeEnabled();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir([invitacion("i1", "Torres del Sol")]);

    expect(await screen.findByText("Invited by Laura Gómez")).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Decline the invitation to Torres del Sol" }),
    ).toBeOnTheScreen();
  });
});
