import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import { renderRouter } from "expo-router/testing-library";
import { Alert } from "react-native";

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

  it("Mis novedades muestra el estado, la prioridad, la fecha y la respuesta", async () => {
    await abrir("/soporte", 2, [
      novedad({
        estado: "RESUELTA",
        prioridad: "ALTA",
        respuesta: "Ya corregimos tu reporte.",
        respondida_at: "2026-12-11T10:00:00Z",
      }),
    ]);

    await userEvent.setup().press(screen.getByRole("tab", { name: "Mis novedades" }));

    expect(await screen.findByText("Resuelta")).toBeOnTheScreen();
    expect(screen.getByText("Prioridad alta")).toBeOnTheScreen();
    expect(screen.getByText("Ya corregimos tu reporte.")).toBeOnTheScreen();
    expect(
      screen.getByText(
        `Respuesta del Administrador del Sistema (${formatearFecha("2026-12-11T10:00:00Z", "es")})`,
      ),
    ).toBeOnTheScreen();
  });

  it("la foto de una consulta enviada se toca y se abre en el visor de la app", async () => {
    await abrir("/soporte", 2, [novedad({ url_imagen: "/uploads/adjuntos/captura.png" })]);
    const usuario = userEvent.setup();

    await usuario.press(screen.getByRole("tab", { name: "Mis novedades" }));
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

describe("formulario «Escribir»", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it.each([
    [2, "Mi conjunto, torre o apartamento no es el correcto"],
    [3, "No veo un conjunto en el que me autorizaron o no me llegó la invitación"],
    [4, "Los datos de mi conjunto están mal (NIT, dirección o total de apartamentos)"],
  ])("el rol %i ve primero sus motivos propios, los comunes y «Otros»", async (rol, propio) => {
    await abrir("/soporte", rol);

    expect(await screen.findByRole("radio", { name: propio })).toBeOnTheScreen();
    expect(
      screen.getByRole("radio", { name: "No puedo iniciar sesión o recuperar mi contraseña" }),
    ).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "Otros" })).toBeOnTheScreen();
  });

  it("«Enviar consulta» está apagado hasta elegir un motivo", async () => {
    await abrir("/soporte", 2);
    const enviar = await screen.findByRole("button", { name: "Enviar consulta" });

    expect(enviar).toBeDisabled();
    expect(screen.getByText("Elige un motivo para poder enviar.")).toBeOnTheScreen();
  });

  it("con un motivo de la lista envía el texto del motivo y avisa que se envió", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();

    await usuario.press(
      await screen.findByRole("radio", { name: "Algo no carga o la aplicación muestra un error" }),
    );
    await usuario.press(screen.getByRole("button", { name: "Enviar consulta" }));

    expect(
      await screen.findByText("Consulta enviada. El Administrador del Sistema la revisará."),
    ).toBeOnTheScreen();
    expect(cuerpoDelEnvio()).toEqual({
      texto: "Algo no carga o la aplicación muestra un error",
      motivo: "falla",
      url_imagen: null,
      id_conjunto_residencial: null,
    });
    expect(screen.getByRole("button", { name: "Enviar consulta" })).toBeDisabled();
  });

  it("con «Otros» el comentario es obligatorio y se envía con el prefijo", async () => {
    await abrir("/soporte", 3);
    const usuario = userEvent.setup();

    await usuario.press(await screen.findByRole("radio", { name: "Otros" }));
    expect(screen.getByRole("button", { name: "Enviar consulta" })).toBeDisabled();
    expect(screen.getByText("Con Otros, el comentario es obligatorio.")).toBeOnTheScreen();

    await usuario.type(
      screen.getByLabelText("Comentario (obligatorio con Otros)"),
      "  No sé a quién escribirle  ",
    );
    await usuario.press(screen.getByRole("button", { name: "Enviar consulta" }));

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(cuerpoDelEnvio()).toMatchObject({
      texto: "Otros: No sé a quién escribirle",
      motivo: "otros",
    });
  });

  it("si el servidor rechaza el envío muestra el motivo y conserva lo elegido", async () => {
    await abrir("/soporte", 2, [], 500);
    const usuario = userEvent.setup();

    await usuario.press(
      await screen.findByRole("radio", { name: "Algo no carga o la aplicación muestra un error" }),
    );
    await usuario.press(screen.getByRole("button", { name: "Enviar consulta" }));

    expect(await screen.findByText("No se pudo guardar.")).toBeOnTheScreen();
    expect(
      screen.getByRole("radio", { name: "Algo no carga o la aplicación muestra un error" }),
    ).toBeChecked();
  });

  it("el Administrador de Conjunto con dos conjuntos elige de cuál habla", async () => {
    await abrir("/soporte", 4, [], 201, [
      { id_conjunto_residencial: "c-1", nombre_conjunto: "Altos de Usaquén" },
      { id_conjunto_residencial: "c-2", nombre_conjunto: "Torres del Parque" },
    ]);
    const usuario = userEvent.setup();

    await usuario.press(
      await screen.findByRole("button", { name: "¿De qué conjunto hablas?: Altos de Usaquén" }),
    );
    await usuario.press(await screen.findByText("Torres del Parque"));
    await usuario.press(
      screen.getByRole("radio", { name: "Algo no carga o la aplicación muestra un error" }),
    );
    await usuario.press(screen.getByRole("button", { name: "Enviar consulta" }));

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(cuerpoDelEnvio().id_conjunto_residencial).toBe("c-2");
  });

  it("con un solo conjunto no muestra el selector", async () => {
    await abrir("/soporte", 4, [], 201, [
      { id_conjunto_residencial: "c-1", nombre_conjunto: "Altos de Usaquén" },
    ]);
    await screen.findByRole("radio", { name: "Otros" });

    expect(screen.queryByText("¿De qué conjunto hablas?")).toBeNull();
  });
});

