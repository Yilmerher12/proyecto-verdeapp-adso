import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pestaña «Comunicados» de Avisos: tarjetas, urgentes fijados, filtro por tipo, secciones «Esta semana» y
//       «Anteriores» (solo desde 4 comunicados), estados vacío y error, y que tocar una tarjeta abre el comunicado.
// ¿Para qué? La misma pantalla la usan el Residente y el Reciclador; el Reciclador debe ver a qué conjunto pertenece cada una.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
const haceDias = (dias: number) => new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();

const comunicado = (
  id: string,
  tipo: string,
  dias: number,
  extra: Record<string, unknown> = {},
) => ({
  id_comunicado: id,
  id_conjunto_residencial: "k-1",
  nombre_conjunto: "Torres del Sol",
  destinatarios: "AMBOS",
  tipo,
  texto: `Texto del comunicado ${id}`,
  url_adjunto: null,
  fecha_evento: null,
  fecha_expiracion: "2099-12-31T00:00:00Z",
  created_at: haceDias(dias),
  editado: false,
  ...extra,
});

async function abrir(feed: unknown[] | "error", rol: 2 | 3 = 2) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "comunicados/feed")) {
      return feed === "error" ? { status: 500 } : { status: 200, data: feed };
    }
    return { status: 200, data: perfilDePrueba({ role_id: rol }) };
  });
  await renderRouter("./src/app", {
    initialUrl: rol === 2 ? "/residente/avisos" : "/reciclador/avisos",
  });
}

describe("Avisos · Comunicados", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("muestra las dos pestañas y los comunicados como tarjetas", async () => {
    await abrir([comunicado("a", "INFORMATIVO", 1), comunicado("b", "RECICLAJE", 2)]);

    expect(await screen.findByText("Texto del comunicado a")).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Comunicados" })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Avisos del sistema" })).toBeOnTheScreen();
    expect(screen.getAllByText("Torres del Sol")).toHaveLength(2);
  });

  it("con menos de 4 comunicados no hay filtro ni secciones", async () => {
    await abrir([
      comunicado("a", "INFORMATIVO", 1),
      comunicado("b", "URGENTE", 2),
      comunicado("c", "RECICLAJE", 30),
    ]);
    await screen.findByText("Texto del comunicado a");

    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryByText("Esta semana")).toBeNull();
    expect(screen.queryByText("Anteriores")).toBeNull();
  });

  it("con 4 o más muestra el filtro solo con los tipos que existen y las secciones", async () => {
    await abrir([
      comunicado("a", "INFORMATIVO", 1),
      comunicado("b", "INFORMATIVO", 2),
      comunicado("c", "RECICLAJE", 3),
      comunicado("d", "INFORMATIVO", 30),
    ]);
    await screen.findByText("Esta semana");

    expect(screen.getByText("Anteriores")).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "Todos" })).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "Informativo" })).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "Reciclaje" })).toBeOnTheScreen();
    expect(screen.queryByRole("radio", { name: "Mantenimiento" })).toBeNull();
  });

  it("elegir un tipo deja solo los comunicados de ese tipo", async () => {
    await abrir([
      comunicado("a", "INFORMATIVO", 1),
      comunicado("b", "INFORMATIVO", 2),
      comunicado("c", "RECICLAJE", 3),
      comunicado("d", "INFORMATIVO", 4),
    ]);
    await screen.findByText("Esta semana");

    await userEvent.press(screen.getByRole("radio", { name: "Reciclaje" }));

    expect(screen.getByText("Texto del comunicado c")).toBeOnTheScreen();
    expect(screen.queryByText("Texto del comunicado a")).toBeNull();
    expect(screen.getByRole("radio", { name: "Reciclaje" })).toBeSelected();
  });

  it("los urgentes salen primero, con la palabra «Urgente», aunque sean más viejos", async () => {
    await abrir([
      comunicado("nuevo", "INFORMATIVO", 1),
      comunicado("otro", "RECICLAJE", 2),
      comunicado("viejo", "URGENTE", 20),
    ]);
    await screen.findByText("Texto del comunicado viejo");

    const tarjetas = screen.getAllByRole("button", { name: /Texto del comunicado/ });
    expect(tarjetas[0]).toHaveAccessibleName(/^Urgente,/);
  });

  it("el texto de la tarjeta se recorta a tres líneas", async () => {
    await abrir([comunicado("a", "INFORMATIVO", 1)]);

    expect((await screen.findByText("Texto del comunicado a")).props.numberOfLines).toBe(3);
  });

  it("muestra «Editado» solo en los comunicados que se modificaron", async () => {
    await abrir([
      comunicado("a", "INFORMATIVO", 1, { editado: true }),
      comunicado("b", "RECICLAJE", 2),
    ]);
    await screen.findByText("Texto del comunicado a");

    expect(screen.getAllByText("Editado")).toHaveLength(1);
  });

  it("tocar una tarjeta abre el comunicado completo", async () => {
    await abrir([comunicado("a", "INFORMATIVO", 1)]);

    await userEvent.press(await screen.findByRole("button", { name: /Texto del comunicado a/ }));

    await waitFor(() => expect(screen).toHavePathname("/comunicado"));
    expect(screen).toHaveSearchParams({ id: "a" });
  });

  it("el Reciclador ve la misma pantalla con el conjunto de cada comunicado", async () => {
    await abrir(
      [
        comunicado("a", "INFORMATIVO", 1),
        comunicado("b", "RECICLAJE", 2, { nombre_conjunto: "Parques de Bogotá" }),
      ],
      3,
    );

    expect(await screen.findByText("Parques de Bogotá")).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
  });

  it("sin comunicados muestra el mensaje amable", async () => {
    await abrir([]);

    expect(await screen.findByText("No hay comunicados activos por ahora.")).toBeOnTheScreen();
  });

  it("si falla el servidor ofrece «Reintentar»", async () => {
    await abrir("error");

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
  });
});
