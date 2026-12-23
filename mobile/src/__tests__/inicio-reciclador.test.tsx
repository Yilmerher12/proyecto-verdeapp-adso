import "@testing-library/react-native/matchers";

import { screen, userEvent } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { conjuntoActivo, necesitaAuditoria } from "@/reciclador/reglas";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del Inicio del Reciclador, primera parte: el conjunto que atiende con su estado, el selector, el punto de «Necesita
//       auditoría», el estado sin conjuntos y los errores de carga. También las reglas de `reciclador/reglas.ts`.
// ¿Para qué? El Reciclador trabaja en la calle: el conjunto y su estado deben salir bien aunque falle una de las cuatro cargas.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
const hoy = Date.now();
const haceDias = (n: number) => new Date(hoy - n * 24 * 60 * 60 * 1000).toISOString();

const CONJUNTO_A = {
  id_conjunto_residencial: "c-a",
  nombre_conjunto: "Torres del Sol",
  direccion: "Cra 80 # 12-20",
  nombre_localidad: "Kennedy",
};
const CONJUNTO_B = {
  id_conjunto_residencial: "c-b",
  nombre_conjunto: "Villa Verde",
  direccion: "Calle 40 # 5-10",
  nombre_localidad: "Engativá",
};
const estado = (id: string, extra: Record<string, unknown> = {}) => ({
  id_conjunto_residencial: id,
  presente: false,
  shut_lleno: false,
  puede_avisar_llegada: true,
  ...extra,
});

type Datos = {
  invitaciones?: unknown[] | "error";
  conjuntos?: unknown[] | "error";
  estados?: unknown[] | "error";
  ultimas?: unknown[] | "error";
};

