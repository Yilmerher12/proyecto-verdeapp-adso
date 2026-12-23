import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { avisarCambioDeAgenda } from "@/agenda/estado";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la lista de la Agenda del Administrador de Conjunto: pestañas «Por tratar» y «Archivadas», selector de conjunto,
//       estados vacío y de error, y el aviso que llega cuando un tema cambia.
// ¿Para qué? Una lista que mezcla los temas de otro conjunto, o que no se renueva al archivar, hace que el comité lleve a la reunión
//           una agenda equivocada.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado; las peticiones se anotan para revisar la dirección y el conjunto.
const CONJUNTO_A = {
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
const CONJUNTO_B = {
  ...CONJUNTO_A,
  id_conjunto_residencial: "c-b",
  nombre_conjunto: "Villa Verde",
};

const tema = (
  id: string,
  texto: string,
  estado = "PENDIENTE",
  archivado_en: string | null = null,
) => ({
  id,
  texto,
  url_evidencia: null,
  estado,
  created_at: "2026-11-28T15:00:00Z",
  archivado_en,
});

let conjuntos: (typeof CONJUNTO_A)[] = [];
let pendientes: ReturnType<typeof tema>[] = [];
let archivadas: ReturnType<typeof tema>[] = [];
let falla: { status: number } | "sin-conexion" | null = null;

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "/agenda/archivadas")) {
      return falla ?? { status: 200, data: { items: archivadas, total: archivadas.length } };
    }
    if (esRuta(config, "/agenda")) {
      return falla ?? { status: 200, data: { items: pendientes, total: pendientes.length } };
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: conjuntos };
    if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
      return { status: 200, data: [] };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto/agenda" });
  return userEvent.setup();
}

const pedidasDeAgenda = () => llamadas.filter((c) => esRuta(c, "/agenda"));

describe("Lista de la Agenda del Administrador de Conjunto", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    conjuntos = [CONJUNTO_A];
    pendientes = [tema("t1", "Arreglar la puerta del sótano"), tema("t2", "Pintar el pasillo")];
    archivadas = [tema("t3", "Cambiar la bombilla", "ARCHIVADA", "2026-12-02T15:00:00Z")];
    falla = null;
  });

  it("muestra los temas por tratar del conjunto, con su fecha de creación", async () => {
    await abrir();

    expect(
      await screen.findByText("Arreglar la puerta del sótano", {}, { timeout: 4000 }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Pintar el pasillo")).toBeOnTheScreen();
    expect(screen.getAllByText(/Creado/).length).toBe(2);
    const pedida = pedidasDeAgenda()[0];
    expect(pedida.url).toContain("/mis-conjuntos/c-a/agenda");
    expect(pedida.url).not.toContain("archivadas");
    expect(pedida.params).toEqual({ limit: 20, offset: 0 });
  });

  it("«Archivadas» pide la otra dirección y muestra la fecha de archivado y la nota", async () => {
    const usuario = await abrir();
    await screen.findByText("Pintar el pasillo");

    await usuario.press(screen.getByRole("tab", { name: "Archivadas" }));

    expect(await screen.findByText("Cambiar la bombilla")).toBeOnTheScreen();
    expect(screen.getByText(/Archivado/)).toBeOnTheScreen();
    expect(screen.getByText(/Sirven como historial del comité/)).toBeOnTheScreen();
    expect(pedidasDeAgenda().some((c) => String(c.url).includes("/c-a/agenda/archivadas"))).toBe(
      true,
    );
  });

  it("con dos conjuntos deja elegir y pide los temas del otro", async () => {
    conjuntos = [CONJUNTO_A, CONJUNTO_B];
    const usuario = await abrir();
    await screen.findByText("Pintar el pasillo");

    await usuario.press(screen.getByRole("button", { name: /Conjunto: Torres del Sol/ }));
    await usuario.press(await screen.findByRole("radio", { name: /Villa Verde/ }));

    await waitFor(() =>
      expect(pedidasDeAgenda().some((c) => String(c.url).includes("/c-b/agenda"))).toBe(true),
    );
  });

  it("con un solo conjunto no hay selector", async () => {
    await abrir();
    await screen.findByText("Pintar el pasillo");

    expect(screen.queryByRole("button", { name: /Conjunto:/ })).not.toBeOnTheScreen();
  });

  it("sin temas dice que no hay ninguno por tratar", async () => {
    pendientes = [];
    await abrir();

    expect(
      await screen.findByText(
        "Todavía no hay temas por tratar en este conjunto. Agrega uno con «+ Agregar tema».",
      ),
    ).toBeOnTheScreen();
  });

  it("sin archivadas lo dice", async () => {
    archivadas = [];
    const usuario = await abrir();
    await screen.findByText("Pintar el pasillo");

    await usuario.press(screen.getByRole("tab", { name: "Archivadas" }));

    expect(
      await screen.findByText("Todavía no has archivado ningún tema en este conjunto."),
    ).toBeOnTheScreen();
  });

  it("si falla la carga, ofrece «Reintentar»", async () => {
    falla = { status: 500 };
    const usuario = await abrir();

    const reintentar = await screen.findByRole("button", { name: "Reintentar" });
    falla = null;
    await usuario.press(reintentar);

    expect(await screen.findByText("Pintar el pasillo")).toBeOnTheScreen();
  });

  it("un aviso de cambio renueva la lista y muestra qué pasó", async () => {
    await abrir();
    await screen.findByText("Pintar el pasillo");
    const antes = pedidasDeAgenda().length;
    pendientes = [tema("t2", "Pintar el pasillo")];

    await act(async () => avisarCambioDeAgenda("Tema archivado. Lo encuentras en Archivadas."));

    expect(
      await screen.findByText("Tema archivado. Lo encuentras en Archivadas."),
    ).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByText("Arreglar la puerta del sótano")).toBeNull());
    expect(pedidasDeAgenda().length).toBeGreaterThan(antes);
  });

  it("un aviso con una vista cambia a esa pestaña", async () => {
    await abrir();
    await screen.findByText("Pintar el pasillo");

    await act(async () => avisarCambioDeAgenda(null, { vista: "archivadas" }));

    expect(await screen.findByText("Cambiar la bombilla")).toBeOnTheScreen();
  });

  it("sin conjuntos asignados lo dice", async () => {
    conjuntos = [];
    await abrir();

    expect(await screen.findByText(/no tienes ningún conjunto asignado/i)).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    pendientes = [];
    await abrir();

    expect(
      await screen.findByText(
        "There are no topics to discuss in this building yet. Add one with “+ Add topic”.",
      ),
    ).toBeOnTheScreen();
  });
});
