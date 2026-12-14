import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de los comentarios internos de un punto de acopio: abrirlos desde el detalle, verlos del más reciente al más antiguo,
//       agregar uno (arriba y sin volver a pedir la lista) y qué pasa si falla cargar o agregar.
// ¿Para qué? Los comentarios dejan constancia de por qué cambió un punto. Si agregar falla y se pierde lo escrito, o si un comentario de
//           una cuenta eliminada rompe la lista, el administrador deja de confiar en el historial.
// ¿Impacto? Se llega tocando una tarjeta y luego «Ver comentarios», como en la app; el backend está simulado.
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
const COMENTARIOS = [
  {
    id_comentario: "c-2",
    texto: "Cambió de encargado",
    created_at: "2026-12-05T15:00:00Z",
    autor: "Ana Admin",
  },
  {
    id_comentario: "c-1",
    texto: "Se registró el punto",
    created_at: "2026-12-01T15:00:00Z",
    autor: null,
  },
];

let lista: { status: number; data?: unknown } = { status: 200, data: COMENTARIOS };
let agregar: { status: number; data?: unknown } = { status: 201, data: {} };

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "p-1/comentarios")) return config.method === "post" ? agregar : lista;
    if (esRuta(config, "puntos-acopio/resumen")) {
      return { status: 200, data: { total: 1, activos: 1, de_baja: 0, localidades: [] } };
    }
    if (esRuta(config, "admin/puntos-acopio")) {
      return { status: 200, data: { items: [PUNTO], total: 1 } };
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
  await usuario.press(await screen.findByRole("button", { name: "Ver comentarios" }));
  return usuario;
}

const publicados = () =>
  llamadas.filter((c) => c.method === "post" && esRuta(c, "p-1/comentarios"));
const pedidos = () => llamadas.filter((c) => c.method === "get" && esRuta(c, "p-1/comentarios"));

describe("Comentarios de un punto de acopio", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    lista = { status: 200, data: COMENTARIOS };
    agregar = { status: 201, data: {} };
  });

  it("desde el detalle abre los comentarios, del más reciente al más antiguo, con autor y fecha", async () => {
    await abrir();

    expect(await screen.findByText("Cambió de encargado")).toBeOnTheScreen();
    expect(screen).toHavePathname("/admin-sistema/comentarios-punto");
    expect(screen.getByText(/^Ana Admin · /)).toBeOnTheScreen();
    expect(screen.getByText("Se registró el punto")).toBeOnTheScreen();
    expect(screen.getByText(/^Cuenta eliminada · /)).toBeOnTheScreen();
    expect(
      screen.getByText("Solo los ve el Administrador del Sistema y no se pueden editar ni borrar."),
    ).toBeOnTheScreen();
  });

  it("sin comentarios lo dice con amabilidad", async () => {
    lista = { status: 200, data: [] };
    await abrir();

    expect(
      await screen.findByText("Todavía no hay comentarios sobre este punto."),
    ).toBeOnTheScreen();
  });

  it("el botón de agregar está apagado mientras no hay texto", async () => {
    await abrir();
    await screen.findByText("Cambió de encargado");

    expect(screen.getByRole("button", { name: "Agregar comentario" })).toBeDisabled();
  });

  it("agrega un comentario, queda arriba y no vuelve a pedir la lista", async () => {
    agregar = {
      status: 201,
      data: {
        id_comentario: "c-3",
        texto: "Llamé al punto",
        created_at: "2026-12-10T15:00:00Z",
        autor: "Yo",
      },
    };
    const usuario = await abrir();
    await screen.findByText("Cambió de encargado");

    await usuario.type(screen.getByLabelText("Nuevo comentario"), "  Llamé al punto ", {
      skipBlur: true,
    });
    await usuario.press(screen.getByRole("button", { name: "Agregar comentario" }));

    expect(await screen.findByText("Llamé al punto")).toBeOnTheScreen();
    expect(JSON.parse(publicados()[0].data as string)).toEqual({ texto: "Llamé al punto" });
    expect(pedidos()).toHaveLength(1);
    expect(screen.getByLabelText("Nuevo comentario")).toHaveDisplayValue("");
  });

  it("si agregar falla muestra el motivo y conserva lo escrito", async () => {
    agregar = { status: 400, data: { detail: "El comentario es demasiado largo." } };
    const usuario = await abrir();
    await screen.findByText("Cambió de encargado");

    await usuario.type(screen.getByLabelText("Nuevo comentario"), "Algo", { skipBlur: true });
    await usuario.press(screen.getByRole("button", { name: "Agregar comentario" }));

    expect(await screen.findByText("El comentario es demasiado largo.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Nuevo comentario")).toHaveDisplayValue("Algo");
  });

  it("si falla cargar ofrece «Reintentar» y vuelve a pedir", async () => {
    lista = { status: 500 };
    const usuario = await abrir();
    const reintentar = await screen.findByRole("button", { name: "Reintentar" });

    lista = { status: 200, data: COMENTARIOS };
    await usuario.press(reintentar);

    expect(await screen.findByText("Cambió de encargado")).toBeOnTheScreen();
    await waitFor(() => expect(pedidos().length).toBeGreaterThan(1));
  });

  it("abierta sin pasar por la lista dice que el punto ya no está disponible", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular(() => ({ status: 200, data: perfilDePrueba({ role_id: 1 }) }));
    await renderRouter("./src/app", { initialUrl: "/admin-sistema/comentarios-punto?id=otro" });

    expect(await screen.findByText("Este punto ya no está disponible.")).toBeOnTheScreen();
  });
});
