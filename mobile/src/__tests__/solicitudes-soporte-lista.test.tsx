import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pantalla «Solicitudes» del Administrador del Sistema: la lista de consultas de soporte con sus filtros de
//       estado y prioridad, los estados vacío y de error, y la pestaña «Desvinculaciones».
// ¿Para qué? Un filtro que no llega al backend muestra consultas que no son, y una tarjeta sin su estado o su conjunto obliga al
//           administrador a abrir cada una para saber a quién atender.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado; las peticiones se anotan para revisar los filtros enviados.
const consulta = (n: number, extra: Record<string, unknown> = {}) => ({
  id: `s-${n}`,
  origen: "SOPORTE",
  nombre_autor: `Autor ${n}`,
  nombre_conjunto: n === 2 ? null : "Torres del Sol",
  texto: `No puedo entrar a la app ${n}`,
  url_imagen: null,
  estado: n === 2 ? "EN_REVISION" : "NUEVA",
  prioridad: n === 1 ? "ALTA" : "MEDIA",
  respuesta: null,
  respondida_at: null,
  created_at: "2026-12-01T15:00:00Z",
  ...extra,
});

let respuesta: { status: number; data?: unknown } = {
  status: 200,
  data: { items: [consulta(1), consulta(2)], total: 2 },
};

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "novedades-enviadas/soporte")) {
      return config.params?.limit === 1
        ? { status: 200, data: { items: [], total: 0 } }
        : respuesta;
    }
    if (esRuta(config, "solicitudes-desvinculacion")) return { status: 200, data: [] };
    if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
    if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
    return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-sistema/solicitudes" });
}

const pedidasDeLista = () =>
  llamadas.filter((c) => esRuta(c, "novedades-enviadas/soporte") && c.params?.limit === 20);

describe("Solicitudes del Administrador del Sistema: Soporte", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    respuesta = { status: 200, data: { items: [consulta(1), consulta(2)], total: 2 } };
  });

  it("muestra las consultas con autor, conjunto, estado y prioridad", async () => {
    await abrir();

    expect(await screen.findByText("Autor 1")).toBeOnTheScreen();
    expect(screen.getByText("Autor 2")).toBeOnTheScreen();
    expect(screen.getByText("No puedo entrar a la app 1")).toBeOnTheScreen();
    expect(screen.getAllByText("Torres del Sol")).toHaveLength(1);
    // La 2 no tiene conjunto: su fila no dibuja esa línea.
    expect(screen.queryByText("Sin conjunto")).not.toBeOnTheScreen();
    expect(screen.getByText("Nueva")).toBeOnTheScreen();
    expect(screen.getByText("En revisión")).toBeOnTheScreen();
    expect(screen.getByText("Prioridad alta")).toBeOnTheScreen();
    expect(screen.getByText("Prioridad media")).toBeOnTheScreen();
  });

  it("empieza en «Pendientes» y «Prioridad: todas», sin mandar filtros", async () => {
    await abrir();
    await screen.findByText("Autor 1");

    const lista = pedidasDeLista();
    expect(lista[0].params).toEqual({ limit: 20, offset: 0 });
    expect(screen.getByRole("button", { name: "Estado: Pendientes" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Prioridad: Prioridad: todas" })).toBeOnTheScreen();
  });

  it("manda el estado y la prioridad elegidos y reinicia la lista", async () => {
    const usuario = userEvent.setup();
    await abrir();
    await screen.findByText("Autor 1");

    await usuario.press(screen.getByRole("button", { name: /^Estado:/ }));
    await usuario.press(screen.getByRole("radio", { name: "Resueltas" }));
    await waitFor(() => expect(pedidasDeLista().at(-1)?.params?.estado).toBe("RESUELTA"));

    await usuario.press(screen.getByRole("button", { name: /^Prioridad:/ }));
    await usuario.press(screen.getByRole("radio", { name: "Prioridad alta" }));
    await waitFor(() =>
      expect(pedidasDeLista().at(-1)?.params).toEqual({
        estado: "RESUELTA",
        prioridad: "ALTA",
        limit: 20,
        offset: 0,
      }),
    );
    expect(screen.getByRole("button", { name: "Estado: Resueltas" })).toBeOnTheScreen();
  });

  it("sin consultas dice que no hay pendientes", async () => {
    respuesta = { status: 200, data: { items: [], total: 0 } };
    await abrir();

    expect(
      await screen.findByText("Todavía no hay consultas de soporte pendientes."),
    ).toBeOnTheScreen();
  });

  it("con un filtro y sin resultados dice que ninguna coincide, y deja cambiar el filtro", async () => {
    const usuario = userEvent.setup();
    respuesta = { status: 200, data: { items: [], total: 0 } };
    await abrir();
    await screen.findByText("Todavía no hay consultas de soporte pendientes.");

    await usuario.press(screen.getByRole("button", { name: /^Prioridad:/ }));
    await usuario.press(screen.getByRole("radio", { name: "Prioridad baja" }));

    expect(
      await screen.findByText("Ninguna consulta coincide con estos filtros por ahora."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Prioridad: Prioridad baja" })).toBeOnTheScreen();
  });

  it("si falla ofrece «Reintentar» y vuelve a pedir", async () => {
    const usuario = userEvent.setup();
    respuesta = { status: 500 };
    await abrir();
    const reintentar = await screen.findByRole("button", { name: "Reintentar" });

    respuesta = { status: 200, data: { items: [consulta(1)], total: 1 } };
    await usuario.press(reintentar);

    expect(await screen.findByText("Autor 1")).toBeOnTheScreen();
  });

  it("la pestaña «Desvinculaciones» se puede abrir y volver", async () => {
    const usuario = userEvent.setup();
    await abrir();
    await screen.findByText("Autor 1");

    await usuario.press(screen.getByRole("tab", { name: /^Desvinculaciones/ }));
    expect(screen.queryByText("Autor 1")).not.toBeOnTheScreen();

    await usuario.press(screen.getByRole("tab", { name: "Soporte técnico" }));
    expect(await screen.findByText("Autor 1")).toBeOnTheScreen();
  });
});
