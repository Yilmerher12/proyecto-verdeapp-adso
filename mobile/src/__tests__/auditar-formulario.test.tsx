import "@testing-library/react-native/matchers";

import { act, screen, userEvent } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { router } from "expo-router";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { etiquetaDeTema, temasAuditables } from "@/auditoria/temas";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import { Colors } from "@/constants/theme";
import i18n from "@/i18n";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del formulario «Auditar conjunto» (sin fotos ni envío todavía): conjunto elegido desde la dirección, nivel con
//       «Elegiste: …», tema del catálogo sin las categorías no auditables, descripción con contador y botón apagado mientras
//       falte algo (siempre faltan las fotos hasta que se agregan).
// ¿Para qué? Es el formulario de la tarea semanal del Reciclador; no debe ofrecer temas que no se pueden calificar ni dejar
//           enviar incompleto.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
const conjunto = (id: string, nombre: string) => ({
  id_conjunto_residencial: id,
  nombre_conjunto: nombre,
  direccion: `Dirección ${nombre}`,
  nombre_localidad: "Kennedy",
});
const A = conjunto("c-a", "Torres del Sol");
const B = conjunto("c-b", "Villa Verde");
const modulo = (categoria: string) => ({ modulo_categoria: categoria, titulo_tema: "x" });

const CATALOGO = [
  modulo("Tipos de residuos y su preparación"),
  modulo("Tipos de residuos y su preparación"),
  modulo("Economía circular y aprovechamiento"),
  modulo("Separación en la fuente y código de colores"),
  modulo("Aparatos, llantas y baterías"),
  modulo("Marco distrital y consumo responsable"),
];

async function abrir({
  conjuntos = [A],
  catalogo = 200 as 200 | 500,
  url = "/reciclador/auditar",
}: { conjuntos?: ReturnType<typeof conjunto>[]; catalogo?: 200 | 500; url?: string } = {}) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "mis-conjuntos-autorizados")) return { status: 200, data: conjuntos };
    if (esRuta(config, "mias/ultimas")) return { status: 200, data: [] };
    // A donde lleva «Cancelar».
    if (esRuta(config, "auditorias-conjunto/mias")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "contenido-educativo")) {
      return catalogo === 200
        ? { status: 200, data: CATALOGO }
        : { status: 500, data: { detail: "Falló" } };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 3 }) };
  });
  await renderRouter("./src/app", { initialUrl: url });
}

describe("Formulario de auditoría", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("con un solo conjunto lo muestra como texto, sin selector", async () => {
    await abrir();

    expect(await screen.findByText("Elige una carita")).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Conjunto:/ })).toBeNull();
  });

  it("con varios conjuntos deja elegido el de la dirección y permite cambiarlo", async () => {
    await abrir({ conjuntos: [A, B], url: "/reciclador/auditar?conjunto=c-b" });

    const selector = await screen.findByRole("button", { name: "Conjunto: Villa Verde" });
    await userEvent.press(selector);
    await userEvent.press(await screen.findByText("Torres del Sol"));

    expect(screen.getByRole("button", { name: "Conjunto: Torres del Sol" })).toBeOnTheScreen();
  });

  it("elegir un nivel lo marca y la franja toma su nombre y su color", async () => {
    await abrir();
    await screen.findByText("Elige una carita");
    expect(screen.queryByText("Así lo verá el conjunto")).toBeNull();

    await userEvent.press(screen.getByRole("radio", { name: "Regular" }));

    expect(screen.getByRole("radio", { name: "Regular" })).toBeSelected();
    expect(screen.getByRole("radio", { name: "Bueno" })).not.toBeSelected();
    expect(screen.getByTestId("franja-resultado")).toHaveStyle({
      backgroundColor: Colors.light.nivelRegular,
    });
    expect(screen.getByText("Así lo verá el conjunto")).toBeOnTheScreen();
  });

  it("el tema se elige del catálogo, con su nombre simple y sin las categorías no auditables", async () => {
    await abrir();
    await userEvent.press(
      await screen.findByRole("button", { name: "Tema relacionado: Selecciona un tema..." }),
    );

    expect(await screen.findByText("Separación por colores de bolsa")).toBeOnTheScreen();
    expect(screen.getByText("Cómo preparar el material")).toBeOnTheScreen();
    expect(screen.getByText("Cantidad de basura generada")).toBeOnTheScreen();
    expect(screen.queryByText("Por qué es importante reciclar")).toBeNull();
    expect(screen.queryByText("Aparatos, llantas y baterías")).toBeNull();

    await userEvent.press(screen.getByText("Cómo preparar el material"));
    expect(
      screen.getByRole("button", { name: "Tema relacionado: Cómo preparar el material" }),
    ).toBeOnTheScreen();
  });

  it("la descripción cuenta los caracteres hasta 255", async () => {
    await abrir();
    const campo = await screen.findByLabelText("Qué encontraste (opcional)");

    await userEvent.type(campo, "Papel mojado");

    expect(screen.getByText("12/255")).toBeOnTheScreen();
  });

  it("mientras falte algo «Enviar» está apagado y dice qué falta", async () => {
    await abrir();
    await screen.findByText("Elige una carita");
    await userEvent.press(screen.getByRole("radio", { name: "Bueno" }));

    expect(screen.getByRole("button", { name: "Enviar auditoría" })).toBeDisabled();
    expect(screen.getByText("Falta: tema, una foto")).toBeOnTheScreen();
  });

  it("«Cancelar» sin nada escrito sale sin preguntar", async () => {
    await abrir();
    await userEvent.press(await screen.findByRole("button", { name: "Cancelar" }));

    expect(screen.queryByText("¿Descartar esta auditoría?")).toBeNull();
    expect(screen).not.toHavePathname("/reciclador/auditar");
  });

  it("«Cancelar» con algo elegido pregunta, y al descartar sale y vacía el formulario", async () => {
    await abrir();
    await screen.findByText("Elige una carita");
    await userEvent.press(screen.getByRole("radio", { name: "Malo" }));
    await userEvent.press(screen.getByRole("button", { name: "Cancelar" }));
    expect(await screen.findByText("¿Descartar esta auditoría?")).toBeOnTheScreen();

    await userEvent.press(screen.getByRole("button", { name: "Sí, descartar" }));
    expect(screen).not.toHavePathname("/reciclador/auditar");

    await act(async () => router.navigate("/reciclador/auditar"));
    expect(await screen.findByRole("radio", { name: "Malo" })).not.toBeSelected();
  });

  it("si no cargan los temas ofrece reintentar", async () => {
    await abrir({ catalogo: 500 });

    expect(await screen.findByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
  });

  it("sin conjuntos autorizados lo dice", async () => {
    await abrir({ conjuntos: [] });

    expect(await screen.findByText("Sin conjuntos autorizados")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir();

    expect(await screen.findByText("Pick a face")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Submit audit" })).toBeDisabled();
  });
});

describe("Temas de la auditoría", () => {
  it("salen en el orden del catálogo, sin repetirse ni incluir las no auditables", () => {
    expect(temasAuditables(CATALOGO)).toEqual([
      "Separación en la fuente y código de colores",
      "Tipos de residuos y su preparación",
      "Marco distrital y consumo responsable",
    ]);
  });

  it("una categoría nueva va al final y se muestra con su nombre real", () => {
    const temas = temasAuditables([...CATALOGO, modulo("Compostaje")]);
    expect(temas[temas.length - 1]).toBe("Compostaje");
    expect(etiquetaDeTema("Compostaje")).toBe("Compostaje");
    expect(etiquetaDeTema("Tipos de residuos y su preparación")).toBe("Cómo preparar el material");
  });
});
