import "@testing-library/react-native/matchers";

import { Linking } from "react-native";
import { screen, userEvent } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";
import type { Perfil } from "@/auth/SesionProvider";

// ¿Qué? Pruebas del Directorio del Residente: la pestaña «Recicladores» (localidad fija, «Llamar», sin teléfono, vacío, error,
//       «¿Qué es este directorio?») y el cambio a la pestaña «Puntos de acopio».
// ¿Para qué? Es la pantalla de la barra del Residente; los puntos de acopio se prueban a fondo en `directorio-puntos.test.tsx`.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real; `Linking` se espía.
const reciclador = (id: string, extra: Record<string, unknown> = {}) => ({
  id_reciclador: id,
  nombre: `Carlos${id}`,
  apellidos: "Pérez",
  numero_telefonico: "300 123 4567",
  asociacion: "Asoc. Recicladores del Sur",
  nombre_localidad: "Usaquén",
  ...extra,
});

async function abrir(recicladores: unknown[] | "error", perfil: Partial<Perfil> = {}) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "directorio/recicladores")) {
      return recicladores === "error" ? { status: 500 } : { status: 200, data: recicladores };
    }
    if (esRuta(config, "directorio/puntos-acopio"))
      return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 2, ...perfil }) };
  });
  await renderRouter("./src/app", { initialUrl: "/residente/directorio" });
}

describe("Directorio del Residente · Recicladores", () => {
  let abrirEnlace: jest.SpyInstance;

  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    abrirEnlace = jest.spyOn(Linking, "openURL").mockResolvedValue();
  });

  afterEach(() => abrirEnlace.mockRestore());

  it("empieza en «Recicladores», con la localidad fija y los datos de cada reciclador", async () => {
    await abrir([reciclador("A"), reciclador("B", { asociacion: null })]);

    expect(await screen.findByText("CarlosA Pérez")).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Recicladores", selected: true })).toBeOnTheScreen();
    expect(screen.getByText("Recicladores en Usaquén · 2")).toBeOnTheScreen();
    expect(screen.getByText("Asoc. Recicladores del Sur")).toBeOnTheScreen();
    expect(screen.getByText("Independiente")).toBeOnTheScreen();
    expect(screen.queryByText(/· Usaquén/)).toBeNull();
    const pedida = llamadas.find((c) => esRuta(c, "directorio/recicladores"));
    expect(pedida?.params).toEqual({ limit: 100 });
  });

  it("«Llamar» abre el marcador con el teléfono", async () => {
    await abrir([reciclador("A")]);

    await userEvent.press(await screen.findByRole("button", { name: "Llamar a CarlosA Pérez" }));

    expect(abrirEnlace).toHaveBeenCalledWith("tel:3001234567");
  });

  it("sin teléfono autorizado dice que no lo comparte y no ofrece llamar", async () => {
    await abrir([reciclador("A", { numero_telefonico: null })]);

    expect(await screen.findByText("No comparte su teléfono")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Llamar a/ })).toBeNull();
  });

  it("si el perfil no trae localidad lo avisa", async () => {
    await abrir([reciclador("A")], { nombre_localidad: null });

    expect(await screen.findByText("No se pudo detectar tu localidad")).toBeOnTheScreen();
  });

  it("sin recicladores muestra el mensaje amable", async () => {
    await abrir([]);

    expect(
      await screen.findByText("Todavía no hay recicladores registrados en esta localidad."),
    ).toBeOnTheScreen();
  });

  it("si falla el servidor ofrece «Reintentar»", async () => {
    await abrir("error");

    expect(await screen.findByText("Reintentar")).toBeOnTheScreen();
  });

  it("«¿Qué es este directorio?» empieza plegado y se abre al tocarlo", async () => {
    await abrir([reciclador("A")]);
    await screen.findByText("CarlosA Pérez");
    expect(screen.queryByText(/Directorio propio de VerdeApp/)).toBeNull();

    await userEvent.press(screen.getByRole("button", { name: /¿Qué es este directorio\?/ }));

    expect(screen.getByText(/Directorio propio de VerdeApp/)).toBeOnTheScreen();
    expect(screen.getByText(/Recicladores de oficio registrados en VerdeApp/)).toBeOnTheScreen();
  });

  it("la pestaña «Puntos de acopio» muestra la lista con el texto de ECA del Residente", async () => {
    await abrir([reciclador("A")]);
    await screen.findByText("CarlosA Pérez");

    await userEvent.press(screen.getByRole("tab", { name: "Puntos de acopio" }));

    expect(await screen.findByLabelText("Buscar por nombre o dirección")).toBeOnTheScreen();
    expect(screen.queryByText("CarlosA Pérez")).toBeNull();
    await userEvent.press(screen.getByRole("button", { name: /¿Qué es una ECA\?/ }));
    expect(screen.getByText(/Aquí puedes ver las ECA de tu localidad/)).toBeOnTheScreen();
    expect(screen.queryByText(/ubicar la más cercana a tu ruta/)).toBeNull();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir([reciclador("A")]);

    expect(await screen.findByText("Recyclers in Usaquén · 1")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Call CarlosA Pérez" })).toBeOnTheScreen();
  });
});
