import "@testing-library/react-native/matchers";

import { act, fireEvent, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { avisarCambioDeNovedades } from "@/novedades/admin";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la lista «Novedades» del Administrador del Sistema: las tarjetas con sus etiquetas, el buscador, las pastillas por
//       rol, «Ver archivadas», los estados vacío y de error y el aviso que llega de las otras pantallas.
// ¿Para qué? Un filtro que no llega al backend muestra novedades que no son, y una etiqueta «Expira pronto» o «Archivada» ausente hace
//           que el administrador no vea qué está por salir o qué ya salió.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado; las peticiones se anotan para revisar los filtros enviados.
const DIA = 24 * 60 * 60 * 1000;
const enDias = (n: number) => new Date(Date.now() + n * DIA).toISOString();

const novedad = (n: number, extra: Record<string, unknown> = {}) => ({
  id_novedad: `n-${n}`,
  alcance: "TODOS",
  texto: `Aviso de la plataforma ${n}`,
  url_adjunto: null,
  url_video: null,
  conjuntos: [],
  fecha_expiracion: enDias(20),
  created_at: "2026-12-01T15:00:00Z",
  editado: false,
  archivada: false,
  ...extra,
});

let respuesta: { status: number; data?: unknown } = { status: 200, data: { items: [], total: 0 } };

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "novedades/todas")) return respuesta;
    if (esRuta(config, "novedades-enviadas/soporte")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "solicitudes-desvinculacion")) return { status: 200, data: [] };
    if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
    if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
    return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-sistema/novedades" });
  return userEvent.setup();
}

const pedidas = () => llamadas.filter((c) => esRuta(c, "novedades/todas"));

describe("Novedades del Administrador del Sistema: lista", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    respuesta = {
      status: 200,
      data: {
        items: [
          novedad(1),
          novedad(2, {
            alcance: "RESIDENTES",
            conjuntos: [{ id_conjunto_residencial: "c-1", nombre_conjunto: "Torres del Sol" }],
            fecha_expiracion: enDias(3),
            editado: true,
          }),
          novedad(3, {
            alcance: "RECICLADORES",
            conjuntos: [
              { id_conjunto_residencial: "c-1", nombre_conjunto: "Torres del Sol" },
              { id_conjunto_residencial: "c-2", nombre_conjunto: "Villa Verde" },
            ],
            archivada: true,
          }),
        ],
        total: 3,
      },
    };
  });

  it("muestra cada novedad con su rol, su destino y sus etiquetas", async () => {
    await abrir();

    expect(await screen.findByText("Aviso de la plataforma 1")).toBeOnTheScreen();
    expect(screen.getByText("Todos los conjuntos")).toBeOnTheScreen();
    expect(screen.getAllByText("Torres del Sol")).toHaveLength(1);
    expect(screen.getByText("2 conjuntos")).toBeOnTheScreen();
    expect(screen.getByText("Expira en 3 días")).toBeOnTheScreen();
    expect(screen.getByText("Archivada")).toBeOnTheScreen();
    expect(screen.getByText("Editado")).toBeOnTheScreen();
    // «Residentes» y «Recicladores» salen solo en la tarjeta: el filtro es un campo cerrado.
    expect(screen.getAllByText("Residentes")).toHaveLength(1);
    expect(screen.getAllByText("Recicladores")).toHaveLength(1);
  });

  it("solo la novedad por vencer dice «Expira pronto», no la que le quedan 20 días", async () => {
    await abrir();
    await screen.findByText("Aviso de la plataforma 1");

    expect(screen.getAllByText(/^Expira en /)).toHaveLength(1);
  });

  it("empieza sin archivadas, en «Todas» y sin búsqueda", async () => {
    await abrir();
    await screen.findByText("Aviso de la plataforma 1");

    expect(pedidas()[0].params).toEqual({ limit: 20, offset: 0, incluir_archivadas: false });
    expect(
      screen.getByRole("button", { name: "Dirigidas a: Todas las novedades" }),
    ).toBeOnTheScreen();
    expect(screen.getByRole("switch", { name: "Ver archivadas" })).not.toBeChecked();
  });

  it("filtra por rol y manda el alcance al servidor", async () => {
    const usuario = await abrir();
    await screen.findByText("Aviso de la plataforma 1");

    await usuario.press(screen.getByRole("button", { name: "Dirigidas a: Todas las novedades" }));
    await usuario.press(screen.getByRole("radio", { name: "Recicladores" }));

    await waitFor(() => expect(pedidas().at(-1)?.params?.alcance).toBe("RECICLADORES"));
    expect(
      await screen.findByRole("button", { name: "Dirigidas a: Recicladores" }),
    ).toBeOnTheScreen();
  });

  it("«Ver archivadas» manda incluir_archivadas en verdadero", async () => {
    await abrir();
    await screen.findByText("Aviso de la plataforma 1");

    await fireEvent(screen.getByRole("switch", { name: "Ver archivadas" }), "valueChange", true);

    await waitFor(() => expect(pedidas().at(-1)?.params?.incluir_archivadas).toBe(true));
    expect(await screen.findByText("Aviso de la plataforma 1")).toBeOnTheScreen();
    expect(screen.getByRole("switch", { name: "Ver archivadas" })).toBeChecked();
  });

  it("busca por texto después de dejar de escribir, sin pedir en cada tecla", async () => {
    const usuario = await abrir();
    await screen.findByText("Aviso de la plataforma 1");
    const antes = pedidas().length;

    await usuario.type(screen.getByLabelText("Buscar en el texto de la novedad…"), "  agua ");

    await waitFor(() => expect(pedidas().at(-1)?.params?.search).toBe("agua"), { timeout: 4000 });
    expect(pedidas().length - antes).toBe(1);
  });

  it("sin novedades lo dice con amabilidad", async () => {
    respuesta = { status: 200, data: { items: [], total: 0 } };
    await abrir();

    expect(await screen.findByText("Todavía no has publicado ninguna novedad.")).toBeOnTheScreen();
  });

  it("con un filtro y sin resultados dice que no hay con esos filtros", async () => {
    const usuario = await abrir();
    await screen.findByText("Aviso de la plataforma 1");

    respuesta = { status: 200, data: { items: [], total: 0 } };
    await usuario.press(screen.getByRole("button", { name: "Dirigidas a: Todas las novedades" }));
    await usuario.press(screen.getByRole("radio", { name: "Residentes" }));

    expect(await screen.findByText("Ninguna novedad coincide con esos filtros.")).toBeOnTheScreen();
  });

  it("si falla ofrece «Reintentar» y vuelve a pedir", async () => {
    respuesta = { status: 500 };
    const usuario = await abrir();
    const reintentar = await screen.findByRole("button", { name: "Reintentar" });

    respuesta = { status: 200, data: { items: [novedad(1)], total: 1 } };
    await usuario.press(reintentar);

    expect(await screen.findByText("Aviso de la plataforma 1")).toBeOnTheScreen();
  });

  it("dice qué pasó cuando otra pantalla avisa un cambio y vuelve a pedir la lista", async () => {
    await abrir();
    await screen.findByText("Aviso de la plataforma 1");
    const antes = pedidas().length;

    await act(async () => avisarCambioDeNovedades("Novedad publicada."));

    expect(await screen.findByText("Novedad publicada.")).toBeOnTheScreen();
    await waitFor(() => expect(pedidas().length).toBeGreaterThan(antes));
  });
});
