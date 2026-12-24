import "@testing-library/react-native/matchers";

import { fireEvent, screen, userEvent, waitFor } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { formatearFecha } from "@/fechas/formato";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de «Soporte técnico»: la fila en «Cuenta», las pestañas y «Mis novedades».
// ¿Para qué? Que cada rol (menos el Administrador del Sistema) llegue a la pantalla y que el estado, la prioridad y la
//           respuesta de cada consulta se lean con texto, no solo con color.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
type Novedad = components["schemas"]["NovedadEnviadaResponse"];

// ¿Qué? El selector de imágenes y la ventana de opciones se simulan: en Jest no hay cámara ni galería.
jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
const picker = jest.mocked(ImagePicker);
const FOTO = {
  uri: "file:///cache/foto.jpg",
  fileName: "foto.jpg",
  mimeType: "image/jpeg",
  fileSize: 200_000,
  width: 400,
  height: 400,
};

// ¿Qué? Respuestas que da el backend simulado a la subida de la imagen adjunta (una por intento).
let respuestasDeSubida: number[] = [];

function novedad(cambios: Partial<Novedad> = {}): Novedad {
  return {
    id: "s-1",
    texto: "Mi reporte de SHUT lleno o libre no se registró bien",
    estado: "NUEVA",
    prioridad: "MEDIA",
    created_at: "2026-12-10T15:00:00Z",
    ...cambios,
  };
}

async function abrir(
  url: string,
  rol: number,
  mias: Novedad[] | "error" = [],
  respuestaEnvio: number = 201,
  conjuntos: { id_conjunto_residencial: string; nombre_conjunto: string }[] = [],
) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "novedades-enviadas/mias")) {
      return mias === "error"
        ? { status: 500 }
        : { status: 200, data: { items: mias, total: mias.length } };
    }
    if (config.method === "post" && esRuta(config, "uploads/adjunto")) {
      const estado = respuestasDeSubida.shift() ?? 201;
      return estado === 201
        ? { status: 201, data: { url: "/uploads/adjuntos/a1.jpg" } }
        : { status: estado, data: { detail: "El archivo no es una imagen válida." } };
    }
    if (esRuta(config, "mis-conjuntos")) return { status: 200, data: conjuntos };
    if (config.method === "post" && esRuta(config, "novedades-enviadas")) {
      return respuestaEnvio === 201
        ? { status: 201, data: novedad() }
        : { status: respuestaEnvio, data: { detail: "No se pudo guardar." } };
    }
    return { status: 200, data: perfilDePrueba({ role_id: rol }) };
  });
  await renderRouter("./src/app", { initialUrl: url });
}

describe("Soporte técnico", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it.each([2, 3, 4])("el rol %i ve la fila en «Cuenta» y abre Soporte técnico", async (rol) => {
    await abrir("/cuenta", rol);

    await userEvent.setup().press(await screen.findByText("Soporte técnico"));

    expect(screen).toHavePathname("/soporte");
    expect(screen.getByRole("tab", { name: "Escribir" })).toBeOnTheScreen();
  });

  it("el Administrador del Sistema no ve la fila", async () => {
    await abrir("/cuenta", 1);
    await screen.findByText("Cambiar contraseña");

    expect(screen.queryByText("Soporte técnico")).toBeNull();
  });

  it("las pestañas cambian de vista y marcan la elegida", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();
    expect(screen.getByRole("tab", { name: "Escribir" })).toBeSelected();

    await usuario.press(screen.getByRole("tab", { name: "Mis novedades" }));

    expect(screen.getByRole("tab", { name: "Mis novedades" })).toBeSelected();
    expect(screen.getByRole("tab", { name: "Escribir" })).not.toBeSelected();
  });

  async function abrirDetalle(consulta: Novedad) {
    await abrir("/soporte", 2, [consulta]);
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole("tab", { name: "Mis novedades" }));
    await usuario.press(await screen.findByRole("button", { name: new RegExp(consulta.texto) }));
    return usuario;
  }

  it("la fila es corta y al tocarla se ve la prioridad y la respuesta", async () => {
    await abrirDetalle(
      novedad({
        estado: "RESUELTA",
        prioridad: "ALTA",
        respuesta: "Ya corregimos tu reporte.",
        respondida_at: "2026-12-11T10:00:00Z",
      }),
    );

    expect(await screen.findByText("Prioridad alta")).toBeOnTheScreen();
    expect(screen.getByTestId("avance")).toHaveAccessibleName("Resuelta");
    expect(
      screen.getByText(`Tú · ${formatearFecha("2026-12-10T15:00:00Z", "es")}`),
    ).toBeOnTheScreen();
    expect(screen.getByText("Ya corregimos tu reporte.")).toBeOnTheScreen();
    expect(
      screen.getByText(
        `Respuesta del Administrador del Sistema (${formatearFecha("2026-12-11T10:00:00Z", "es")})`,
      ),
    ).toBeOnTheScreen();
  });

  it("sin respuesta, el detalle lo dice", async () => {
    await abrirDetalle(novedad());

    expect(
      await screen.findByText("Todavía no hay respuesta. Te avisaremos cuando el equipo responda."),
    ).toBeOnTheScreen();
  });

  it("la fila trae miniatura y la foto se amplía desde el detalle", async () => {
    const usuario = await abrirDetalle(novedad({ url_imagen: "/uploads/adjuntos/captura.png" }));
    expect(screen.getByTestId("miniatura-consulta", { includeHiddenElements: true })).toBeTruthy();

    await usuario.press(await screen.findByRole("button", { name: "Ampliar imagen" }));

    expect(await screen.findByLabelText("Imagen ampliada")).toBeOnTheScreen();
  });

  it("sin consultas enviadas muestra el mensaje amable", async () => {
    await abrir("/soporte", 3, []);

    await userEvent.setup().press(screen.getByRole("tab", { name: "Mis novedades" }));

    expect(await screen.findByText("Todavía no has enviado ninguna novedad.")).toBeOnTheScreen();
  });

  it("si el servidor falla ofrece «Reintentar»", async () => {
    await abrir("/soporte", 4, "error");

    await userEvent.setup().press(screen.getByRole("tab", { name: "Mis novedades" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen(),
    );
  });
});

