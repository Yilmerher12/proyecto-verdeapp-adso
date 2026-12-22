import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { router } from "expo-router";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { porcentajeRegistrado } from "@/admin-conjunto/cobertura";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del Inicio del Administrador de Conjunto, primera parte: la lista de conjuntos con su porcentaje y sus avisos
//       nuevos, el conjunto único que abre directo su detalle, el estado vacío, los errores y el cálculo del porcentaje.
// ¿Para qué? Es lo primero que ve el rol: si falla una de las dos cargas o el total no está definido, la pantalla no se rompe.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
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
  direccion: "Calle 40 # 5-10",
  nombre_localidad: "Engativá",
  total_apartamentos: null,
  apartamentos_registrados: 0,
};

const AUDITORIA = {
  id_auditoria: "a-1",
  id_conjunto_residencial: "c-a",
  nombre_conjunto: "Torres del Sol",
  nivel_desempeno: "BUENA",
  tema_educativo: "Tipos de residuos y su preparación",
  descripcion: null,
  ruta_evidencia: null,
  ruta_evidencia_2: null,
  ruta_evidencia_3: null,
  created_at: "2026-12-10T15:00:00Z",
  nombre_reciclador: "Pedro Gómez",
};
const aviso = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  tipo: "AUDITORIA_PUBLICADA",
  mensaje: "Auditaron Torres del Sol: Bueno.",
  id_referencia: "a-1",
  nombre_conjunto: "Torres del Sol",
  id_conjunto_residencial: "c-a",
  leida: false,
  created_at: "2026-12-10T15:00:00Z",
  ...extra,
});

type Datos = {
  conjuntos?: unknown[] | "error" | "sin-conexion";
  sinLeer?: unknown[] | "error";
  avisos?: unknown[] | "error";
  leer?: number;
};

async function abrir(datos: Datos, url = "/admin-conjunto") {
  const d = { conjuntos: [], sinLeer: [], avisos: [], leer: 204, ...datos };
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) {
      if (d.conjuntos === "sin-conexion") return "sin-conexion";
      return d.conjuntos === "error" ? { status: 500 } : { status: 200, data: d.conjuntos };
    }
    if (esRuta(config, "comunicados/mis-comunicados")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "no-leidas-por-conjunto")) {
      return d.sinLeer === "error" ? { status: 500 } : { status: 200, data: d.sinLeer };
    }
    if (config.method === "post" && esRuta(config, "/leer")) return { status: d.leer };
    if (esRuta(config, "mis-notificaciones")) {
      return d.avisos === "error" ? { status: 500 } : { status: 200, data: d.avisos };
    }
    if (esRuta(config, "auditorias-conjunto/")) return { status: 200, data: AUDITORIA };
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: url });
}