describe("asistente «Prueba esto primero»", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("un motivo con pasos los muestra y pregunta si resolvió la duda", async () => {
    await abrir("/soporte", 2);

    await userEvent.setup().press(
      await screen.findByRole("radio", {
        name: "Algo no carga o la aplicación muestra un error",
      }),
    );

    expect(screen.getByText("Prueba esto primero")).toBeOnTheScreen();
    expect(
      screen.getByText("1. Desliza hacia abajo en la pantalla para recargarla."),
    ).toBeOnTheScreen();
    expect(screen.getByText("2. Revisa tu conexión a internet.")).toBeOnTheScreen();
    expect(screen.getByText("¿Esto resolvió tu duda?")).toBeOnTheScreen();
  });

  it("«Sí, ya la resolví» borra el motivo, agradece y no envía nada", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();

    await usuario.press(
      await screen.findByRole("radio", { name: "Algo no carga o la aplicación muestra un error" }),
    );
    await usuario.press(screen.getByRole("button", { name: "Sí, ya la resolví" }));

    expect(
      screen.getByText("Nos alegra que lo pudieras resolver. Si algo más falla, aquí estamos."),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Prueba esto primero")).toBeNull();
    expect(screen.getByRole("button", { name: "Enviar consulta" })).toBeDisabled();
    expect(envios()).toHaveLength(0);
  });

  it("«No, quiero enviar mi consulta» deja el motivo y permite enviar", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();

    await usuario.press(
      await screen.findByRole("radio", { name: "Algo no carga o la aplicación muestra un error" }),
    );
    await usuario.press(screen.getByRole("button", { name: "No, quiero enviar mi consulta" }));

    expect(
      screen.getByRole("radio", { name: "Algo no carga o la aplicación muestra un error" }),
    ).toBeChecked();
    expect(screen.getByRole("button", { name: "Enviar consulta" })).toBeEnabled();
  });

  it("un motivo sin pasos avisa que lo revisa una persona", async () => {
    await abrir("/soporte", 2);

    await userEvent
      .setup()
      .press(
        await screen.findByRole("radio", { name: "Tengo una sugerencia para mejorar VerdeApp" }),
      );

    expect(screen.getByText("Esta consulta la revisa una persona")).toBeOnTheScreen();
    expect(screen.queryByText("¿Esto resolvió tu duda?")).toBeNull();
  });

  it("«Otros» no muestra ayuda", async () => {
    await abrir("/soporte", 2);

    await userEvent.setup().press(await screen.findByRole("radio", { name: "Otros" }));

    expect(screen.queryByText("Prueba esto primero")).toBeNull();
    expect(screen.queryByText("Esta consulta la revisa una persona")).toBeNull();
  });

  it("el Reciclador tiene pasos propios para las fotos de la auditoría", async () => {
    await abrir("/soporte", 3);

    await userEvent.setup().press(
      await screen.findByRole("radio", {
        name: "No puedo enviar una auditoría o mis fotos no se suben",
      }),
    );

    expect(
      screen.getByText("1. Las fotos deben ser JPG, PNG o WEBP y pesar máximo 5 MB."),
    ).toBeOnTheScreen();
  });
});

const subidas = () => llamadas.filter((c) => c.method === "post" && esRuta(c, "uploads/adjunto"));

// ¿Qué? Toca «Adjuntar imagen» y elige la opción de la ventana (la ventana nativa se simula).
async function adjuntar(usuario: ReturnType<typeof userEvent.setup>, opcion: string) {
  const alerta = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  await usuario.press(await screen.findByRole("button", { name: "Adjuntar imagen" }));
  await act(async () => {
    (alerta.mock.calls[0][2] ?? []).find((b) => b.text === opcion)?.onPress?.();
  });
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
    await usuario.press(
      screen.getByRole("radio", { name: "Algo no carga o la aplicación muestra un error" }),
    );
    await usuario.press(screen.getByRole("button", { name: "Enviar consulta" }));

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(cuerpoDelEnvio().url_imagen).toBe("/uploads/adjuntos/a1.jpg");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Adjuntar imagen" })).toBeOnTheScreen(),
    );
  });

  it("«Quitar imagen» la borra y la consulta se envía sin ella", async () => {
    await abrir("/soporte", 2);
    const usuario = userEvent.setup();
    await adjuntar(usuario, "Elegir de la galería");

    await usuario.press(await screen.findByRole("button", { name: "Quitar imagen" }));
    await usuario.press(
      screen.getByRole("radio", { name: "Algo no carga o la aplicación muestra un error" }),
    );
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
