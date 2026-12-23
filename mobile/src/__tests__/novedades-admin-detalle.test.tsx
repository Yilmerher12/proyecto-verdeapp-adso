import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import * as WebBrowser from "expo-web-browser";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del detalle de una novedad del Administrador del Sistema: abrirla desde la lista, ver a quién llega, abrir su adjunto
//       y su video, y archivarla con confirmación (que avisa que no se puede deshacer).
// ¿Para qué? Archivar saca la novedad de lo que ven todos los roles y no tiene vuelta atrás; estas pruebas cuidan que siempre se
//           confirme, que la ventana lo advierta y que una novedad ya archivada no ofrezca la acción.
// ¿Impacto? Se llega tocando una tarjeta de la lista, como en la app; el backend está simulado y las peticiones se anotan.
jest.mock("expo-web-browser", () => ({
  openBrowserAsync: jest.fn(async () => ({ type: "opened" })),
}));

const DIA = 24 * 60 * 60 * 1000;
const novedad = (extra: Record<string, unknown> = {}) => ({
  id_novedad: "n-1",
  alcance: "RESIDENTES",
  texto: "Habrá corte de agua el sábado en la mañana",
  url_adjunto: null,
  url_video: null,
  conjuntos: [],
  fecha_expiracion: new Date(Date.now() + 20 * DIA).toISOString(),
  created_at: "2026-12-01T15:00:00Z",
  editado: false,
  archivada: false,
  ...extra,
});

let items: unknown[] = [novedad()];
let rechazo: { status: number; data: unknown } | null = null;

async function abrir(url = "/admin-sistema/novedades") {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "/archivar")) {
      if (rechazo) return rechazo;
      items = [];
      return { status: 200, data: { message: "ok" } };
    }
    if (esRuta(config, "novedades/todas")) {
      return { status: 200, data: { items, total: items.length } };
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
  await renderRouter("./src/app", { initialUrl: url });
  return userEvent.setup();
}

async function abrirDetalle() {
  const usuario = await abrir();
  await usuario.press(await screen.findByLabelText(/Habrá corte de agua/));
  await screen
    .findByRole("button", { name: /Archivar novedad|Ver adjunto|Ver video/ })
    .catch(() => null);
  return usuario;
}

const archivados = () => llamadas.filter((c) => c.method === "post" && esRuta(c, "/archivar"));

describe("Detalle de una novedad del Administrador del Sistema", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    items = [novedad()];
    rechazo = null;
    jest.mocked(WebBrowser.openBrowserAsync).mockClear();
  });

  it("al tocar la tarjeta abre el detalle con el texto completo y a quién llega", async () => {
    await abrirDetalle();

    expect(screen).toHavePathname("/admin-sistema/novedad");
    expect(screen.getByText("Habrá corte de agua el sábado en la mañana")).toBeOnTheScreen();
    expect(screen.getByText("Residentes")).toBeOnTheScreen();
    expect(screen.getByText("Todos los conjuntos")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Archivar novedad" })).toBeOnTheScreen();
  });

  it("lista los conjuntos elegidos", async () => {
    items = [
      novedad({
        conjuntos: [
          { id_conjunto_residencial: "c-1", nombre_conjunto: "Torres del Sol" },
          { id_conjunto_residencial: "c-2", nombre_conjunto: "Villa Verde" },
        ],
      }),
    ];
    await abrirDetalle();

    expect(screen.getByText("Torres del Sol · Villa Verde")).toBeOnTheScreen();
  });

  it("abre el adjunto en el visor de la app y el video con el navegador", async () => {
    items = [
      novedad({
        url_adjunto: "/uploads/adjuntos/aviso.png",
        url_video: "https://youtu.be/dQw4w9WgXcQ",
      }),
    ];
    const usuario = await abrirDetalle();

    expect(screen.queryByRole("button", { name: "Ver adjunto" })).not.toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Ampliar imagen" }));
    expect(await screen.findByLabelText("Imagen ampliada")).toBeOnTheScreen();
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
    await usuario.press(screen.getByRole("button", { name: "Cerrar imagen" }));
    await waitFor(() => expect(screen.queryByLabelText("Imagen ampliada")).toBeNull());
    await usuario.press(screen.getByRole("button", { name: "Ver video" }));
    expect(WebBrowser.openBrowserAsync).toHaveBeenLastCalledWith(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
  });

  it("sin adjunto ni video no muestra esos botones", async () => {
    await abrirDetalle();

    expect(screen.queryByRole("button", { name: "Ver adjunto" })).not.toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ampliar imagen" })).not.toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ver video" })).not.toBeOnTheScreen();
  });

  it("una novedad por vencer muestra «Expira pronto»", async () => {
    items = [novedad({ fecha_expiracion: new Date(Date.now() + 3 * DIA).toISOString() })];
    await abrirDetalle();

    expect(screen.getAllByText("Expira en 3 días").length).toBeGreaterThan(0);
  });

  it("archivar avisa que no se puede deshacer y cancelar no envía nada", async () => {
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Archivar novedad" }));

    expect(screen.getByText("¿Archivar esta novedad?")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Dejará de verse en las novedades activas. Esta acción no se puede deshacer.",
      ),
    ).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(archivados()).toHaveLength(0);
    expect(screen.queryByText("¿Archivar esta novedad?")).not.toBeOnTheScreen();
  });

  it("confirmar archiva con POST, vuelve a la lista y la lista dice qué pasó", async () => {
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Archivar novedad" }));
    await usuario.press(screen.getByRole("button", { name: "Sí, archivar" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/novedades"));
    expect(archivados()).toHaveLength(1);
    expect(archivados()[0].url).toBe("/api/v1/novedades/n-1/archivar");
    expect(await screen.findByText("Novedad archivada.")).toBeOnTheScreen();
    expect(screen.queryByText("Habrá corte de agua el sábado en la mañana")).not.toBeOnTheScreen();
  });

  it("si el servidor rechaza muestra su motivo en la ventana y deja reintentar", async () => {
    rechazo = { status: 400, data: { detail: "La novedad ya fue archivada." } };
    const usuario = await abrirDetalle();

    await usuario.press(screen.getByRole("button", { name: "Archivar novedad" }));
    await usuario.press(screen.getByRole("button", { name: "Sí, archivar" }));

    expect(await screen.findByText("La novedad ya fue archivada.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/admin-sistema/novedad");

    rechazo = null;
    await usuario.press(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/novedades"));
  });

  it("una novedad archivada no ofrece archivar", async () => {
    items = [novedad({ archivada: true })];
    const usuario = await abrir();
    await usuario.press(await screen.findByLabelText(/Habrá corte de agua/));

    expect(
      await screen.findByText("Esta novedad está archivada y ya no se puede editar."),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Archivar novedad" })).not.toBeOnTheScreen();
  });

  it("abierta sin pasar por la lista dice que ya no está disponible", async () => {
    await abrir("/admin-sistema/novedad?id=otra");

    expect(await screen.findByText("Esta novedad ya no está disponible.")).toBeOnTheScreen();
  });
});