const envios = () => llamadas.filter((c) => c.method === "post" && esRuta(c, "novedades-enviadas"));
const cuerpoDelEnvio = () => JSON.parse(String(envios()[0].data));

const FALLA = "Algo no carga o la aplicación muestra un error";
const ENVIADA = "Consulta enviada. El Administrador del Sistema la revisará.";
type Usuario = ReturnType<typeof userEvent.setup>;

// ¿Qué? Elige el problema y pasa de la solución al formulario «Tu consulta».
async function irAlFormulario(usuario: Usuario, motivo: string = FALLA) {
  await usuario.press(await screen.findByRole("button", { name: motivo }));
  await usuario.press(
    screen.getByRole("button", { name: /^(No, contactar a VerdeApp|Contactar a VerdeApp)$/ }),
  );
}

const enviar = (usuario: Usuario) =>
  usuario.press(screen.getByRole("button", { name: "Enviar consulta" }));

function prepararSoporte() {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });
}

describe("formulario «Escribir»", () => {
  prepararSoporte();

  it.each([
    [2, "Mi conjunto, torre o apartamento no es el correcto"],
    [3, "No veo un conjunto en el que me autorizaron o no me llegó la invitación"],
    [4, "Los datos de mi conjunto están mal (NIT, dirección o total de apartamentos)"],
  ])("el rol %i ve primero sus motivos propios, los comunes y «Otros»", async (rol, propio) => {
    await abrir("/soporte", rol);

    expect(await screen.findByRole("button", { name: propio })).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "No puedo iniciar sesión o recuperar mi contraseña" }),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Otros" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Enviar consulta" })).toBeNull();
  });

  it("sin comentario envía el texto del motivo y pasa a «Mis novedades»", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();

    await irAlFormulario(usuario);
    await enviar(usuario);

    expect(await screen.findByText(ENVIADA)).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Mis novedades" })).toBeSelected();
    expect(cuerpoDelEnvio()).toEqual({
      texto: FALLA,
      motivo: "falla",
      url_imagen: null,
      id_conjunto_residencial: null,
    });
  });

  it("el comentario viaja dentro del texto, detrás del motivo", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();

    await irAlFormulario(usuario);
    await usuario.type(screen.getByLabelText("Comentario (opcional)"), "  Sale en blanco  ");
    await enviar(usuario);

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(cuerpoDelEnvio().texto).toBe(`${FALLA}: Sale en blanco`);
  });

  it("con «Otros» el comentario es obligatorio y se envía con el prefijo", async () => {
    await abrir("/soporte", 3);
    const usuario = userEvent.setup();

    await irAlFormulario(usuario, "Otros");
    expect(screen.getByRole("button", { name: "Enviar consulta" })).toBeDisabled();
    expect(screen.getByText("Con Otros, el comentario es obligatorio.")).toBeOnTheScreen();

    await usuario.type(
      screen.getByLabelText("Comentario (obligatorio)"),
      "  No sé a quién escribirle  ",
    );
    await enviar(usuario);

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(cuerpoDelEnvio()).toMatchObject({
      texto: "Otros: No sé a quién escribirle",
      motivo: "otros",
    });
  });

  it("si el servidor rechaza el envío muestra el motivo y conserva lo escrito", async () => {
    await abrir("/soporte", 2, [], 500);
    const usuario = userEvent.setup();

    await irAlFormulario(usuario);
    await usuario.type(screen.getByLabelText("Comentario (opcional)"), "Sale en blanco");
    await enviar(usuario);

    expect(await screen.findByText("No se pudo guardar.")).toBeOnTheScreen();
    expect(screen.getByDisplayValue("Sale en blanco")).toBeOnTheScreen();
  });

  it("«Cancelar» sin nada escrito vuelve a la lista sin preguntar", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();

    await irAlFormulario(usuario);
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.getByRole("tab", { name: "Escribir" })).toBeOnTheScreen();
    expect(screen.queryByText("¿Descartar los cambios?")).toBeNull();
  });

  it("«Cancelar» con algo escrito pregunta antes de borrarlo", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();

    await irAlFormulario(usuario);
    await usuario.type(screen.getByLabelText("Comentario (opcional)"), "Sale en blanco");
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));
    await usuario.press(screen.getByRole("button", { name: "Seguir editando" }));
    expect(screen.getByDisplayValue("Sale en blanco")).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));
    await usuario.press(screen.getByRole("button", { name: "Sí, descartar" }));

    expect(screen.getByRole("tab", { name: "Escribir" })).toBeOnTheScreen();
    await irAlFormulario(usuario);
    expect(screen.queryByDisplayValue("Sale en blanco")).toBeNull();
  });

  // En el teléfono, el botón atrás con la hoja abierta llega al `Modal` como `requestClose`.
  const atras = () =>
    fireEvent(screen.getByTestId("hoja-panel", { includeHiddenElements: true }), "requestClose");

  it("el botón atrás vuelve un paso y después cierra la hoja", async () => {
    await abrir("/soporte", 2);
    await irAlFormulario(userEvent.setup());

    await atras();
    expect(screen.getByText("Prueba esto primero")).toBeOnTheScreen();

    await atras();
    await waitFor(() => expect(screen.queryByText("Prueba esto primero")).toBeNull());
    expect(screen).toHavePathname("/soporte");
  });

  it("el Administrador de Conjunto con dos conjuntos elige de cuál habla", async () => {
    await abrir("/soporte", 4, [], 201, [
      { id_conjunto_residencial: "c-1", nombre_conjunto: "Altos de Usaquén" },
      { id_conjunto_residencial: "c-2", nombre_conjunto: "Torres del Parque" },
    ]);
    const usuario = userEvent.setup();

    await irAlFormulario(usuario);
    await usuario.press(
      await screen.findByRole("button", {
        name: "¿De qué conjunto hablas?: Ninguno en particular",
      }),
    );
    await usuario.press(await screen.findByText("Torres del Parque"));
    await enviar(usuario);

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(cuerpoDelEnvio().id_conjunto_residencial).toBe("c-2");
  });

  it("con un solo conjunto no muestra el campo", async () => {
    await abrir("/soporte", 4, [], 201, [
      { id_conjunto_residencial: "c-1", nombre_conjunto: "Altos de Usaquén" },
    ]);
    await irAlFormulario(userEvent.setup());

    expect(screen.queryByText("¿De qué conjunto hablas?")).toBeNull();
  });

  it("en inglés los pasos y el formulario salen traducidos", async () => {
    await i18n.changeLanguage("en");
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();

    await usuario.press(
      await screen.findByRole("button", { name: i18n.t("soporte.motivos.otros") }),
    );
    await usuario.press(screen.getByRole("button", { name: "Contact VerdeApp" }));

    expect(screen.getByLabelText("Comment (required)")).toBeOnTheScreen();
  });
});

