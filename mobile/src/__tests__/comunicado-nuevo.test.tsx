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
// ¿Para qué? Así se prueba lo nuestro (qué texto se manda y qué errores salen) sin depender del calendario del teléfono.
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

// ¿Qué? Pruebas del formulario «Nuevo comunicado»: qué se manda al servidor, las reglas de las fechas y qué pasa si falla el envío.
// ¿Para qué? Un comunicado mal armado (Convocatoria sin fecha del evento, un mensaje vacío) o que se pierde al fallar el envío
//           deja al administrador sin saber si su aviso salió.
// ¿Impacto? Se entra desde el botón «+ Nuevo comunicado» de la lista, como en la app; el backend está simulado.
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
};

let conjuntos: (typeof CONJUNTO_A)[] = [];
let respuestaPublicar: { status: number; data?: unknown } = { status: 201, data: {} };
let publicados: { id_comunicado: string }[] = [];

const enDias = (n: number) => new Date(Date.now() + n * 86_400_000);

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "post" && esRuta(config, "/comunicados")) {
      if (respuestaPublicar.status === 201) {
        publicados = [{ id_comunicado: "nuevo" }];
      }
      return respuestaPublicar;
    }
    if (esRuta(config, "comunicados/mis-comunicados")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: conjuntos };
    if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
      return { status: 200, data: [] };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-conjunto/comunicados" });
  const usuario = userEvent.setup();
  await usuario.press(await screen.findByRole("button", { name: "+ Nuevo comunicado" }));
  await screen.findByText("Mensaje");
  return usuario;
}

const cuerpo = () =>
  llamadas.find((c) => c.method === "post" && esRuta(c, "/comunicados"))?.data as
    Record<string, unknown> | undefined;
const cuerpoJson = () => (typeof cuerpo() === "string" ? JSON.parse(cuerpo() as never) : cuerpo());

