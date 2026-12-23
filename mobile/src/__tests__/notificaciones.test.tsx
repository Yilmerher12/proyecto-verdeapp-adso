import "@testing-library/react-native/matchers";

import { act, renderHook, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { avisarCambioDeNotificaciones } from "@/hooks/cambios-de-notificaciones";
import { useNoLeidas } from "@/hooks/use-no-leidas";
import i18n from "@/i18n";
import { rutaDeNotificacion } from "@/notificaciones/ruta";
import { tiempoRelativo } from "@/notificaciones/tiempo";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pantalla «Notificaciones»: la lista, marcar como leída, los errores y el aviso a la campana.
// ¿Para qué? Que las nuevas se distingan de las leídas, que tocar una la marque (y la deje como estaba si el servidor
//           falla) y que el número de la campana se entere del cambio.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se abre /notificaciones con el router real.
type Notificacion = components["schemas"]["NotificacionResponse"];

const haceMinutos = (m: number) => new Date(Date.now() - m * 60000).toISOString();

function notificacion(cambios: Partial<Notificacion> = {}): Notificacion {
  return {
    id: "n-1",
    tipo: "SHUT_LLENO",
    mensaje: "El SHUT está lleno.",
    nombre_conjunto: "Torres del Sol",
    leida: false,
    created_at: haceMinutos(5),
    ...cambios,
  };
}

async function abrir(
  lista: Notificacion[] | "error",
  respuestaLeer = 200,
  rol = 2,
  respuestaMasiva = 200,
) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "/leer")) return { status: respuestaLeer, data: { ok: true } };
    if (esRuta(config, "marcar-todas-leidas") || esRuta(config, "limpiar-leidas")) {
      return { status: respuestaMasiva, data: { ok: true } };
    }
    // ¿Qué? Las pantallas de destino (Avisos) piden listas al abrirse: aquí vienen vacías.
    if (esRuta(config, "comunicados/feed")) return { status: 200, data: [] };
    if (esRuta(config, "comunicados/mis-comunicados")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "novedades/feed")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "novedades-enviadas/mias"))
      return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "novedades-enviadas/soporte"))
      return { status: 200, data: { items: [], total: 0 } };
    // La auditoría que abre el aviso del resultado de una auditoría (`id_referencia: "a-7"`).
    if (esRuta(config, "auditorias-conjunto/a-7")) {
      return {
        status: 200,
        data: {
          id_auditoria: "a-7",
          id_conjunto_residencial: "c-a",
          nombre_conjunto: "Torres del Sol",
          nivel_desempeno: "BUENA",
          tema_educativo: "Papel",
          descripcion: null,
          ruta_evidencia: null,
          ruta_evidencia_2: null,
          ruta_evidencia_3: null,
          created_at: new Date().toISOString(),
          nombre_reciclador: "Carlos Pérez",
        },
      };
    }
    if (esRuta(config, "mis-notificaciones")) {
      return lista === "error" ? { status: 500 } : { status: 200, data: lista };
    }
    return { status: 200, data: perfilDePrueba({ role_id: rol }) };
  });
  await renderRouter("./src/app", { initialUrl: "/notificaciones" });
}

describe("pantalla Notificaciones", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("muestra cada notificación con su conjunto, cuánto hace y si es nueva", async () => {
    await abrir([
      notificacion(),
      notificacion({
        id: "n-2",
        mensaje: "Llegó el reciclador.",
        leida: true,
        created_at: haceMinutos(180),
      }),
    ]);

    expect(await screen.findByText("El SHUT está lleno.")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Nueva. El SHUT está lleno.. Torres del Sol · hace 5 min"),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Leída. Llegó el reciclador.. Torres del Sol · hace 3h"),
    ).toBeOnTheScreen();
  });

  it("sin notificaciones muestra el mensaje amable", async () => {
    await abrir([]);

    expect(await screen.findByText("Todavía no tienes notificaciones.")).toBeOnTheScreen();
  });

  it("si el servidor falla ofrece «Reintentar» y recupera la lista", async () => {
    await abrir("error");
    expect(await screen.findByText("El servidor falló")).toBeOnTheScreen();

    simular((config) =>
      esRuta(config, "mis-notificaciones")
        ? { status: 200, data: [notificacion()] }
        : { status: 200, data: perfilDePrueba() },
    );
    await userEvent.setup().press(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("El SHUT está lleno.")).toBeOnTheScreen();
  });

  it("tocar una nueva la marca como leída", async () => {
    await abrir([notificacion()]);
    const usuario = userEvent.setup();

    await usuario.press(await screen.findByText("El SHUT está lleno."));

    expect(await screen.findByLabelText(/^Leída\. El SHUT está lleno/)).toBeOnTheScreen();
    expect(llamadas.some((c) => c.method === "post" && esRuta(c, "/n-1/leer"))).toBe(true);
  });

  it("tocar una ya leída no vuelve a pedirle nada al servidor", async () => {
    await abrir([notificacion({ leida: true })]);

    await userEvent.setup().press(await screen.findByText("El SHUT está lleno."));

    expect(llamadas.some((c) => esRuta(c, "/leer"))).toBe(false);
  });

  it("si el servidor rechaza marcarla, vuelve a «Nueva» y avisa", async () => {
    await abrir([notificacion()], 500);

    await userEvent.setup().press(await screen.findByText("El SHUT está lleno."));

    expect(
      await screen.findByText("No se pudo marcar como leída. Intenta de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Nueva\. El SHUT está lleno/)).toBeOnTheScreen();
  });
});