describe("asistente «Prueba esto primero»", () => {
  prepararSoporte();

  async function elegir(rol: number, motivo: string) {
    await abrir("/soporte", rol);
    const usuario = userEvent.setup();
    await usuario.press(await screen.findByRole("button", { name: motivo }));
    return usuario;
  }

  it("un motivo con pasos los muestra antes del formulario", async () => {
    await elegir(2, FALLA);

    expect(screen.getByText("Prueba esto primero")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("1. Desliza hacia abajo en la pantalla para recargarla."),
    ).toBeOnTheScreen();
    expect(screen.getByText("¿Esto resolvió tu duda?")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Enviar consulta" })).toBeNull();
  });

  it("«Sí, ya la resolví» agradece, no envía nada y se cierra la hoja", async () => {
    const usuario = await elegir(2, FALLA);
    await usuario.press(screen.getByRole("button", { name: "Sí, ya la resolví" }));

    expect(
      screen.getByText("Nos alegra que lo pudieras resolver. Si algo más falla, aquí estamos."),
    ).toBeOnTheScreen();
    expect(envios()).toHaveLength(0);

    await usuario.press(screen.getByText("Cerrar"));
    expect(screen.getByRole("button", { name: FALLA })).toBeOnTheScreen();
  });

  it.each(["Tengo una sugerencia para mejorar VerdeApp", "Otros"])(
    "«%s» no tiene pasos: avisa que lo revisa una persona",
    async (motivo) => {
      await elegir(2, motivo);

      expect(screen.getByText("Esta consulta la revisa una persona")).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Contactar a VerdeApp" })).toBeOnTheScreen();
      expect(screen.queryByText("¿Esto resolvió tu duda?")).toBeNull();
    },
  );

  it("el Reciclador tiene pasos propios para las fotos de la auditoría", async () => {
    await elegir(3, "No puedo enviar una auditoría o mis fotos no se suben");

    expect(
      screen.getByLabelText("1. Las fotos deben ser JPG, PNG o WEBP y pesar máximo 5 MB."),
    ).toBeOnTheScreen();
  });
});

const subidas = () => llamadas.filter((c) => c.method === "post" && esRuta(c, "uploads/adjunto"));

// ¿Qué? Toca «Adjuntar imagen» y elige la opción de la hoja inferior.
async function adjuntar(usuario: Usuario, opcion: string) {
  if (!screen.queryByRole("button", { name: "Enviar consulta" })) await irAlFormulario(usuario);
  await usuario.press(await screen.findByRole("button", { name: "Adjuntar imagen" }));
  await usuario.press(screen.getByRole("button", { name: opcion }));
}

describe("imagen adjunta", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.restoreAllMocks();
    respuestasDeSubida = [];
    jest.clearAllMocks();
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [FOTO] } as never);
  });

  it("sube la imagen al elegirla, muestra la miniatura y la envía con la consulta", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();

    await adjuntar(usuario, "Elegir de la galería");

    expect(await screen.findByLabelText("Vista previa de la imagen adjunta")).toBeOnTheScreen();
    expect(subidas()).toHaveLength(1);
    await usuario.press(screen.getByRole("button", { name: "Enviar consulta" }));

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(cuerpoDelEnvio().url_imagen).toBe("/uploads/adjuntos/a1.jpg");
    expect(await screen.findByText(ENVIADA)).toBeOnTheScreen();
  });

  it("«Quitar imagen» la borra y la consulta se envía sin ella", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();
    await adjuntar(usuario, "Elegir de la galería");

    await usuario.press(await screen.findByRole("button", { name: "Quitar imagen" }));
    await usuario.press(screen.getByRole("button", { name: "Enviar consulta" }));

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(cuerpoDelEnvio().url_imagen).toBeNull();
  });

  it("una imagen que no cumple las reglas no se envía al servidor", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ ...FOTO, mimeType: "image/gif", uri: "file:///cache/a.gif", fileName: "a.gif" }],
    } as never);
    await abrir("/soporte", 2);

    await adjuntar(userEvent.setup(), "Elegir de la galería");

    expect(await screen.findByText("La foto debe ser JPG, PNG o WEBP.")).toBeOnTheScreen();
    expect(subidas()).toHaveLength(0);
  });

  it("si la subida falla muestra el motivo y «Reintentar» sube la misma imagen", async () => {
    respuestasDeSubida = [400];
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();

    await adjuntar(usuario, "Elegir de la galería");
    expect(await screen.findByText("El archivo no es una imagen válida.")).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByLabelText("Vista previa de la imagen adjunta")).toBeOnTheScreen();
    expect(subidas()).toHaveLength(2);
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
  });

  it("si niegan el permiso de la cámara explica cómo darlo", async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false } as never);
    await abrir("/soporte", 3);

    await adjuntar(userEvent.setup(), "Tomar foto");

    expect(
      await screen.findByText(
        "VerdeApp necesita permiso para usar la cámara. Actívalo en los ajustes del teléfono.",
      ),
    ).toBeOnTheScreen();
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it("si cancelan el selector no pasa nada", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null } as never);
    await abrir("/soporte", 2);

    await adjuntar(userEvent.setup(), "Elegir de la galería");

    expect(subidas()).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Adjuntar imagen" })).toBeOnTheScreen();
  });
});

describe("formatearFecha", () => {
  it("usa día/mes/año en español y mes/día/año en inglés", () => {
    expect(formatearFecha("2026-12-13T15:00:00Z", "es")).toBe("13/12/2026");
    expect(formatearFecha("2026-12-13T15:00:00Z", "en")).toBe("12/13/2026");
  });
});