describe("Inicio del Administrador de Conjunto · lista", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("lista los conjuntos con dirección, porcentaje y avisos nuevos", async () => {
    await abrir({
      conjuntos: [CONJUNTO_A, CONJUNTO_B],
      sinLeer: [{ id_conjunto_residencial: "c-a", count: 2 }],
    });

    expect(await screen.findByText("Conjuntos que administras")).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByText("Cra 80 # 12-20 — Kennedy")).toBeOnTheScreen();
    expect(screen.getByText("58% registrado")).toBeOnTheScreen();
    expect(screen.getByText("2 avisos nuevos")).toBeOnTheScreen();
    expect(screen.getByText("Villa Verde")).toBeOnTheScreen();
  });

  it("sin total de apartamentos no muestra porcentaje, y sin avisos no muestra el contador", async () => {
    await abrir({ conjuntos: [CONJUNTO_A, CONJUNTO_B] });
    await screen.findByText("Villa Verde");

    expect(screen.queryByText(/0% registrado/)).toBeNull();
    expect(screen.queryByText(/avisos? nuevos?/)).toBeNull();
  });

  it("cada tarjeta se lee entera con un lector de pantalla", async () => {
    await abrir({
      conjuntos: [CONJUNTO_A, CONJUNTO_B],
      sinLeer: [{ id_conjunto_residencial: "c-a", count: 1 }],
    });

    expect(
      await screen.findByRole("button", {
        name: "Torres del Sol, Cra 80 # 12-20 — Kennedy, 58% registrado, 1 aviso nuevo",
      }),
    ).toBeOnTheScreen();
  });

  it("al tocar una tarjeta abre el detalle de ese conjunto", async () => {
    await abrir({ conjuntos: [CONJUNTO_A, CONJUNTO_B] });
    const usuario = userEvent.setup();

    await usuario.press(await screen.findByRole("button", { name: /^Villa Verde/ }));

    expect(screen).toHavePathname("/admin-conjunto/conjunto");
    expect(screen).toHaveSearchParams({ id: "c-b" });
    expect(await screen.findByText("Calle 40 # 5-10 — Engativá")).toBeOnTheScreen();
  });

  it("con un solo conjunto abre directo su detalle, sin la lista", async () => {
    await abrir({ conjuntos: [CONJUNTO_A] });

    expect(await screen.findByText("Cra 80 # 12-20 — Kennedy")).toBeOnTheScreen();
    expect(screen.queryByText("Conjuntos que administras")).toBeNull();
  });

  it("sin conjuntos asignados dice que hable con el equipo", async () => {
    await abrir({ conjuntos: [] });

    expect(await screen.findByText("Sin conjuntos")).toBeOnTheScreen();
    expect(screen.getByText(/Contacta al equipo de VerdeApp/)).toBeOnTheScreen();
  });

  it("si falla la carga de conjuntos ofrece «Reintentar» y funciona", async () => {
    await abrir({ conjuntos: "error" });
    const usuario = userEvent.setup();

    await usuario.press(await screen.findByRole("button", { name: "Reintentar" }));

    await waitFor(() =>
      expect(llamadas.filter((c) => esRuta(c, "conjunto-panel/mis-conjuntos")).length).toBe(2),
    );
  });

  it("sin conexión muestra el estado de error", async () => {
    await abrir({ conjuntos: "sin-conexion" });

    expect(await screen.findByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
  });

  it("si fallan solo los avisos, igual muestra los conjuntos", async () => {
    await abrir({ conjuntos: [CONJUNTO_A, CONJUNTO_B], sinLeer: "error" });

    expect(await screen.findByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.queryByText(/avisos? nuevos?/)).toBeNull();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir({
      conjuntos: [CONJUNTO_A, CONJUNTO_B],
      sinLeer: [{ id_conjunto_residencial: "c-a", count: 1 }],
    });

    expect(await screen.findByText("Buildings you administer")).toBeOnTheScreen();
    expect(screen.getByText("58% registered")).toBeOnTheScreen();
    expect(screen.getByText("1 new notice")).toBeOnTheScreen();
  });

  it("al volver a la pestaña del Inicio vuelve a pedir los datos", async () => {
    await abrir({ conjuntos: [CONJUNTO_A, CONJUNTO_B] });
    await screen.findByText("Torres del Sol");
    const pedidas = () => llamadas.filter((c) => esRuta(c, "conjunto-panel/mis-conjuntos")).length;
    expect(pedidas()).toBe(1);

    await act(async () => router.navigate("/admin-conjunto/comunicados"));
    await act(async () => router.navigate("/admin-conjunto"));

    await waitFor(() => expect(pedidas()).toBe(2));
  });

  it("si falla al volver a pedir los conjuntos, conserva la lista y avisa que no se actualizó", async () => {
    await abrir({ conjuntos: [CONJUNTO_A, CONJUNTO_B] });
    await screen.findByText("Torres del Sol");
    expect(screen.queryByText(/No se pudo actualizar/)).toBeNull();
    simular((config) => {
      if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 500 };
      if (esRuta(config, "comunicados/mis-comunicados")) {
        return { status: 200, data: { items: [], total: 0 } };
      }
      return { status: 200, data: [] };
    });

    await act(async () => router.navigate("/admin-conjunto/comunicados"));
    await act(async () => router.navigate("/admin-conjunto"));

    expect(await screen.findByText(/No se pudo actualizar/)).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
  });
});

