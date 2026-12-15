import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { Alert } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del detalle de un comunicado del administrador: el texto completo, las fechas, «Ver adjunto» y «Eliminar» con su
//       confirmación.
// ¿Para qué? Eliminar quita el comunicado a quienes ya lo reciben y no se puede deshacer: sin confirmación (o sin decir quién deja de
//           verlo) un toque sin querer causa daño.
// ¿Impacto? Se llega tocando una tarjeta de la lista, como en la app; el backend está simulado.
function comunicado(extra: Record<string, unknown> = {}) {
  return {
    id_comunicado: "c-1",
    id_conjunto_residencial: "c-a",
    nombre_conjunto: "Torres del Sol",
    destinatarios: "RESIDENTES",
    tipo: "CONVOCATORIA",
    texto: "Reunión del viernes en el salón comunal",
    url_adjunto: null,
    fecha_evento: "2999-12-06",
    fecha_expiracion: "2999-12-07T23:59:59Z",
    created_at: "2026-12-02T15:00:00Z",
    editado: false,
    ...extra,
  };
}

let lista: ReturnType<typeof comunicado>[] = [];
let respuestaEliminar: { status: number; data?: unknown } = {
  status: 200,
  data: { message: "ok" },
};

async function abrirDetalle(botonEliminar = "Eliminar comunicado") {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "delete" && esRuta(config, "comunicados/c-1")) {
      if (respuestaEliminar.status === 200) lista = [];
      return respuestaEliminar;
    }
    if (esRuta(config, "comunicados/mis-comunicados")) {
      return { status: 200, data: { items: lista, total: lista.length } };
    }
    if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
      return { status: 200, data: [] };
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto/comunicados" });
  const usuario = userEvent.setup();
  await usuario.press(await screen.findByLabelText(/Reunión del viernes/));
  await screen.findByRole("button", { name: botonEliminar });
  return usuario;
}

async function responderAlerta(alerta: jest.SpyInstance, texto: string) {
  const botones = (alerta.mock.calls.at(-1)?.[2] ?? []) as {
    text?: string;
    onPress?: () => void;
  }[];
  await act(async () => botones.find((b) => b.text === texto)?.onPress?.());
}

describe("Comunicados del administrador · detalle", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.clearAllMocks();
    lista = [comunicado()];
    respuestaEliminar = { status: 200, data: { message: "ok" } };
  });

  it("muestra el texto completo, los destinatarios y las fechas", async () => {
    await abrirDetalle();

    expect(screen.getByText("Reunión del viernes en el salón comunal")).toBeOnTheScreen();
    expect(screen.getByText("Residentes")).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByText(/Evento el 6 de dic/)).toBeOnTheScreen();
    expect(screen.getByText(/Expira el 7 de dic/)).toBeOnTheScreen();
  });

  it("un comunicado vencido dice «Venció el»", async () => {
    lista = [comunicado({ fecha_expiracion: "2026-11-30T23:59:59Z", fecha_evento: null })];
    await abrirDetalle();

    expect(screen.getByText(/Venció el 30 de nov/)).toBeOnTheScreen();
  });

  it("una imagen adjunta es una miniatura tocable, sin botón «Ver adjunto»", async () => {
    lista = [comunicado({ url_adjunto: "/uploads/adjuntos/foto.png" })];
    await abrirDetalle();

    expect(screen.getByRole("button", { name: "Ampliar imagen" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ver adjunto" })).not.toBeOnTheScreen();
  });

  it("sin adjunto no hay miniatura ni «Ver adjunto»", async () => {
    await abrirDetalle();

    expect(screen.queryByRole("button", { name: "Ver adjunto" })).not.toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ampliar imagen" })).not.toBeOnTheScreen();
  });

  it("eliminar pide confirmación y dice quién deja de verlo; cancelar no hace nada", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Eliminar comunicado" }));

    expect(alerta).toHaveBeenCalledTimes(1);
    expect(alerta.mock.calls[0][0]).toBe("¿Eliminar este comunicado?");
    expect(alerta.mock.calls[0][1]).toBe(
      "Los residentes dejarán de verlo. Esta acción no se puede deshacer.",
    );
    await responderAlerta(alerta, "Cancelar");
    expect(llamadas.some((c) => c.method === "delete")).toBe(false);
  });

  it("para Ambos dice que residentes y recicladores dejarán de verlo", async () => {
    lista = [comunicado({ destinatarios: "AMBOS" })];
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Eliminar comunicado" }));

    expect(alerta.mock.calls[0][1]).toBe(
      "Los residentes y recicladores dejarán de verlo. Esta acción no se puede deshacer.",
    );
  });

  it("al confirmar, elimina, vuelve a la lista y la lista queda sin él con el aviso", async () => {
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Eliminar comunicado" }));
    await responderAlerta(alerta, "Sí, eliminar");

    await waitFor(() => expect(screen).toHavePathname("/admin-conjunto/comunicados"));
    // ¿Qué? Se buscan también los elementos ocultos por si queda algo montado debajo.
    // ¿Impacto? Desde #824 el detalle se desmonta al perder el foco: ya no queda ninguna copia del comunicado.
    const oculto = { includeHiddenElements: true };
    expect(await screen.findByText("Comunicado eliminado.", oculto)).toBeOnTheScreen();
    await waitFor(() =>
      expect(screen.queryAllByText("Reunión del viernes en el salón comunal", oculto)).toHaveLength(
        0,
      ),
    );
    expect(
      llamadas.some((c) => c.method === "delete" && String(c.url).endsWith("/comunicados/c-1")),
    ).toBe(true);
  });

  it("si eliminar falla, se queda en el detalle y dice el motivo", async () => {
    respuestaEliminar = { status: 403, data: { detail: "No administras este conjunto." } };
    const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Eliminar comunicado" }));
    await responderAlerta(alerta, "Sí, eliminar");

    expect(await screen.findByText("No administras este conjunto.")).toBeOnTheScreen();
    expect(screen.getByText("Reunión del viernes en el salón comunal")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrirDetalle("Delete notice");

    expect(screen.getByRole("button", { name: "Delete notice" })).toBeOnTheScreen();
  });
});
