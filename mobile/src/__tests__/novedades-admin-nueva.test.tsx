import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { fechaDeSelector } from "@/comunicados/reglas";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? El calendario del sistema es código nativo y no existe en Jest: se cambia por un botón que «elige» la fecha de `mockFecha`.
let mockFecha = new Date();
jest.mock("@react-native-community/datetimepicker", () => {
  const { Pressable, Text } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: ({ onValueChange }: { onValueChange: (e: { type: string }, f: Date) => void }) => (
      <Pressable
        accessibilityLabel="Calendario"
        onPress={() => onValueChange({ type: "set" }, mockFecha)}
      >
        <Text>calendario</Text>
      </Pressable>
    ),
  };
});

// ¿Qué? Pruebas del formulario «Nueva novedad» del Administrador del Sistema: qué se manda al servidor (rol, conjuntos, texto, video,
//       fecha), las reglas de validación y qué pasa si falla el envío.
// ¿Para qué? Una novedad llega a TODOS los usuarios de su rol: un destino mal armado (todos los conjuntos por error, o ninguno), un video
//           que no abre o un mensaje que se pierde al fallar el envío es un aviso masivo equivocado.
// ¿Impacto? Se entra desde el botón «+ Nueva novedad» de la lista, como en la app; el backend está simulado.
const CONJUNTOS = [
  {
    id_conjunto_residencial: "c-a",
    nombre_conjunto: "Torres del Sol",
    direccion: "Cra 80 # 12-20",
    nombre_localidad: "Kennedy",
  },
  {
    id_conjunto_residencial: "c-b",
    nombre_conjunto: "Villa Verde",
    direccion: "Calle 9 # 4-15",
    nombre_localidad: "Kennedy",
  },
];

let respuestaPublicar: { status: number; data?: unknown } = { status: 201, data: {} };

// Elige en una lista que sube desde abajo.
async function elegir(usuario: ReturnType<typeof userEvent.setup>, campo: RegExp, opcion: string) {
  await usuario.press(screen.getByRole("button", { name: campo }));
  await usuario.press(await screen.findByRole("radio", { name: opcion }));
}

async function escribirMensaje(usuario: ReturnType<typeof userEvent.setup>, texto: string) {
  await usuario.type(screen.getByLabelText("Mensaje"), texto, { skipBlur: true });
}

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "post" && esRuta(config, "/novedades")) return respuestaPublicar;
    if (esRuta(config, "novedades/todas")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "geography/conjuntos/todos")) return { status: 200, data: CONJUNTOS };
    if (esRuta(config, "novedades-enviadas/soporte")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "solicitudes-desvinculacion")) return { status: 200, data: [] };
    if (esRuta(config, "geography/localidades")) {
      return { status: 200, data: [{ id_localidad: 8, nombre_localidad: "Kennedy" }] };
    }
    if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
    return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-sistema/novedades" });
  const usuario = userEvent.setup();
  await usuario.press(await screen.findByRole("button", { name: "+ Nueva novedad" }));
  await screen.findByLabelText("Mensaje");
  return usuario;
}

const publicaciones = () => llamadas.filter((c) => c.method === "post" && esRuta(c, "/novedades"));
const cuerpoJson = () => JSON.parse(publicaciones()[0]?.data as string);
const enDias = (n: number) => new Date(Date.now() + n * 86_400_000);