describe("acciones sobre toda la lista", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.restoreAllMocks();
  });

  const dos = [
    notificacion({ id: "n-1", mensaje: "Primera." }),
    notificacion({ id: "n-2", mensaje: "Segunda.", leida: true }),
  ];

  it("«Marcar todas como leídas» deja todas leídas y se apaga cuando ya no hay nuevas", async () => {
    await abrir(dos);
    const usuario = userEvent.setup();
    await screen.findByText("Primera.");

    await usuario.press(screen.getByRole("button", { name: "Marcar todas como leídas" }));

    await waitFor(() => expect(screen.getByLabelText(/^Leída\. Primera/)).toBeOnTheScreen());
    expect(llamadas.some((c) => c.method === "post" && esRuta(c, "marcar-todas-leidas"))).toBe(
      true,
    );
    expect(screen.getByRole("button", { name: "Marcar todas como leídas" })).toBeDisabled();
  });

  it("«Borrar leídas» pide confirmación y, al confirmar, quita solo las leídas", async () => {
    await abrir(dos);
    const usuario = userEvent.setup();
    await screen.findByText("Primera.");

    await usuario.press(screen.getByRole("button", { name: "Borrar leídas" }));

    expect(screen.getByText("¿Borrar 1 notificación leída?")).toBeOnTheScreen();
    expect(screen.getByText("No se pueden recuperar.")).toBeOnTheScreen();
    expect(llamadas.some((c) => c.method === "delete")).toBe(false);

    await usuario.press(screen.getByRole("button", { name: "Sí, borrar" }));

    await waitFor(() => expect(screen.queryByText("Segunda.")).toBeNull());
    expect(screen.getByText("Primera.")).toBeOnTheScreen();
  });

  it("con la lista llena (30) no promete una cantidad: avisa que también se borran las antiguas", async () => {
    await abrir(
      Array.from({ length: 30 }, (_, i) =>
        notificacion({ id: `n-${i}`, mensaje: `Aviso ${i}.`, leida: true }),
      ),
    );
    await screen.findByText("Aviso 0.");

    await userEvent.setup().press(screen.getByRole("button", { name: "Borrar leídas" }));

    expect(screen.getByText("¿Borrar las notificaciones leídas?")).toBeOnTheScreen();
    expect(screen.getByText(/también las más antiguas que no ves aquí/)).toBeOnTheScreen();
  });

  it("si cancela la confirmación no se borra nada", async () => {
    await abrir(dos);
    const usuario = userEvent.setup();
    await screen.findByText("Primera.");

    await usuario.press(screen.getByRole("button", { name: "Borrar leídas" }));
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.getByText("Segunda.")).toBeOnTheScreen();
    expect(llamadas.some((c) => c.method === "delete")).toBe(false);
  });

  it("si el servidor rechaza «Marcar todas como leídas» las deja como estaban y avisa", async () => {
    await abrir(dos, 200, 2, 500);
    await screen.findByText("Primera.");

    await userEvent.setup().press(screen.getByRole("button", { name: "Marcar todas como leídas" }));

    expect(
      await screen.findByText("No se pudo completar la acción. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Nueva\. Primera/)).toBeOnTheScreen();
  });

  it("sin leídas, «Borrar leídas» está apagado", async () => {
    await abrir([notificacion()]);
    await screen.findByText("El SHUT está lleno.");

    expect(screen.getByRole("button", { name: "Borrar leídas" })).toBeDisabled();
  });
});

