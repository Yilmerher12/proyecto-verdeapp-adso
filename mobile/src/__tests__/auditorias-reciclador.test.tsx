import "@testing-library/react-native/matchers";

import { act, fireEvent, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { formatearFecha } from "@/fechas/formato";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { tieneMargenLateral } from "@/test-utils/margenes";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pantalla «Auditorías» del Reciclador: lo pendiente por conjunto (pendiente o ya enviada esta semana),
//       «Auditar ahora» y «Mis auditorías» con scroll infinito.
// ¿Para qué? Es donde el Reciclador ve qué le falta de la semana; la regla de una auditoría por conjunto por semana debe
//           mostrarse bien y el historial debe seguir cargando sin repetir ni perder filas.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
const hoy = Date.now();
const haceDias = (n: number) => new Date(hoy - n * 24 * 60 * 60 * 1000).toISOString();
const conjunto = (id: string, nombre: string) => ({
  id_conjunto_residencial: id,
  nombre_conjunto: nombre,
  direccion: `Dirección ${nombre}`,
  nombre_localidad: "Kennedy",
});
const A = conjunto("c-a", "Torres del Sol");
const B = conjunto("c-b", "Villa Verde");

const auditoria = (n: number, extra: Record<string, unknown> = {}) => ({
  id_auditoria: `a-${n}`,
  id_conjunto_residencial: "c-a",
  nombre_conjunto: "Torres del Sol",
  nivel_desempeno: "REGULAR",
  tema_educativo: `Tema ${n}`,
  descripcion: null,
  ruta_evidencia: "/uploads/evidencias/x.jpg",
  ruta_evidencia_2: null,
  ruta_evidencia_3: null,
  created_at: haceDias(n),
  nombre_reciclador: "Carlos Pérez",
  ...extra,
});

type Opciones = {
  conjuntos?: ReturnType<typeof conjunto>[];
  ultimas?: { id: string; dias: number }[];
  items?: ReturnType<typeof auditoria>[];
  total?: number;
  falla?: boolean;
};

async function abrir({
  conjuntos = [A],
  ultimas = [],
  items = [],
  total = items.length,
  falla = false,
}: Opciones = {}) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (falla && esRuta(config, "mis-conjuntos-autorizados")) {
      return { status: 500, data: { detail: "Falló" } };
    }
    if (esRuta(config, "mis-conjuntos-autorizados")) return { status: 200, data: conjuntos };
    if (esRuta(config, "mias/ultimas")) {
      return {
        status: 200,
        data: ultimas.map((u) => ({
          id_conjunto_residencial: u.id,
          ultima_auditoria: haceDias(u.dias),
        })),
      };
    }
    if (esRuta(config, "auditorias-conjunto/mias")) {
      const offset = Number(config.params?.offset ?? 0);
      return { status: 200, data: { items: items.slice(offset, offset + 20), total } };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 3 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/reciclador/auditorias" });
}

describe("Auditorías del Reciclador", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("los títulos, las tarjetas y las filas del historial no quedan pegados al borde de la pantalla", async () => {
    await abrir({ items: [auditoria(1)] });

    expect(tieneMargenLateral(await screen.findByText("Pendiente esta semana"))).toBe(true);
    expect(tieneMargenLateral(screen.getByText("Torres del Sol", { exact: true }))).toBe(true);
    expect(tieneMargenLateral(screen.getByText("Mis auditorías"))).toBe(true);
    expect(tieneMargenLateral(await screen.findByText("Tema 1"))).toBe(true);
  });

  it("un conjunto nunca auditado sale pendiente con «Auditar ahora»", async () => {
    await abrir();

    expect(await screen.findByText("Pendiente esta semana")).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByText("Pendiente")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Auditar ahora Torres del Sol" })).toBeEnabled();
  });

  it("un conjunto ya auditado esta semana dice la fecha y no ofrece auditar", async () => {
    await abrir({ ultimas: [{ id: "c-a", dias: 2 }] });

    const fecha = formatearFecha(haceDias(2));
    expect(
      await screen.findByText(`Ya enviaste la auditoría de esta semana (${fecha})`),
    ).toBeOnTheScreen();
    expect(screen.getByText("Al día")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Auditar ahora/ })).toBeNull();
  });

  it("con dos conjuntos muestra uno pendiente y otro al día", async () => {
    await abrir({ conjuntos: [A, B], ultimas: [{ id: "c-b", dias: 3 }] });

    expect(
      await screen.findByRole("button", { name: "Auditar ahora Torres del Sol" }),
    ).toBeOnTheScreen();
    expect(screen.getByText(/Ya enviaste la auditoría de esta semana/)).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Auditar ahora Villa Verde" })).toBeNull();
  });

  it("«Auditar ahora» abre el formulario con el conjunto elegido", async () => {
    await abrir({ conjuntos: [A, B] });

    await userEvent.press(await screen.findByRole("button", { name: "Auditar ahora Villa Verde" }));

    expect(screen).toHavePathname("/reciclador/auditar");
    expect(screen).toHaveSearchParams({ conjunto: "c-b" });
  });

  it("sin conjuntos autorizados lo dice en vez de mostrar pendientes", async () => {
    await abrir({ conjuntos: [] });

    expect(await screen.findByText("Sin conjuntos autorizados")).toBeOnTheScreen();
    expect(screen.queryByText("Pendiente esta semana")).toBeNull();
  });

  it("si no cargan los conjuntos ofrece reintentar", async () => {
    await abrir({ falla: true });

    expect(await screen.findByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
  });

  it("«Mis auditorías» muestra tema, conjunto, fecha y nivel de cada una", async () => {
    await abrir({ items: [auditoria(3), auditoria(5, { nivel_desempeno: "BUENA" })] });

    expect(await screen.findByText("Mis auditorías")).toBeOnTheScreen();
    expect(await screen.findByText("Tema 3")).toBeOnTheScreen();
    expect(screen.getByText("Regular")).toBeOnTheScreen();
    expect(screen.getByText("Bueno")).toBeOnTheScreen();
    expect(screen.getAllByText(new RegExp("Torres del Sol · ")).length).toBe(2);
  });

  it("sin historial dice que todavía no ha enviado auditorías", async () => {
    await abrir({ items: [] });

    expect(await screen.findByText("Todavía no has enviado ninguna auditoría.")).toBeOnTheScreen();
  });

  it("con varios conjuntos el historial se puede ver por conjunto", async () => {
    await abrir({ conjuntos: [A, B], items: [auditoria(1)] });
    await screen.findByText("Tema 1");
    const usuario = userEvent.setup();

    await usuario.press(
      screen.getByRole("button", { name: "Ver el historial de un conjunto: Todos mis conjuntos" }),
    );
    await usuario.press(screen.getByRole("radio", { name: "Villa Verde" }));

    await waitFor(() =>
      expect(
        llamadas.some(
          (c) =>
            esRuta(c, "auditorias-conjunto/mias") &&
            !esRuta(c, "ultimas") &&
            c.params?.id_conjunto === "c-b",
        ),
      ).toBe(true),
    );
  });

  it("con un solo conjunto no hay selector del historial", async () => {
    await abrir({ items: [auditoria(1)] });
    await screen.findByText("Tema 1");

    expect(screen.queryByRole("button", { name: /Ver el historial de un conjunto/ })).toBeNull();
  });

  it("al llegar al final pide el siguiente bloque del historial", async () => {
    const items = Array.from({ length: 25 }, (_, i) => auditoria(i + 1));
    await abrir({ items });
    await screen.findByText("Tema 1");

    await act(async () => fireEvent(screen.getByTestId("lista-paginada"), "endReached"));

    const pedidas = llamadas
      .filter((c) => esRuta(c, "auditorias-conjunto/mias") && !esRuta(c, "ultimas"))
      .map((c) => c.params?.offset);
    expect(pedidas).toEqual([0, 20]);
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir({ items: [auditoria(3)] });

    expect(await screen.findByText("Pending this week")).toBeOnTheScreen();
    expect(screen.getByText("My audits")).toBeOnTheScreen();
    expect(screen.getByText("Fair")).toBeOnTheScreen();
  });
});
