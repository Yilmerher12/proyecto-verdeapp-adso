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

// ¿Qué? Pruebas de «Editar comunicado»: el formulario llega con los datos puestos, el conjunto y los destinatarios no se tocan, qué se
//       manda al servidor y qué pasa con un comunicado vencido.
// ¿Para qué? Editar cambia lo que ya ven residentes y recicladores. Un comunicado vencido que se guarda sin fecha nueva seguiría vencido,
//           y cambiar el conjunto o los destinatarios (que el backend no permite) rompería el aviso.
// ¿Impacto? Se entra tocando la tarjeta y «Editar comunicado», como en la app; el backend está simulado.
const enDias = (n: number) => new Date(Date.now() + n * 86_400_000);
// ¿Qué? Una expiración dentro de los 365 días que acepta el backend: con una fecha más lejana el formulario no deja guardar.
const EXPIRA = `${enDias(30).toISOString().slice(0, 10)}T23:59:59Z`;

function comunicado(extra: Record<string, unknown> = {}) {
  return {
    id_comunicado: "c-1",
    id_conjunto_residencial: "c-a",
    nombre_conjunto: "Torres del Sol",
    destinatarios: "RESIDENTES",
    tipo: "INFORMATIVO",
    texto: "Corte de agua el sábado",
    url_adjunto: null,
    fecha_evento: null,
    fecha_expiracion: EXPIRA,
    created_at: "2026-12-02T15:00:00Z",
    editado: false,
    ...extra,
  };
}

let vigentes: ReturnType<typeof comunicado>[] = [];
let vencidos: ReturnType<typeof comunicado>[] = [];
let respuestaEditar: { status: number; data?: unknown } = { status: 200, data: {} };

async function abrir(vigencia: "VIGENTES" | "VENCIDOS" = "VIGENTES") {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "patch" && esRuta(config, "comunicados/c-1")) return respuestaEditar;
    if (esRuta(config, "comunicados/mis-comunicados")) {
      const params = (config.params ?? {}) as { vigencia?: string };
      const lista = params.vigencia === "VENCIDOS" ? vencidos : vigentes;
      return { status: 200, data: { items: lista, total: lista.length } };
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [] };
    if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
      return { status: 200, data: [] };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto/comunicados" });
  const usuario = userEvent.setup();
  if (vigencia === "VENCIDOS")
    await usuario.press(await screen.findByRole("tab", { name: "Vencidos" }));
  await usuario.press(await screen.findByLabelText(/Corte de agua/));
  await usuario.press(await screen.findByRole("button", { name: "Editar comunicado" }));
  await screen.findByText("Guardar cambios");
  return usuario;
}

const peticion = () => llamadas.find((c) => c.method === "patch" && esRuta(c, "comunicados/c-1"));
const cuerpo = () => {
  const datos = peticion()?.data;
  return typeof datos === "string" ? JSON.parse(datos) : datos;
};

describe("Editar comunicado", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    vigentes = [comunicado()];
    vencidos = [];
    respuestaEditar = { status: 200, data: {} };
    mockFecha = enDias(10);
  });

  it("llega con el mensaje y los datos puestos; el conjunto y los destinatarios no se pueden cambiar", async () => {
    await abrir();

    expect(screen.getByDisplayValue("Corte de agua el sábado")).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: /Residentes/ })).toBeSelected();
    expect(screen.getByRole("radio", { name: /Residentes/ })).toBeDisabled();
    expect(screen.getByText(/no se pueden cambiar después de publicar/)).toBeOnTheScreen();
  });

  it("guarda el mensaje nuevo con un PATCH y vuelve a la lista con el aviso", async () => {
    const usuario = await abrir();

    const campo = screen.getByDisplayValue("Corte de agua el sábado");
    await usuario.clear(campo);
    await usuario.type(campo, "Corte de agua el domingo", { skipBlur: true });
    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-conjunto/comunicados"));
    expect(cuerpo()).toEqual({
      tipo: "INFORMATIVO",
      texto: "Corte de agua el domingo",
      url_adjunto: null,
      fecha_evento: null,
      fecha_expiracion: EXPIRA.replace("Z", ""),
    });
    expect(cuerpo()).not.toHaveProperty("destinatarios");
    expect(cuerpo()).not.toHaveProperty("id_conjunto_residencial");
    expect(
      await screen.findByText("Comunicado actualizado.", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it("la imagen que ya tenía se conserva, y «Quitar imagen» la borra", async () => {
    vigentes = [comunicado({ url_adjunto: "/uploads/adjuntos/foto.png" })];
    const usuario = await abrir();
    expect(screen.getByRole("button", { name: "Cambiar imagen" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Quitar imagen" })).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(peticion()).toBeDefined());
    expect(cuerpo()).toMatchObject({ url_adjunto: "/uploads/adjuntos/foto.png" });
  });

  it("«Quitar imagen» manda url_adjunto en null", async () => {
    vigentes = [comunicado({ url_adjunto: "/uploads/adjuntos/foto.png" })];
    const usuario = await abrir();

    await usuario.press(screen.getByRole("button", { name: "Quitar imagen" }));
    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(peticion()).toBeDefined());
    expect(cuerpo()).toMatchObject({ url_adjunto: null });
  });

  it("un comunicado vencido pide una fecha nueva y, al guardarla, la lista pasa a «Vigentes»", async () => {
    vencidos = [comunicado({ fecha_expiracion: "2026-11-30T23:59:59Z" })];
    const usuario = await abrir("VENCIDOS");
    expect(screen.getByText(/Este comunicado ya venció/)).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByText(/hoy o una fecha futura/)).toBeOnTheScreen();
    expect(peticion()).toBeUndefined();

    await usuario.press(screen.getByRole("button", { name: /Fecha de expiración/ }));
    await usuario.press(screen.getByLabelText("Calendario"));
    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(peticion()).toBeDefined());
    expect(cuerpo()).toMatchObject({ fecha_expiracion: `${fechaDeSelector(mockFecha)}T23:59:59` });
    await waitFor(() => expect(screen).toHavePathname("/admin-conjunto/comunicados"));
    expect(await screen.findByRole("tab", { name: "Vigentes" })).toBeSelected();
  });

  it("si guardar falla, se queda con lo escrito y dice el motivo", async () => {
    respuestaEditar = { status: 403, data: { detail: "No administras este conjunto." } };
    const usuario = await abrir();

    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("No administras este conjunto.")).toBeOnTheScreen();
    expect(screen.getByDisplayValue("Corte de agua el sábado")).toBeOnTheScreen();
  });

  it("sin pasar por la lista, dice que ya no está disponible", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular(() => ({ status: 200, data: perfilDePrueba({ role_id: 4 }) }));
    await renderRouter("./src/app", { initialUrl: "/admin-conjunto/editar-comunicado?id=otro" });

    expect(await screen.findByText("Este comunicado ya no está disponible")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "comunicados/mis-comunicados")) {
        return { status: 200, data: { items: vigentes, total: vigentes.length } };
      }
      if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [] };
      if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
        return { status: 200, data: [] };
      }
      return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
    });
    await renderRouter("./src/app", { initialUrl: "/admin-conjunto/comunicados" });
    const usuario = userEvent.setup();
    await usuario.press(await screen.findByLabelText(/Corte de agua/));
    await usuario.press(await screen.findByRole("button", { name: "Edit notice" }));

    expect(await screen.findByText("Save changes")).toBeOnTheScreen();
  });
});