describe("tocar una notificación lleva a su pantalla", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  async function tocarTipo(tipo: string, rol: number) {
    await abrir([notificacion({ tipo, mensaje: "Aviso de prueba." })], 200, rol);
    await userEvent.setup().press(await screen.findByText("Aviso de prueba."));
  }

  it("un comunicado lleva al Residente a Avisos y lo marca leído", async () => {
    await tocarTipo("COMUNICADO_NUEVO", 2);

    await waitFor(() => expect(screen).toHavePathname("/residente/avisos"));
    expect(llamadas.some((c) => c.method === "post" && esRuta(c, "/n-1/leer"))).toBe(true);
  });

  it("un comunicado lleva al Administrador de Conjunto a Comunicados", async () => {
    await tocarTipo("COMUNICADO_ACTUALIZADO", 4);

    await waitFor(() => expect(screen).toHavePathname("/admin-conjunto/comunicados"));
  });

  it("una solicitud de soporte lleva al Administrador del Sistema a Solicitudes", async () => {
    await tocarTipo("SOPORTE_NUEVO", 1);

    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/solicitudes"));
  });

  it("la respuesta a una consulta de soporte abre «Mis novedades»", async () => {
    await tocarTipo("RESPUESTA_SOPORTE", 3);

    await waitFor(() => expect(screen).toHavePathname("/soporte"));
    expect(await screen.findByRole("tab", { name: "Mis novedades" })).toBeSelected();
  });

  it("el resultado de una auditoría sin id lleva al Inicio del rol y se marca leído", async () => {
    await tocarTipo("AUDITORIA_PUBLICADA", 2);

    await waitFor(() => expect(screen).toHavePathname("/residente"));
    expect(llamadas.some((c) => c.method === "post" && esRuta(c, "/n-1/leer"))).toBe(true);
  });

  it("el resultado de una auditoría con id abre esa auditoría y se marca leído", async () => {
    await abrir(
      [
        notificacion({
          tipo: "AUDITORIA_PUBLICADA",
          mensaje: "Auditaron tu conjunto.",
          id_referencia: "a-7",
        }),
      ],
      200,
      2,
    );
    await userEvent.setup().press(await screen.findByText("Auditaron tu conjunto."));

    await waitFor(() => expect(screen).toHavePathname("/auditoria"));
    expect(screen).toHaveSearchParams({ id: "a-7" });
    expect(llamadas.some((c) => c.method === "post" && esRuta(c, "/n-1/leer"))).toBe(true);
  });

  it("un aviso sin pantalla propia solo se marca leído y no se sale de la lista", async () => {
    await tocarTipo("SHUT_LLENO", 2);

    expect(await screen.findByLabelText(/^Leída\. Aviso de prueba/)).toBeOnTheScreen();
    expect(screen).toHavePathname("/notificaciones");
  });
});

describe("rutaDeNotificacion", () => {
  it.each([
    ["COMUNICADO_NUEVO", 1, null],
    ["COMUNICADO_NUEVO", 3, "/reciclador/avisos"],
    ["NOVEDAD_NUEVA", 1, "/admin-sistema/novedades"],
    ["NOVEDAD_ACTUALIZADA", 4, "/admin-conjunto/novedades"],
    ["NOVEDAD_NUEVA", 3, "/reciclador/avisos?vista=sistema"],
    ["NOVEDAD_ACTUALIZADA", 2, "/residente/avisos?vista=sistema"],
    ["DESVINCULACION_SOLICITADA", 1, "/admin-sistema/solicitudes"],
    ["DESVINCULACION_SOLICITADA", 4, null],
    ["CONTENIDO_RECOMENDADO", 2, "/residente/aprender"],
    ["CONTENIDO_RECOMENDADO_MANUAL", 3, null],
    ["RESPUESTA_SOPORTE", 2, "/soporte?vista=mias"],
    ["ESTADO_SOPORTE", 4, "/soporte?vista=mias"],
    ["RESPUESTA_SOPORTE", 1, null],
    ["LLEGADA_RECICLADOR", 2, null],
    ["TIPO_QUE_NO_EXISTE", 2, null],
    ["COMUNICADO_NUEVO", 99, null],
  ])("%s para el rol %i -> %s", (tipo, rol, esperado) => {
    expect(rutaDeNotificacion(tipo, rol)).toBe(esperado);
  });

  it("el resultado de una auditoría con id abre su detalle y sin id va al Inicio del rol", () => {
    expect(rutaDeNotificacion("AUDITORIA_PUBLICADA", 2, "a-7")).toEqual({
      pathname: "/auditoria",
      params: { id: "a-7" },
    });
    expect(rutaDeNotificacion("AUDITORIA_PUBLICADA", 4, null)).toBe("/admin-conjunto");
  });
});

describe("el número de la campana", () => {
  it("se vuelve a pedir cuando la lista avisa de un cambio", async () => {
    let cantidad = 3;
    simular(() => ({ status: 200, data: { count: cantidad } }));
    const { result } = await renderHook(() => useNoLeidas());
    await waitFor(() => expect(result.current).toBe(3));

    cantidad = 2;
    await act(async () => {
      avisarCambioDeNotificaciones();
    });

    await waitFor(() => expect(result.current).toBe(2));
  });
});

describe("tiempoRelativo", () => {
  const ahora = Date.parse("2026-12-12T12:00:00Z");
  const hace = (minutos: number) => new Date(ahora - minutos * 60000).toISOString();

  it.each([
    [0, "hace un momento"],
    [5, "hace 5 min"],
    [120, "hace 2h"],
    [3 * 24 * 60, "hace 3d"],
  ])("hace %i minutos -> %s", async (minutos, esperado) => {
    await i18n.changeLanguage("es");
    expect(tiempoRelativo(hace(minutos), i18n.t, ahora)).toBe(esperado);
  });
});