describe("Inicio del Administrador de Conjunto · banners", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  const lecturas = () => llamadas.filter((c) => c.method === "post" && esRuta(c, "/leer"));

  it("muestra «Nueva auditoría de tu conjunto» y «Ver» abre el resultado y lo marca leído", async () => {
    await abrir({ conjuntos: [CONJUNTO_A, CONJUNTO_B], avisos: [aviso("n-1")] });
    const usuario = userEvent.setup();

    expect(await screen.findByText("Nueva auditoría de tu conjunto")).toBeOnTheScreen();
    expect(screen.getByText("Auditaron Torres del Sol: Bueno.")).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Ver" }));

    expect(screen).toHavePathname("/auditoria");
    expect(screen).toHaveSearchParams({ id: "a-1" });
    await waitFor(() => expect(lecturas()).toHaveLength(1));
    expect(lecturas()[0].url).toContain("/n-1/leer");
  });

  it("cada auditoría nueva dice de qué conjunto es", async () => {
    await abrir({
      conjuntos: [CONJUNTO_A, CONJUNTO_B],
      avisos: [
        aviso("n-1", {
          mensaje: "El reciclador auditó tu conjunto.",
          nombre_conjunto: "Bosques de Suba",
        }),
        aviso("n-2", {
          mensaje: "El reciclador auditó tu conjunto otra vez.",
          nombre_conjunto: "Parques del Sur",
          id_referencia: "a-2",
        }),
      ],
    });

    expect(await screen.findByText("Nueva auditoría de tu conjunto")).toBeOnTheScreen();
    expect(screen.getByText("Bosques de Suba")).toBeOnTheScreen();
    expect(screen.getByText("Parques del Sur")).toBeOnTheScreen();
  });

  it("con «Desvinculación aprobada» de un conjunto que ya no administra, «Entendido» lo quita", async () => {
    await abrir({
      conjuntos: [CONJUNTO_A],
      avisos: [
        aviso("n-2", {
          tipo: "DESVINCULACION_APROBADA",
          mensaje: "Ya no administras Villa Verde.",
          id_referencia: null,
          id_conjunto_residencial: "c-b",
        }),
      ],
    });
    const usuario = userEvent.setup();

    expect(await screen.findByText("Desvinculación aprobada")).toBeOnTheScreen();
    expect(screen.getByText("Ya no administras Villa Verde.")).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Entendido" }));

    await waitFor(() => expect(screen.queryByText("Desvinculación aprobada")).toBeNull());
    expect(lecturas()).toHaveLength(1);
  });

  it("el aviso de desvinculación sale aunque ya no tenga ningún conjunto", async () => {
    await abrir({
      conjuntos: [],
      avisos: [aviso("n-2", { tipo: "DESVINCULACION_APROBADA", id_referencia: null })],
    });

    expect(await screen.findByText("Desvinculación aprobada")).toBeOnTheScreen();
    expect(screen.getByText("Sin conjuntos")).toBeOnTheScreen();
  });

  it("no muestra la desvinculación de un conjunto que todavía administra", async () => {
    await abrir({
      conjuntos: [CONJUNTO_A, CONJUNTO_B],
      avisos: [aviso("n-2", { tipo: "DESVINCULACION_APROBADA", id_referencia: null })],
    });
    await screen.findByText("Torres del Sol");

    expect(screen.queryByText("Desvinculación aprobada")).toBeNull();
  });

  it("no muestra las ya leídas, las sin referencia ni los otros tipos", async () => {
    await abrir({
      conjuntos: [CONJUNTO_A, CONJUNTO_B],
      avisos: [
        aviso("n-3", { leida: true }),
        aviso("n-4", { id_referencia: null }),
        aviso("n-5", { tipo: "COMUNICADO_NUEVO" }),
      ],
    });
    await screen.findByText("Torres del Sol");

    expect(screen.queryByText("Nueva auditoría de tu conjunto")).toBeNull();
  });

  it("si marcar como leído falla, lo avisa y el banner se queda", async () => {
    await abrir({
      conjuntos: [CONJUNTO_A],
      leer: 500,
      avisos: [
        aviso("n-2", {
          tipo: "DESVINCULACION_APROBADA",
          id_referencia: null,
          id_conjunto_residencial: "c-b",
        }),
      ],
    });
    const usuario = userEvent.setup();

    await usuario.press(await screen.findByRole("button", { name: "Entendido" }));

    expect(
      await screen.findByText("No se pudo completar la acción. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Desvinculación aprobada")).toBeOnTheScreen();
  });

  it("mientras no se sabe qué conjuntos administra, no muestra la desvinculación", async () => {
    await abrir({
      conjuntos: "error",
      avisos: [aviso("n-2", { tipo: "DESVINCULACION_APROBADA", id_referencia: null })],
    });
    await screen.findByRole("button", { name: "Reintentar" });

    expect(screen.queryByText("Desvinculación aprobada")).toBeNull();
  });

  it("si fallan las notificaciones lo dice, y los conjuntos se ven igual", async () => {
    await abrir({ conjuntos: [CONJUNTO_A, CONJUNTO_B], avisos: "error" });

    expect(
      await screen.findByText("No se pudo cargar la información. Intenta de nuevo más tarde."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir({ conjuntos: [CONJUNTO_A, CONJUNTO_B], avisos: [aviso("n-1")] });

    expect(await screen.findByText("New audit of your building")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "View" })).toBeOnTheScreen();
  });
});

describe("pantalla de un conjunto", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("si el conjunto ya no es del administrador dice que no está disponible", async () => {
    await abrir({ conjuntos: [CONJUNTO_A, CONJUNTO_B] }, "/admin-conjunto/conjunto?id=otro");

    expect(await screen.findByText("Este conjunto no está disponible")).toBeOnTheScreen();
  });
});

describe("porcentajeRegistrado", () => {
  it("redondea, no pasa de 100 y es null sin total", () => {
    expect(porcentajeRegistrado(CONJUNTO_A)).toBe(58);
    expect(porcentajeRegistrado({ ...CONJUNTO_A, apartamentos_registrados: 150 })).toBe(100);
    expect(
      porcentajeRegistrado({ ...CONJUNTO_A, apartamentos_registrados: 1, total_apartamentos: 3 }),
    ).toBe(33);
    expect(porcentajeRegistrado(CONJUNTO_B)).toBeNull();
    expect(porcentajeRegistrado({ ...CONJUNTO_A, total_apartamentos: 0 })).toBeNull();
  });
});
