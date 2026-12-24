import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pestaña «Desvinculaciones» de Solicitudes: la lista, aprobar y rechazar con su confirmación, el motivo obligatorio
//       al rechazar, el número de pendientes que baja y qué pasa si el backend rechaza.
// ¿Para qué? Aprobar hace que un administrador deje de administrar un conjunto; rechazar sin explicar deja a esa persona sin saber por
//           qué. Las dos cosas se cuidan aquí.
// ¿Impacto? Se llega tocando la pestaña, como en la app; el backend está simulado y las peticiones se anotan.
const solicitud = (n: number, extra: Record<string, unknown> = {}) => ({
  id: `d-${n}`,
  id_conjunto_residencial: `c-${n}`,
  nombre_conjunto: n === 1 ? "Torres del Sol" : "Villa Verde",
  id_administrador: `a-${n}`,
  nombre_administrador: n === 1 ? "Ana" : "Luis",
  apellidos_administrador: n === 1 ? "Pérez" : "Rojas",
  motivo: n === 1 ? "Me mudé a otra ciudad." : null,
  estado: "PENDIENTE",
  created_at: "2026-12-01T15:00:00Z",
  ...extra,
});

let lista: unknown[] = [];
let resolver: { status: number; data: unknown } = { status: 200, data: { message: "ok" } };
let falla = false;

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "/resolver")) {
      if (resolver.status === 200) lista = lista.slice(1);
      return resolver;
    }
    if (esRuta(config, "solicitudes-desvinculacion")) {
      return falla ? { status: 500 } : { status: 200, data: lista };
    }
    if (esRuta(config, "novedades-enviadas/soporte")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
    if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
    return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-sistema/solicitudes" });
  const usuario = userEvent.setup();
  await usuario.press(await screen.findByRole("tab", { name: /^Desvinculaciones/ }));
  return usuario;
}

const resoluciones = () => llamadas.filter((c) => c.method === "post" && esRuta(c, "/resolver"));

