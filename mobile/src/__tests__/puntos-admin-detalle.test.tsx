import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del detalle de un punto de acopio del Administrador del Sistema: abrirlo desde la lista, ver su ficha en la variante de
//       gestión y dar de baja, reactivar o eliminar siempre con confirmación.
// ¿Para qué? Las tres acciones cambian lo que ven residentes y recicladores (y eliminar no se deshace): estas pruebas cuidan que siempre
//           se confirme, que la ventana avise lo que pasa y que un error del servidor no cierre la ventana.
// ¿Impacto? Se llega tocando una tarjeta de la lista, como en la app; el backend está simulado y las peticiones se anotan.
const PUNTO = {
  id_punto_acopio: "p-1",
  nombre: "ECA Kennedy",
  direccion: "Carrera 84 # 11A-34",
  id_localidad: 8,
  nombre_localidad: "Kennedy",
  nombre_encargado: null,
  telefono_contacto: null,
  url_foto: null,
  correo_contacto: null,
  activo: true,
};

let item: Record<string, unknown> = PUNTO;
let rechazo: { status: number; data: unknown } | null = null;

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method !== "get" && esRuta(config, "admin/puntos-acopio/p-1")) {
      return rechazo ?? { status: 204, data: null };
    }
    if (esRuta(config, "puntos-acopio/resumen")) {
      return { status: 200, data: { total: 1, activos: 1, de_baja: 0, localidades: [] } };
    }
    if (esRuta(config, "admin/puntos-acopio")) {
      return { status: 200, data: { items: [item], total: 1 } };
    }
    if (esRuta(config, "novedades-enviadas/soporte")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "solicitudes-desvinculacion")) return { status: 200, data: [] };
    if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
    if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
    return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-sistema/puntos" });
  const usuario = userEvent.setup();
  await usuario.press(await screen.findByLabelText(/^ECA Kennedy, /));
  await screen.findByText("Dirección");
  return usuario;
}

async function elegirDelMenu(usuario: Awaited<ReturnType<typeof abrir>>, opcion: string) {
  await usuario.press(screen.getByRole("button", { name: "Más acciones" }));
  await usuario.press(await screen.findByRole("button", { name: opcion }));
}

const cambios = () => llamadas.filter((c) => c.method !== "get" && esRuta(c, "puntos-acopio/p-1"));

describe("Detalle de un punto de acopio del Administrador del Sistema", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    item = PUNTO;
    rechazo = null;
  });

  it("al tocar la tarjeta abre la ficha con su estado, «Editar» y el menú de gestión", async () => {
    const usuario = await abrir();

    expect(screen).toHavePathname("/admin-sistema/punto");
    expect(screen.getByText("Carrera 84 # 11A-34")).toBeOnTheScreen();
    expect(screen.getByText("Activo")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Editar" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Cómo llegar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Copiar dirección" })).toBeNull();
    await usuario.press(screen.getByRole("button", { name: "Más acciones" }));
    expect(await screen.findByRole("button", { name: "Dar de baja" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Eliminar definitivamente" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reactivar" })).toBeNull();
  });

  it("sin teléfono ni encargado usa los textos de gestión, sin la línea de la UAESP", async () => {
    await abrir();

    expect(screen.getByText("Sin teléfono")).toBeOnTheScreen();
    expect(screen.getByText("Sin encargado")).toBeOnTheScreen();
    expect(screen.queryByText(/UAESP/)).not.toBeOnTheScreen();
  });

  it("dar de baja pide confirmación, y cancelar no envía nada", async () => {
    const usuario = await abrir();

    await elegirDelMenu(usuario, "Dar de baja");

    expect(await screen.findByText("¿Dar de baja «ECA Kennedy»?")).toBeOnTheScreen();
    expect(screen.getByText(/Dejará de aparecer en el directorio/)).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(cambios()).toHaveLength(0);
    expect(screen.queryByText("¿Dar de baja «ECA Kennedy»?")).not.toBeOnTheScreen();
  });

  it("confirmar la baja usa DELETE, vuelve a la lista y la lista dice qué pasó", async () => {
    const usuario = await abrir();

    await elegirDelMenu(usuario, "Dar de baja");
    await usuario.press(await screen.findByRole("button", { name: "Sí, dar de baja" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/puntos"));
    expect(cambios()).toHaveLength(1);
    expect(cambios()[0].method).toBe("delete");
    expect(cambios()[0].url).toBe("/api/v1/admin/puntos-acopio/p-1");
    expect(
      await screen.findByText("Punto dado de baja.", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it("un punto de baja ofrece «Reactivar» y no «Dar de baja»", async () => {
    item = { ...PUNTO, activo: false };
    const usuario = await abrir();

    expect(screen.getByText("De baja")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Dar de baja" })).not.toBeOnTheScreen();
    await elegirDelMenu(usuario, "Reactivar");
    expect(await screen.findByText("¿Reactivar «ECA Kennedy»?")).toBeOnTheScreen();
    await usuario.press(await screen.findByRole("button", { name: "Sí, reactivar" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/puntos"));
    expect(cambios()[0].method).toBe("post");
    expect(cambios()[0].url).toBe("/api/v1/admin/puntos-acopio/p-1/reactivar");
  });

  it("eliminar avisa que no se puede deshacer, sugiere dar de baja y usa /definitivo", async () => {
    const usuario = await abrir();

    await elegirDelMenu(usuario, "Eliminar definitivamente");

    expect(await screen.findByText("¿Eliminar «ECA Kennedy» definitivamente?")).toBeOnTheScreen();
    expect(screen.getByText(/no se puede deshacer/)).toBeOnTheScreen();
    expect(screen.getByText(/mejor dalo de baja/)).toBeOnTheScreen();
    await usuario.press(await screen.findByRole("button", { name: "Sí, eliminar" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/puntos"));
    expect(cambios()[0].method).toBe("delete");
    expect(cambios()[0].url).toBe("/api/v1/admin/puntos-acopio/p-1/definitivo");
    expect(
      await screen.findByText("Punto eliminado definitivamente.", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it("si el servidor rechaza muestra su motivo en la ventana, que no se cierra, y deja reintentar", async () => {
    rechazo = { status: 400, data: { detail: "El punto ya fue eliminado." } };
    const usuario = await abrir();

    await elegirDelMenu(usuario, "Dar de baja");
    await usuario.press(await screen.findByRole("button", { name: "Sí, dar de baja" }));

    expect(await screen.findByText("El punto ya fue eliminado.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/admin-sistema/punto");

    rechazo = null;
    await usuario.press(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/puntos"));
  });

  it("abierto sin pasar por la lista dice que ya no está disponible", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular(() => ({ status: 200, data: perfilDePrueba({ role_id: 1 }) }));
    await renderRouter("./src/app", { initialUrl: "/admin-sistema/punto?id=otro" });

    expect(await screen.findByText("Este punto ya no está disponible.")).toBeOnTheScreen();
  });
});