describe("Nuevo comunicado", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    conjuntos = [CONJUNTO_A];
    respuestaPublicar = { status: 201, data: {} };
    publicados = [];
    mockFecha = enDias(10);
  });

  it("publica un informativo con el conjunto y los valores por defecto, y vuelve a la lista con el aviso", async () => {
    const usuario = await abrir();

    await usuario.type(screen.getByLabelText("Mensaje"), "Corte de agua el sábado", {
      skipBlur: true,
    });
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-conjunto/comunicados"));
    expect(cuerpoJson()).toEqual({
      id_conjunto_residencial: "c-a",
      destinatarios: "AMBOS",
      tipo: "INFORMATIVO",
      texto: "Corte de agua el sábado",
      url_adjunto: null,
      fecha_evento: null,
      fecha_expiracion: null,
    });
    expect(
      await screen.findByText("Comunicado publicado.", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(publicados).toHaveLength(1);
  });

  it("con un solo conjunto no hay selector de conjunto", async () => {
    await abrir();

    expect(screen.queryByText("Torres del Sol")).not.toBeOnTheScreen();
  });

  it("sin mensaje, «Publicar» está apagado y al salir del campo dice qué falta", async () => {
    const usuario = await abrir();

    expect(screen.getByRole("button", { name: "Publicar" })).toBeDisabled();
    await usuario.type(screen.getByLabelText("Mensaje"), " ");

    expect(await screen.findByText("El texto del comunicado es obligatorio.")).toBeOnTheScreen();
    expect(cuerpo()).toBeUndefined();
  });

  it("la Convocatoria pide la fecha del evento y sugiere la expiración (el día siguiente)", async () => {
    const usuario = await abrir();
    await usuario.type(screen.getByLabelText("Mensaje"), "Asamblea", { skipBlur: true });

    await usuario.press(screen.getByRole("button", { name: /^Tipo de comunicado:/ }));
    await usuario.press(screen.getByRole("radio", { name: "Convocatoria" }));
    expect(screen.getByRole("button", { name: "Publicar" })).toBeDisabled();
    // ¿Qué? Abrir y cerrar el calendario sin elegir es «salir del campo»: ahí sale el error.
    await usuario.press(screen.getByRole("button", { name: /Fecha del evento/ }));
    await usuario.press(screen.getByText("Listo"));
    expect(
      await screen.findByText(
        "Los comunicados de tipo Convocatoria necesitan la fecha del evento.",
      ),
    ).toBeOnTheScreen();
    expect(cuerpo()).toBeUndefined();

    await usuario.press(screen.getByRole("button", { name: /Fecha del evento/ }));
    await usuario.press(screen.getByLabelText("Calendario"));
    expect(screen.getByText(/Expira: sugerida/)).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(cuerpo()).toBeDefined());
    expect(cuerpoJson()).toMatchObject({
      tipo: "CONVOCATORIA",
      fecha_evento: fechaDeSelector(mockFecha),
      fecha_expiracion: null,
    });
  });

  it("una expiración elegida se ve completa y se manda como el final de ese día", async () => {
    const usuario = await abrir();
    await usuario.type(screen.getByLabelText("Mensaje"), "Aviso", { skipBlur: true });

    await usuario.press(screen.getByRole("button", { name: /Fecha de expiración/ }));
    await usuario.press(screen.getByLabelText("Calendario"));
    expect(screen.queryByText(/Expira: sugerida/)).not.toBeOnTheScreen();
    expect(screen.queryByText("Quitar fecha")).not.toBeOnTheScreen();
    expect(screen.getByText(new RegExp(String(mockFecha.getFullYear())))).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(cuerpo()).toBeDefined());
    expect(cuerpoJson()).toMatchObject({
      fecha_expiracion: `${fechaDeSelector(mockFecha)}T23:59:59`,
    });
  });

  it("una fecha de más de 365 días no se envía", async () => {
    mockFecha = enDias(400);
    const usuario = await abrir();
    await usuario.type(screen.getByLabelText("Mensaje"), "Aviso", { skipBlur: true });

    await usuario.press(screen.getByRole("button", { name: /Fecha de expiración/ }));
    await usuario.press(screen.getByLabelText("Calendario"));

    expect(await screen.findByText(/no puede superar 365 días/)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Publicar" })).toBeDisabled();
    expect(cuerpo()).toBeUndefined();
  });

  it("cambia los destinatarios y los manda", async () => {
    const usuario = await abrir();
    await usuario.type(screen.getByLabelText("Mensaje"), "Aviso", { skipBlur: true });

    await usuario.press(screen.getByRole("button", { name: /^Para:/ }));
    await usuario.press(screen.getByRole("radio", { name: "Recicladores" }));
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(cuerpo()).toBeDefined());
    expect(cuerpoJson()).toMatchObject({ destinatarios: "RECICLADORES" });
  });

  it("con varios conjuntos muestra el selector y usa el primero por defecto", async () => {
    conjuntos = [CONJUNTO_A, CONJUNTO_B];
    const usuario = await abrir();

    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
    await usuario.type(screen.getByLabelText("Mensaje"), "Aviso", { skipBlur: true });
    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(cuerpo()).toBeDefined());
    expect(cuerpoJson()).toMatchObject({ id_conjunto_residencial: "c-a" });
  });

  it("si publicar falla, se queda con lo escrito y dice el motivo", async () => {
    respuestaPublicar = { status: 403, data: { detail: "No administras este conjunto." } };
    const usuario = await abrir();
    await usuario.type(screen.getByLabelText("Mensaje"), "Texto largo importante", {
      skipBlur: true,
    });

    await usuario.press(screen.getByRole("button", { name: "Publicar" }));

    expect(await screen.findByText("No administras este conjunto.")).toBeOnTheScreen();
    expect(screen.getByDisplayValue("Texto largo importante")).toBeOnTheScreen();
    expect(screen).toHavePathname("/admin-conjunto/nuevo-comunicado");
  });

  it("«Cancelar» vuelve a la lista sin enviar nada", async () => {
    const usuario = await abrir();

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-conjunto/comunicados"));
    expect(cuerpo()).toBeUndefined();
  });

  it("«Cancelar» con algo escrito pregunta antes: «Seguir editando» se queda y «Sí, descartar» sale", async () => {
    const usuario = await abrir();
    await usuario.type(screen.getByLabelText("Mensaje"), "A medias", { skipBlur: true });

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByText("¿Descartar los cambios?")).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Seguir editando" }));
    expect(screen.getByDisplayValue("A medias")).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Volver" }));
    await usuario.press(screen.getByRole("button", { name: "Sí, descartar" }));
    await waitFor(() => expect(screen).toHavePathname("/admin-conjunto/comunicados"));
    expect(cuerpo()).toBeUndefined();
  });

  it("sin conjuntos lo dice", async () => {
    conjuntos = [];
    await abrir().catch(() => undefined);

    expect(await screen.findByText("No administras ningún conjunto todavía.")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "comunicados/mis-comunicados")) {
        return { status: 200, data: { items: [], total: 0 } };
      }
      if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: conjuntos };
      if (esRuta(config, "no-leidas-por-conjunto") || esRuta(config, "mis-notificaciones")) {
        return { status: 200, data: [] };
      }
      return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
    });
    await renderRouter("./src/app", { initialUrl: "/admin-conjunto/nuevo-comunicado" });

    expect(await screen.findByText("Message")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Publish" })).toBeOnTheScreen();
  });
});