describe("Nueva novedad", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    respuestaPublicar = { status: 201, data: {} };
    mockFecha = enDias(10);
  });

  it("publica para todos los conjuntos con los valores por defecto y vuelve a la lista con el aviso", async () => {
    const usuario = await abrir();

    expect(screen.getByText(/aviso masivo/)).toBeOnTheScreen();
    await usuario.type(screen.getByLabelText("Mensaje"), "Mantenimiento de la plataforma", {
      skipBlur: true,
    });
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/novedades"));
    expect(cuerpoJson()).toEqual({
      alcance: "TODOS",
      texto: "Mantenimiento de la plataforma",
      url_adjunto: null,
      url_video: null,
      conjuntos: [],
      fecha_expiracion: null,
    });
    expect(
      await screen.findByText("Novedad publicada.", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it("muestra la expiración sugerida (30 días) mientras no se elige fecha", async () => {
    await abrir();

    expect(screen.getByText(/^Expira: sugerida /)).toBeOnTheScreen();
  });

  it("manda el rol elegido", async () => {
    const usuario = await abrir();

    await elegir(usuario, /^Para:/, "Recicladores");
    await escribirMensaje(usuario, "Para recicladores");
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(publicaciones()).toHaveLength(1));
    expect(cuerpoJson().alcance).toBe("RECICLADORES");
  });

  const campoConjuntos = () => screen.getByRole("button", { name: /^Conjuntos:/ });

  async function entrarAKennedy(usuario: ReturnType<typeof userEvent.setup>) {
    await usuario.press(campoConjuntos());
    await usuario.press(await screen.findByRole("button", { name: "Elegir conjuntos" }));
    await usuario.press(await screen.findByRole("button", { name: /^Kennedy/ }));
  }

  it("elige conjuntos entrando a su localidad y manda solo sus ids", async () => {
    const usuario = await abrir();

    await entrarAKennedy(usuario);
    await usuario.press(await screen.findByRole("checkbox", { name: "Torres del Sol" }));
    await usuario.press(screen.getByRole("checkbox", { name: "Villa Verde" }));
    await usuario.press(screen.getByRole("button", { name: "Localidades" }));
    expect(screen.getByRole("button", { name: "Kennedy, 2 elegidos" })).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Listo (2 de 100)" }));

    expect(campoConjuntos()).toHaveAccessibleName("Conjuntos: 2 conjuntos de Kennedy");
    await escribirMensaje(usuario, "Reunión en dos conjuntos");
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(publicaciones()).toHaveLength(1));
    expect(cuerpoJson().conjuntos).toEqual(["c-a", "c-b"]);
    expect(
      llamadas.some(
        (c) =>
          esRuta(c, "conjuntos/todos") && c.params?.id_localidad === 8 && c.params.limit === 50,
      ),
    ).toBe(true);
  });

  it("con un solo conjunto el campo dice su nombre", async () => {
    const usuario = await abrir();

    await entrarAKennedy(usuario);
    await usuario.press(await screen.findByRole("checkbox", { name: "Villa Verde" }));
    await usuario.press(screen.getByRole("button", { name: "Listo (1 de 100)" }));

    expect(campoConjuntos()).toHaveAccessibleName("Conjuntos: Villa Verde");
  });

  it("dentro de una localidad busca por nombre solo en ella", async () => {
    const usuario = await abrir();

    await entrarAKennedy(usuario);
    await usuario.type(screen.getByLabelText("Buscar en Kennedy"), "torres");

    await waitFor(() =>
      expect(
        llamadas.some((c) => c.params?.search === "torres" && c.params.id_localidad === 8),
      ).toBe(true),
    );
  });

  it("entrar a elegir sin marcar ninguno deja «Publicar» apagado; elegir «Todos» lo arregla", async () => {
    const usuario = await abrir();
    await escribirMensaje(usuario, "Sin conjuntos");

    await usuario.press(campoConjuntos());
    await usuario.press(await screen.findByRole("button", { name: "Elegir conjuntos" }));
    await usuario.press(await screen.findByRole("button", { name: "Listo (0 de 100)" }));

    expect(campoConjuntos()).toHaveAccessibleName("Conjuntos: Elige uno o más");
    expect(screen.getByRole("button", { name: "Publicar" })).toBeDisabled();

    await usuario.press(campoConjuntos());
    await usuario.press(await screen.findByRole("radio", { name: "Todos los conjuntos" }));
    expect(screen.getByRole("button", { name: "Publicar" })).toBeEnabled();
  });

  it("sin mensaje «Publicar» está apagado y al salir del campo dice qué falta", async () => {
    const usuario = await abrir();

    expect(screen.getByRole("button", { name: "Publicar" })).toBeDisabled();
    await usuario.type(screen.getByLabelText("Mensaje"), "   ");

    expect(await screen.findByText("El texto de la novedad es obligatorio.")).toBeOnTheScreen();
  });

  it("un video que no es de YouTube no envía y explica por qué", async () => {
    const usuario = await abrir();

    await usuario.type(screen.getByLabelText("Mensaje"), "Con video", { skipBlur: true });
    await usuario.type(
      screen.getByLabelText("Enlace de video de YouTube (opcional)"),
      "https://vimeo.com/123456789",
    );
    expect(screen.getByRole("button", { name: "Publicar" })).toBeDisabled();

    expect(await screen.findByText(/El video debe ser un enlace de YouTube/)).toBeOnTheScreen();
    expect(publicaciones()).toHaveLength(0);
  });

  it("un video de YouTube válido se envía sin espacios sobrantes", async () => {
    const usuario = await abrir();

    await usuario.type(screen.getByLabelText("Mensaje"), "Con video", { skipBlur: true });
    await usuario.type(
      screen.getByLabelText("Enlace de video de YouTube (opcional)"),
      " https://youtu.be/dQw4w9WgXcQ ",
      { skipBlur: true },
    );
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(publicaciones()).toHaveLength(1));
    expect(cuerpoJson().url_video).toBe("https://youtu.be/dQw4w9WgXcQ");
  });

  it("la fecha elegida se manda como día local al final del día, sin correrse", async () => {
    const usuario = await abrir();

    await usuario.type(screen.getByLabelText("Mensaje"), "Con fecha", { skipBlur: true });
    await usuario.press(screen.getByRole("button", { name: /Fecha de expiración/ }));
    await usuario.press(screen.getByLabelText("Calendario"));
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(publicaciones()).toHaveLength(1));
    expect(cuerpoJson().fecha_expiracion).toBe(`${fechaDeSelector(mockFecha)}T23:59:59`);
  });

  it("si el servidor rechaza, muestra su motivo y no pierde lo escrito", async () => {
    respuestaPublicar = { status: 422, data: { detail: "El texto no puede estar vacío." } };
    const usuario = await abrir();

    await usuario.type(screen.getByLabelText("Mensaje"), "Aviso importante", { skipBlur: true });
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    expect(await screen.findByText("El texto no puede estar vacío.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/admin-sistema/nueva-novedad");
    expect(screen.getByLabelText("Mensaje")).toHaveDisplayValue("Aviso importante");

    respuestaPublicar = { status: 201, data: {} };
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));
    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/novedades"));
  });

  it("cancelar sin cambios vuelve a la lista sin preguntar", async () => {
    const usuario = await abrir();

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/novedades"));
    expect(publicaciones()).toHaveLength(0);
  });

  it("con algo escrito, volver pregunta antes de descartarlo", async () => {
    const usuario = await abrir();

    await escribirMensaje(usuario, "Borrador");
    await usuario.press(screen.getByRole("button", { name: "Volver" }));

    expect(screen.getByText("¿Descartar los cambios?")).toBeOnTheScreen();
    expect(screen).toHavePathname("/admin-sistema/nueva-novedad");
    await usuario.press(screen.getByRole("button", { name: "Sí, descartar" }));
    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/novedades"));
    expect(publicaciones()).toHaveLength(0);
  });
});