describe("Solicitudes del Administrador del Sistema: Desvinculaciones", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    lista = [solicitud(1), solicitud(2)];
    resolver = { status: 200, data: { message: "ok" } };
    falla = false;
  });

  it("muestra el conjunto, quién lo pide y su motivo, o «Sin motivo indicado»", async () => {
    await abrir();

    expect(await screen.findByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByText("Ana Pérez pide dejar de administrarlo.")).toBeOnTheScreen();
    expect(screen.getByText("Me mudé a otra ciudad.")).toBeOnTheScreen();
    expect(screen.getByText("Villa Verde")).toBeOnTheScreen();
    expect(screen.getByText("Sin motivo indicado")).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Aprobar la solicitud de Ana Pérez" }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Rechazar la solicitud de Luis Rojas" }),
    ).toBeOnTheScreen();
  });

  it("la pestaña dice cuántas faltan", async () => {
    await abrir();

    expect(await screen.findByRole("tab", { name: "Desvinculaciones 2" })).toBeOnTheScreen();
  });

  it("sin solicitudes lo dice con amabilidad", async () => {
    lista = [];
    await abrir();

    expect(await screen.findByText("Todavía no hay solicitudes pendientes.")).toBeOnTheScreen();
  });

  it("si falla ofrece «Reintentar» y vuelve a pedir", async () => {
    falla = true;
    const usuario = await abrir();
    const reintentar = await screen.findByRole("button", { name: "Reintentar" });

    falla = false;
    await usuario.press(reintentar);

    expect(await screen.findByText("Torres del Sol")).toBeOnTheScreen();
  });

  it("si falla al deslizar con la lista a la vista, la conserva y avisa que no se actualizó", async () => {
    await abrir();
    await screen.findByText("Torres del Sol");
    expect(screen.queryByText(/No se pudo actualizar/)).toBeNull();

    falla = true;
    await act(async () => {
      screen.getByTestId("lista-desvinculaciones").props.refreshControl.props.onRefresh();
    });

    expect(await screen.findByText(/No se pudo actualizar/)).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
  });

  it("aprobar pide confirmación, nombra a quién afecta y cancelar no envía nada", async () => {
    const usuario = await abrir();
    await screen.findByText("Torres del Sol");

    await usuario.press(screen.getByRole("button", { name: "Aprobar la solicitud de Ana Pérez" }));
    expect(screen.getByText("¿Aprobar la solicitud?")).toBeOnTheScreen();
    expect(screen.getByText("Ana Pérez dejará de administrar Torres del Sol.")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(resoluciones()).toHaveLength(0);
    expect(screen.queryByText("¿Aprobar la solicitud?")).not.toBeOnTheScreen();
  });

  it("confirmar aprobar envía aprobar y quita la tarjeta con su aviso", async () => {
    const usuario = await abrir();
    await screen.findByText("Torres del Sol");

    await usuario.press(screen.getByRole("button", { name: "Aprobar la solicitud de Ana Pérez" }));
    await usuario.press(screen.getByRole("button", { name: "Sí, aprobar" }));

    expect(await screen.findByText("Solicitud aprobada.")).toBeOnTheScreen();
    expect(resoluciones()).toHaveLength(1);
    expect(resoluciones()[0].url).toBe(
      "/api/v1/admin-conjunto/solicitudes-desvinculacion/d-1/resolver",
    );
    expect(JSON.parse(resoluciones()[0].data)).toEqual({ aprobar: true, motivo_rechazo: null });
    await waitFor(() => expect(screen.queryByText("Torres del Sol")).not.toBeOnTheScreen());
    expect(screen.getByText("Villa Verde")).toBeOnTheScreen();
  });

  it("rechazar no se puede enviar sin escribir el motivo", async () => {
    const usuario = await abrir();
    await screen.findByText("Torres del Sol");

    await usuario.press(screen.getByRole("button", { name: "Rechazar la solicitud de Ana Pérez" }));

    expect(screen.getByText("Ana Pérez seguirá administrando Torres del Sol.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Rechazar solicitud" })).toBeDisabled();
    await usuario.type(screen.getByLabelText("Motivo del rechazo *"), "   ");
    expect(screen.getByRole("button", { name: "Rechazar solicitud" })).toBeDisabled();
    expect(resoluciones()).toHaveLength(0);
  });

  it("rechazar con motivo envía el motivo sin espacios y quita la tarjeta", async () => {
    const usuario = await abrir();
    await screen.findByText("Torres del Sol");

    await usuario.press(screen.getByRole("button", { name: "Rechazar la solicitud de Ana Pérez" }));
    await usuario.type(
      screen.getByLabelText("Motivo del rechazo *"),
      " Aún no hay quien lo reemplace. ",
    );
    await usuario.press(screen.getByRole("button", { name: "Rechazar solicitud" }));

    expect(await screen.findByText("Solicitud rechazada.")).toBeOnTheScreen();
    expect(JSON.parse(resoluciones()[0].data)).toEqual({
      aprobar: false,
      motivo_rechazo: "Aún no hay quien lo reemplace.",
    });
    await waitFor(() => expect(screen.queryByText("Torres del Sol")).not.toBeOnTheScreen());
  });

  it("baja el número de pendientes de la barra al resolver", async () => {
    const usuario = await abrir();
    await screen.findByText("Torres del Sol");
    // Dos desvinculaciones y cero consultas de soporte: el botón de la barra dice 2.
    expect(await screen.findByText("2")).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Aprobar la solicitud de Ana Pérez" }));
    await usuario.press(screen.getByRole("button", { name: "Sí, aprobar" }));

    expect(await screen.findByText("1")).toBeOnTheScreen();
  });

  it("si el servidor rechaza muestra su motivo en la ventana, conserva lo escrito y deja reintentar", async () => {
    resolver = { status: 400, data: { detail: "La solicitud ya fue atendida." } };
    const usuario = await abrir();
    await screen.findByText("Torres del Sol");

    await usuario.press(screen.getByRole("button", { name: "Rechazar la solicitud de Ana Pérez" }));
    await usuario.type(screen.getByLabelText("Motivo del rechazo *"), "No procede");
    await usuario.press(screen.getByRole("button", { name: "Rechazar solicitud" }));

    expect(await screen.findByText("La solicitud ya fue atendida.")).toBeOnTheScreen();
    expect(screen.getByDisplayValue("No procede")).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();

    resolver = { status: 200, data: { message: "ok" } };
    await usuario.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Solicitud rechazada.")).toBeOnTheScreen();
  });
});