async function abrir(datos: Datos) {
  const d = { invitaciones: [], conjuntos: [], estados: [], ultimas: [], ...datos };
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  const responder = (valor: unknown[] | "error") =>
    valor === "error" ? { status: 500 } : { status: 200, data: valor };
  simular((config) => {
    if (esRuta(config, "mis-invitaciones")) return responder(d.invitaciones);
    if (esRuta(config, "mis-conjuntos-autorizados")) return responder(d.conjuntos);
    if (esRuta(config, "mi-estado-reciclador")) return responder(d.estados);
    if (esRuta(config, "mias/ultimas")) return responder(d.ultimas);
    return { status: 200, data: perfilDePrueba({ role_id: 3 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/reciclador" });
}

describe("Inicio del Reciclador · conjuntos y estado", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("muestra el conjunto con su dirección, su localidad y su estado", async () => {
    await abrir({
      conjuntos: [CONJUNTO_A],
      estados: [estado("c-a", { presente: true, shut_lleno: true })],
    });

    expect(await screen.findByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByText("Cra 80 # 12-20 · Kennedy")).toBeOnTheScreen();
    expect(screen.getByText("Ya avisaste tu llegada")).toBeOnTheScreen();
    expect(screen.getByText("Lleno")).toBeOnTheScreen();
  });

  it("sin llegar y con el SHUT libre lo dice con texto", async () => {
    await abrir({ conjuntos: [CONJUNTO_A], estados: [estado("c-a")] });

    expect(await screen.findByRole("button", { name: "Llegué al conjunto" })).toBeEnabled();
    expect(screen.getByText("Libre")).toBeOnTheScreen();
  });

  it("con un solo conjunto no dibuja el selector", async () => {
    await abrir({ conjuntos: [CONJUNTO_A], estados: [estado("c-a")] });
    await screen.findByText("Torres del Sol");

    expect(screen.queryByRole("button", { name: /Elige el conjunto/ })).toBeNull();
  });

  it("con varios conjuntos abre en donde ya está presente y permite elegir otro", async () => {
    await abrir({
      conjuntos: [CONJUNTO_A, CONJUNTO_B],
      estados: [estado("c-a"), estado("c-b", { presente: true })],
    });

    expect(await screen.findByText("Calle 40 # 5-10 · Engativá")).toBeOnTheScreen();
    expect(screen.getByText("Ya avisaste tu llegada")).toBeOnTheScreen();

    await userEvent.press(
      screen.getByRole("button", { name: "Elige el conjunto que estás atendiendo: Villa Verde" }),
    );
    await userEvent.press(await screen.findByText("Torres del Sol"));

    expect(await screen.findByText("Cra 80 # 12-20 · Kennedy")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Llegué al conjunto" })).toBeEnabled();
  });

  it("marca en el selector el conjunto que necesita auditoría", async () => {
    await abrir({
      conjuntos: [CONJUNTO_A, CONJUNTO_B],
      estados: [estado("c-a"), estado("c-b")],
      ultimas: [
        { id_conjunto_residencial: "c-a", ultima_auditoria: haceDias(2) },
        { id_conjunto_residencial: "c-b", ultima_auditoria: haceDias(9) },
      ],
    });
    await screen.findByText("Torres del Sol");

    await userEvent.press(
      screen.getByRole("button", { name: /Elige el conjunto que estás atendiendo/ }),
    );

    expect(await screen.findAllByLabelText("Necesita auditoría")).toHaveLength(1);
  });

  it("sin conjuntos muestra el mensaje amable", async () => {
    await abrir({});

    expect(await screen.findByText("Sin conjuntos autorizados")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Todavía no tienes ningún conjunto autorizado. Cuando un administrador te invite y aceptes, aparecerá aquí.",
      ),
    ).toBeOnTheScreen();
  });

  it("si fallan las cuatro cargas ofrece «Reintentar» y vuelve a pedir", async () => {
    await abrir({ invitaciones: "error", conjuntos: "error", estados: "error", ultimas: "error" });

    await userEvent.press(await screen.findByText("Reintentar"));

    const pedidas = llamadas.filter((c) => esRuta(c, "mis-conjuntos-autorizados"));
    expect(pedidas.length).toBeGreaterThanOrEqual(2);
  });

  it("si falla solo el estado muestra la visita sin estado y avisa", async () => {
    await abrir({ conjuntos: [CONJUNTO_A], estados: "error" });

    expect(await screen.findByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByText("No se pudo cargar")).toBeOnTheScreen();
    expect(screen.queryByText("Libre")).toBeNull();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir({ conjuntos: [CONJUNTO_A], estados: [estado("c-a")] });

    expect(await screen.findByText("Your visit to Torres del Sol")).toBeOnTheScreen();
  });
});

describe("reglas del Inicio del Reciclador", () => {
  const ahora = new Date("2026-12-13T12:00:00Z").getTime();
  const dias = (n: number) => new Date(ahora - n * 86_400_000).toISOString();

  it("necesita auditoría si nunca se ha auditado, o desde 7 días", () => {
    expect(necesitaAuditoria({}, "c-a", ahora)).toBe(true);
    expect(necesitaAuditoria({ "c-a": dias(3) }, "c-a", ahora)).toBe(false);
    expect(necesitaAuditoria({ "c-a": dias(7) }, "c-a", ahora)).toBe(true);
    expect(necesitaAuditoria({ "c-a": dias(30) }, "c-a", ahora)).toBe(true);
  });

  it("elige el conjunto: el elegido, si no el que está presente, si no el primero, si no ninguno", () => {
    const e = [estado("c-a"), estado("c-b", { presente: true })];
    expect(conjuntoActivo([CONJUNTO_A, CONJUNTO_B], e, "c-a")?.id_conjunto_residencial).toBe("c-a");
    expect(conjuntoActivo([CONJUNTO_A, CONJUNTO_B], e, null)?.id_conjunto_residencial).toBe("c-b");
    expect(conjuntoActivo([CONJUNTO_A, CONJUNTO_B], [], null)?.id_conjunto_residencial).toBe("c-a");
    expect(
      conjuntoActivo([CONJUNTO_A, CONJUNTO_B], e, "ya-no-existe")?.id_conjunto_residencial,
    ).toBe("c-b");
    expect(conjuntoActivo([], [], null)).toBeNull();
  });
});
