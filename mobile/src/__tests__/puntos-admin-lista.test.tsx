import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { avisarCambioDePuntos } from "@/puntos/admin";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la lista «Puntos» del Administrador del Sistema: las pestañas de estado, las tarjetas con su estado, el buscador,
//       el filtro de localidad, los estados vacío y de error y el aviso que llega de las otras pantallas.
// ¿Para qué? Un filtro que no llega al backend muestra puntos que no son, y un punto de baja que no se distingue de uno activo hace que
//           el administrador crea que los demás roles lo ven.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado; las peticiones se anotan para revisar los filtros enviados.
const punto = (n: number, extra: Record<string, unknown> = {}) => ({
  id_punto_acopio: `p-${n}`,
  nombre: `ECA ${n}`,
  direccion: `Carrera ${n} # 1-2`,
  id_localidad: 8,
  nombre_localidad: "Kennedy",
  nombre_encargado: null,
  telefono_contacto: null,
  url_foto: null,
  correo_contacto: null,
  activo: true,
  ...extra,
});

const RESUMEN = {
  total: 9,
  activos: 7,
  de_baja: 2,
  localidades: [
    { id_localidad: 8, nombre_localidad: "Kennedy" },
    { id_localidad: 11, nombre_localidad: "Suba" },
  ],
};

let respuesta: { status: number; data?: unknown } = { status: 200, data: { items: [], total: 0 } };

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "puntos-acopio/resumen")) return { status: 200, data: RESUMEN };
    if (esRuta(config, "admin/puntos-acopio")) return respuesta;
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
  return userEvent.setup();
}

const pedidas = () =>
  llamadas.filter((c) => c.url === "/api/v1/admin/puntos-acopio" && c.method === "get");

describe("Puntos de acopio del Administrador del Sistema: lista", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    respuesta = {
      status: 200,
      data: {
        items: [punto(1), punto(2, { activo: false, nombre_localidad: "Suba" })],
        total: 2,
      },
    };
  });

  it("muestra cada punto con su dirección, localidad y estado", async () => {
    await abrir();

    expect(await screen.findByText("ECA 1")).toBeOnTheScreen();
    expect(screen.getByText("Carrera 1 # 1-2")).toBeOnTheScreen();
    // En «Activos» la etiqueta «Activo» no se repite en cada tarjeta, pero el lector de pantalla la sigue diciendo.
    expect(screen.queryByText("Activo")).toBeNull();
    expect(screen.getByLabelText("ECA 1, Carrera 1 # 1-2, Kennedy, Activo")).toBeOnTheScreen();
    expect(screen.getByLabelText("ECA 2, Carrera 2 # 1-2, Suba, De baja")).toBeOnTheScreen();
  });

  it("las pestañas llevan el número de cada estado y empiezan en «Activos»", async () => {
    await abrir();
    await screen.findByText("ECA 1");

    expect(screen.getByRole("tab", { name: "Activos 7", selected: true })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "De baja 2" })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Todos 9" })).toBeOnTheScreen();
    expect(pedidas()[0].params).toEqual({ limit: 20, offset: 0, estado: "activos" });
  });

  it("filtra por estado y manda el estado al servidor", async () => {
    const usuario = await abrir();
    await screen.findByText("ECA 1");

    await usuario.press(screen.getByRole("tab", { name: "Todos 9" }));

    await waitFor(() => expect(pedidas().at(-1)?.params?.estado).toBe("todos"));
    expect(screen.getByRole("tab", { name: "Todos 9", selected: true })).toBeOnTheScreen();
    expect(await screen.findByText("Activo")).toBeOnTheScreen();
  });

  it("filtra por localidad con solo las localidades que tienen puntos", async () => {
    const usuario = await abrir();
    await screen.findByText("ECA 1");

    await usuario.press(screen.getByRole("button", { name: /Localidad/ }));
    expect(await screen.findByRole("radio", { name: "Suba" })).toBeOnTheScreen();
    expect(screen.queryByRole("radio", { name: "Chapinero" })).not.toBeOnTheScreen();
    await usuario.press(screen.getByRole("radio", { name: "Suba" }));

    await waitFor(() => expect(pedidas().at(-1)?.params?.id_localidad).toBe(11));
  });

  it("busca por texto después de dejar de escribir, sin pedir en cada tecla", async () => {
    const usuario = await abrir();
    await screen.findByText("ECA 1");
    const antes = pedidas().length;

    await usuario.type(screen.getByLabelText("Buscar por nombre o dirección"), "  suba ");

    await waitFor(() => expect(pedidas().at(-1)?.params?.q).toBe("suba"), { timeout: 4000 });
    expect(pedidas().length - antes).toBe(1);
  });

  it("sin puntos lo dice con amabilidad", async () => {
    respuesta = { status: 200, data: { items: [], total: 0 } };
    const usuario = await abrir();

    await usuario.press(await screen.findByRole("tab", { name: "Todos 9" }));

    expect(
      await screen.findByText("Todavía no hay puntos de acopio registrados."),
    ).toBeOnTheScreen();
  });

  it("con un filtro y sin resultados dice que ninguno coincide", async () => {
    const usuario = await abrir();
    await screen.findByText("ECA 1");

    respuesta = { status: 200, data: { items: [], total: 0 } };
    await usuario.type(screen.getByLabelText("Buscar por nombre o dirección"), "zzz");

    expect(
      await screen.findByText("Ningún punto coincide con tu búsqueda.", {}, { timeout: 4000 }),
    ).toBeOnTheScreen();
  });

  it("«Activos» vacío habiendo puntos de baja no habla de la búsqueda", async () => {
    respuesta = { status: 200, data: { items: [], total: 0 } };
    await abrir();

    expect(await screen.findByText("Todavía no hay puntos de acopio activos.")).toBeOnTheScreen();
    expect(screen.queryByText("Ningún punto coincide con tu búsqueda.")).toBeNull();
  });

  it("«De baja» sin ningún punto de baja lo dice, en vez de decir que nada coincide", async () => {
    const usuario = await abrir();
    await screen.findByText("ECA 1");

    respuesta = { status: 200, data: { items: [], total: 0 } };
    await usuario.press(screen.getByRole("tab", { name: "De baja 2" }));

    expect(await screen.findByText("Todavía no hay puntos de acopio de baja.")).toBeOnTheScreen();
    expect(screen.getByText("Cuando des de baja un punto, aparecerá aquí.")).toBeOnTheScreen();
    expect(screen.queryByText("Ningún punto coincide con tu búsqueda.")).toBeNull();
  });

  it("si falla ofrece «Reintentar» y vuelve a pedir", async () => {
    respuesta = { status: 500 };
    const usuario = await abrir();
    const reintentar = await screen.findByRole("button", { name: "Reintentar" });

    respuesta = { status: 200, data: { items: [punto(1)], total: 1 } };
    await usuario.press(reintentar);

    expect(await screen.findByText("ECA 1")).toBeOnTheScreen();
  });

  it("dice qué pasó cuando otra pantalla avisa un cambio y vuelve a pedir la lista y el resumen", async () => {
    await abrir();
    await screen.findByText("ECA 1");
    const antes = pedidas().length;

    await act(async () => avisarCambioDePuntos("Punto de acopio creado."));

    expect(await screen.findByText("Punto de acopio creado.")).toBeOnTheScreen();
    await waitFor(() => expect(pedidas().length).toBeGreaterThan(antes));
  });
});
