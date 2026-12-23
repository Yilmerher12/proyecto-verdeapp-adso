import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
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

// ¿Qué? Pruebas de «Editar novedad»: el formulario llega con los datos puestos, el rol y los conjuntos no se pueden cambiar, y solo se
//       manda lo editable (texto, adjunto, video y fecha).
// ¿Para qué? El backend ignora o rechaza un cambio de rol o de conjuntos; si la app los mandara, una edición «inocente» podría fallar o
//           confundir. Y una novedad archivada no se edita.
// ¿Impacto? Se llega tocando una tarjeta y luego «Editar novedad», como en la app; el backend está simulado.
const DIA = 24 * 60 * 60 * 1000;
const NOVEDAD = {
  id_novedad: "n-1",
  alcance: "RESIDENTES",
  texto: "Habrá corte de agua el sábado",
  url_adjunto: "/uploads/adjuntos/aviso.png",
  url_video: "https://youtu.be/dQw4w9WgXcQ",
  conjuntos: [{ id_conjunto_residencial: "c-1", nombre_conjunto: "Torres del Sol" }],
  fecha_expiracion: new Date(Date.now() + 20 * DIA).toISOString(),
  created_at: "2026-12-01T15:00:00Z",
  editado: false,
  archivada: false,
};

let item: Record<string, unknown> = NOVEDAD;
let respuestaEditar: { status: number; data?: unknown } = { status: 200, data: NOVEDAD };

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "patch" && esRuta(config, "/novedades/")) return respuestaEditar;
    if (esRuta(config, "novedades/todas"))
      return { status: 200, data: { items: [item], total: 1 } };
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
  const usuario = userEvent.setup();
  await usuario.press(await screen.findByLabelText(/Habrá corte de agua/));
  await usuario.press(await screen.findByRole("button", { name: "Editar novedad" }));
  await screen.findByLabelText("Mensaje");
  return usuario;
}

const ediciones = () => llamadas.filter((c) => c.method === "patch" && esRuta(c, "/novedades/"));
const cuerpoJson = () => JSON.parse(ediciones()[0]?.data as string);

describe("Editar novedad", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    item = NOVEDAD;
    respuestaEditar = { status: 200, data: NOVEDAD };
    mockFecha = new Date(Date.now() + 10 * DIA);
  });

  it("llega con los datos puestos y con el rol y los conjuntos apagados", async () => {
    await abrir();

    expect(screen).toHavePathname("/admin-sistema/editar-novedad");
    expect(screen.getByLabelText("Mensaje")).toHaveDisplayValue("Habrá corte de agua el sábado");
    expect(screen.getByLabelText("Enlace de video de YouTube (opcional)")).toHaveDisplayValue(
      "https://youtu.be/dQw4w9WgXcQ",
    );
    expect(screen.getByRole("button", { name: "Cambiar imagen" })).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: /Residentes/ })).toBeSelected();
    expect(screen.getByRole("radio", { name: /Residentes/ })).toBeDisabled();
    expect(screen.getByRole("radio", { name: /Elegir conjuntos/ })).toBeSelected();
    expect(screen.getByRole("radio", { name: /Elegir conjuntos/ })).toBeDisabled();
    expect(screen.getByText(/no se pueden cambiar después de publicar/)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeOnTheScreen();
  });

  it("guarda solo lo editable, sin rol ni conjuntos, y vuelve a la lista con el aviso", async () => {
    const usuario = await abrir();

    await usuario.clear(screen.getByLabelText("Mensaje"));
    await usuario.type(screen.getByLabelText("Mensaje"), "Corte de agua el domingo", {
      skipBlur: true,
    });
    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/novedades"));
    expect(ediciones()[0].url).toBe("/api/v1/novedades/n-1");
    expect(cuerpoJson()).toEqual({
      texto: "Corte de agua el domingo",
      url_adjunto: "/uploads/adjuntos/aviso.png",
      url_video: "https://youtu.be/dQw4w9WgXcQ",
      fecha_expiracion: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T23:59:59$/),
    });
    expect(cuerpoJson()).not.toHaveProperty("alcance");
    expect(cuerpoJson()).not.toHaveProperty("conjuntos");
    expect(
      await screen.findByText("Novedad actualizada.", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it("se puede quitar el video y la imagen", async () => {
    const usuario = await abrir();

    await usuario.clear(screen.getByLabelText("Enlace de video de YouTube (opcional)"));
    await usuario.press(screen.getByRole("button", { name: "Quitar imagen" }));
    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(ediciones()).toHaveLength(1));
    expect(cuerpoJson()).toMatchObject({ url_adjunto: null, url_video: null });
  });

  it("sin mensaje no guarda y dice qué falta", async () => {
    const usuario = await abrir();

    await usuario.clear(screen.getByLabelText("Mensaje"));
    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("El texto de la novedad es obligatorio.")).toBeOnTheScreen();
    expect(ediciones()).toHaveLength(0);
  });

  it("si el servidor rechaza, muestra su motivo y conserva lo escrito", async () => {
    respuestaEditar = { status: 400, data: { detail: "La novedad ya fue archivada." } };
    const usuario = await abrir();

    await usuario.type(screen.getByLabelText("Mensaje"), " (corregido)", { skipBlur: true });
    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("La novedad ya fue archivada.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/admin-sistema/editar-novedad");
    expect(screen.getByLabelText("Mensaje")).toHaveDisplayValue(
      "Habrá corte de agua el sábado (corregido)",
    );
  });

  it("una novedad archivada no ofrece «Editar novedad» ni se puede editar por la dirección", async () => {
    item = { ...NOVEDAD, archivada: true };
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "novedades/todas")) {
        return { status: 200, data: { items: [item], total: 1 } };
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
    await renderRouter("./src/app", { initialUrl: "/admin-sistema/novedades" });
    const usuario = userEvent.setup();
    await usuario.press(await screen.findByLabelText(/Habrá corte de agua/));

    expect(
      await screen.findByText("Esta novedad está archivada y ya no se puede editar."),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Editar novedad" })).not.toBeOnTheScreen();
  });

  it("abierta sin pasar por la lista dice que ya no está disponible", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular(() => ({ status: 200, data: perfilDePrueba({ role_id: 1 }) }));
    await renderRouter("./src/app", { initialUrl: "/admin-sistema/editar-novedad?id=otra" });

    expect(await screen.findByText("Esta novedad ya no está disponible.")).toBeOnTheScreen();
  });
});
