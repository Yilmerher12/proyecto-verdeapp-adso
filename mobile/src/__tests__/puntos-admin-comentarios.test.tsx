import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de las notas internas de un punto de acopio: abrirlas desde el detalle, verlas de la más reciente a la más antigua,
//       escribir una en la hoja (queda arriba sin volver a pedir la lista), descartarla y qué pasa si falla cargar o guardar.
// ¿Para qué? Las notas dejan constancia de por qué cambió un punto. Si guardar o cerrar la hoja pierde lo escrito sin avisar, o si una
//           nota de una cuenta eliminada rompe la lista, el administrador deja de confiar en el historial.
// ¿Impacto? Se llega tocando una tarjeta y luego «Notas internas», como en la app; el backend está simulado.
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
  await usuario.press(await screen.findByRole("button", { name: "Notas internas" }));
  return usuario;
}

const publicados = () =>
  llamadas.filter((c) => c.method === "post" && esRuta(c, "p-1/comentarios"));
const pedidos = () => llamadas.filter((c) => c.method === "get" && esRuta(c, "p-1/comentarios"));

describe("Notas internas de un punto de acopio", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    lista = { status: 200, data: COMENTARIOS };
    agregar = { status: 201, data: {} };
  });

  it("desde el detalle abre las notas, de la más reciente a la más antigua, con autor, fecha y hora", async () => {
    await abrir();

    expect(await screen.findByText("Cambió de encargado")).toBeOnTheScreen();
    expect(screen).toHavePathname("/admin-sistema/comentarios-punto");
    expect(screen.getByText(/^Ana Admin · .+:00/)).toBeOnTheScreen();
    expect(screen.getByText("Se registró el punto")).toBeOnTheScreen();
    expect(screen.getByText(/^Cuenta eliminada · /)).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Solo las ven los administradores del sistema. No se pueden editar ni borrar.",
      ),
    ).toBeOnTheScreen();
  });

  it("sin notas lo dice con amabilidad", async () => {
    lista = { status: 200, data: [] };
    await abrir();

    expect(await screen.findByText("Todavía no hay notas sobre este punto.")).toBeOnTheScreen();
  });

  async function escribir(texto?: string) {
    const usuario = await abrir();
    await screen.findByText("Cambió de encargado");
    await usuario.press(screen.getByRole("button", { name: "+ Nueva nota" }));
    if (texto) {
      await usuario.type(await screen.findByLabelText("Nota"), texto, { skipBlur: true });
    }
    return usuario;
  }

  it("«Guardar» está apagado mientras no hay texto", async () => {
    await escribir();

    expect(await screen.findByRole("button", { name: "Guardar" })).toBeDisabled();
    expect(screen.getByText("0 / 1000")).toBeOnTheScreen();
  });

  it("guarda una nota, cierra la hoja, queda arriba y no vuelve a pedir la lista", async () => {
    agregar = {
      status: 201,
      data: {
        id_comentario: "c-3",
        texto: "Llamé al punto",
        created_at: "2026-12-10T15:00:00Z",
        autor: "Yo",
      },
    };
    const usuario = await escribir("  Llamé al punto ");

    await usuario.press(screen.getByRole("button", { name: "Guardar" }));
    await usuario.press(await screen.findByRole("button", { name: "Sí, guardar" }));

    expect(await screen.findByText("Llamé al punto")).toBeOnTheScreen();
    expect(JSON.parse(publicados()[0].data as string)).toEqual({ texto: "Llamé al punto" });
    expect(pedidos()).toHaveLength(1);
    await waitFor(() => expect(screen.queryByLabelText("Nota")).not.toBeOnTheScreen());
  });

  it("si guardar falla muestra el motivo y conserva lo escrito", async () => {
    agregar = { status: 400, data: { detail: "La nota es demasiado larga." } };
    const usuario = await escribir("Algo");

    await usuario.press(screen.getByRole("button", { name: "Guardar" }));
    await usuario.press(await screen.findByRole("button", { name: "Sí, guardar" }));

    expect(await screen.findByText("La nota es demasiado larga.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Nota")).toHaveDisplayValue("Algo");
  });

  it("«Guardar» pregunta antes y «Seguir escribiendo» no envía nada", async () => {
    const usuario = await escribir("Algo");

    await usuario.press(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("Después no se puede editar ni borrar.")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Seguir escribiendo" }));

    expect(screen.getByLabelText("Nota")).toHaveDisplayValue("Algo");
    expect(publicados()).toHaveLength(0);
  });

  it("cerrar sin texto no pregunta", async () => {
    const usuario = await escribir();

    await usuario.press(await screen.findByRole("button", { name: "Cerrar" }));

    expect(screen.queryByText("¿Descartar la nota?")).not.toBeOnTheScreen();
    expect(screen.queryByLabelText("Nota")).not.toBeOnTheScreen();
  });

  it("cerrar con texto pregunta: «Seguir escribiendo» lo conserva y «Descartar» lo borra", async () => {
    const usuario = await escribir("Algo");

    await usuario.press(screen.getByRole("button", { name: "Cerrar" }));
    await usuario.press(await screen.findByRole("button", { name: "Seguir escribiendo" }));
    expect(screen.getByLabelText("Nota")).toHaveDisplayValue("Algo");

    await usuario.press(screen.getByRole("button", { name: "Cerrar" }));
    await usuario.press(await screen.findByRole("button", { name: "Descartar" }));
    await waitFor(() => expect(screen.queryByLabelText("Nota")).not.toBeOnTheScreen());
    expect(publicados()).toHaveLength(0);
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
