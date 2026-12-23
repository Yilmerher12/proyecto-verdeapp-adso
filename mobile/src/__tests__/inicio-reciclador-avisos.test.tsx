import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { claveBloqueo, type TipoAviso } from "@/reciclador/reglas";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la visita en tres pasos del Inicio del Reciclador: cada paso ofrece solo el aviso que aplica o dice por
//       qué no, piden confirmación, envían al conjunto elegido y explican el rechazo del servidor.
// ¿Para qué? Un aviso mal enviado (a otro conjunto o fuera de regla) llega a todos los residentes: las reglas deben ser las del backend.
// ¿Impacto? El backend simulado tiene estado: enviar un aviso cambia el estado del conjunto y el Inicio vuelve a cargarlo.
const conjunto = (id: string, nombre: string) => ({
  id_conjunto_residencial: id,
  nombre_conjunto: nombre,
  direccion: `Dirección ${nombre}`,
  nombre_localidad: "Kennedy",
});
const A = conjunto("c-a", "Torres del Sol");
const B = conjunto("c-b", "Villa Verde");

type Estado = {
  id_conjunto_residencial: string;
  presente: boolean;
  shut_lleno: boolean;
  puede_avisar_llegada: boolean;
};
const estado = (id: string, extra: Partial<Estado> = {}): Estado => ({
  id_conjunto_residencial: id,
  presente: false,
  shut_lleno: false,
  puede_avisar_llegada: true,
  ...extra,
});

async function abrir(
  conjuntos: ReturnType<typeof conjunto>[],
  estados: Estado[],
  rechazo?: { status: number; detail: string },
) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "notificaciones/enviar")) {
      if (rechazo) return { status: rechazo.status, data: { detail: rechazo.detail } };
      const { tipo, id_conjunto_residencial: id } = JSON.parse(String(config.data));
      const e = estados.find((x) => x.id_conjunto_residencial === id)!;
      if (tipo === "LLEGADA_RECICLADOR")
        Object.assign(e, { presente: true, puede_avisar_llegada: false });
      if (tipo === "SHUT_LLENO") e.shut_lleno = true;
      if (tipo === "SHUT_LIBRE") e.shut_lleno = false;
      if (tipo === "FINALIZACION_RECICLADOR") e.presente = false;
      return { status: 200, data: {} };
    }
    if (esRuta(config, "mis-invitaciones")) return { status: 200, data: [] };
    if (esRuta(config, "mis-conjuntos-autorizados")) return { status: 200, data: conjuntos };
    if (esRuta(config, "mi-estado-reciclador")) return { status: 200, data: estados };
    if (esRuta(config, "mias/ultimas")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 3 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/reciclador" });
}

const envios = () => llamadas.filter((c) => esRuta(c, "notificaciones/enviar"));
const boton = (nombre: string) => screen.getByRole("button", { name: nombre });

describe("Inicio del Reciclador · tu visita", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  const visita = () => screen.findByText("Tu visita a Torres del Sol");
  const sinBoton = (nombre: string) =>
    expect(screen.queryByRole("button", { name: nombre })).toBeNull();

  it("antes de llegar solo ofrece la llegada; los otros pasos dicen por qué", async () => {
    await abrir([A], [estado("c-a")]);
    await visita();

    expect(boton("Llegué al conjunto")).toBeEnabled();
    for (const nombre of ["SHUT está lleno", "SHUT ya está libre", "Finalicé la separación"]) {
      sinBoton(nombre);
    }
    expect(screen.getAllByText("Avisa tu llegada primero")).toHaveLength(2);
    expect(screen.getByText("Libre")).toBeOnTheScreen();
  });

  it("al llegar quedan dos activos: el cambio del SHUT que aplica y finalizar", async () => {
    await abrir([A], [estado("c-a", { presente: true })]);
    await visita();

    expect(screen.getByText("Ya avisaste tu llegada")).toBeOnTheScreen();
    sinBoton("Llegué al conjunto");
    expect(boton("SHUT está lleno")).toBeEnabled();
    sinBoton("SHUT ya está libre");
    expect(boton("Finalicé la separación")).toBeEnabled();
  });

  it("con el SHUT lleno solo ofrece avisar que ya está libre", async () => {
    await abrir([A], [estado("c-a", { presente: true, shut_lleno: true })]);
    await visita();

    expect(screen.getByText("Lleno")).toBeOnTheScreen();
    sinBoton("SHUT está lleno");
    expect(boton("SHUT ya está libre")).toBeEnabled();
  });

  it("si avisó la llegada hace menos de 2 horas no la deja repetir ni abre la confirmación", async () => {
    await abrir([A], [estado("c-a", { puede_avisar_llegada: false })]);
    await visita();

    expect(boton("Llegué al conjunto")).toBeDisabled();
    expect(screen.getByText("Avisaste hace menos de 2 h")).toBeOnTheScreen();
    await userEvent.press(boton("Llegué al conjunto"));
    expect(screen.queryByText("¿Avisar que llegaste?")).toBeNull();
    expect(envios()).toHaveLength(0);
  });

  it("finalizar avisa y deja la tarjeta otra vez en el primer paso", async () => {
    await abrir([A], [estado("c-a", { presente: true, puede_avisar_llegada: false })]);
    await userEvent.press(await screen.findByRole("button", { name: "Finalicé la separación" }));
    await userEvent.press(await screen.findByRole("button", { name: "Enviar aviso" }));

    expect(await screen.findByText("Avisaste hace menos de 2 h")).toBeOnTheScreen();
    expect(JSON.parse(String(envios()[0].data)).tipo).toBe("FINALIZACION_RECICLADOR");
    sinBoton("Finalicé la separación");
  });

  it("pide confirmación con el nombre del conjunto y «Cancelar» no envía nada", async () => {
    await abrir([A], [estado("c-a")]);
    await userEvent.press(await screen.findByRole("button", { name: "Llegué al conjunto" }));

    expect(await screen.findByText("¿Avisar que llegaste?")).toBeOnTheScreen();
    expect(
      screen.getByText("Se lo diremos a los residentes y al administrador de Torres del Sol."),
    ).toBeOnTheScreen();
    await userEvent.press(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(screen.queryByText("¿Avisar que llegaste?")).toBeNull());
    expect(envios()).toHaveLength(0);
  });

  it("«Enviar aviso» manda el tipo y el conjunto, avisa y la visita pasa al siguiente paso", async () => {
    await abrir([A], [estado("c-a")]);
    await userEvent.press(await screen.findByRole("button", { name: "Llegué al conjunto" }));

    await userEvent.press(await screen.findByRole("button", { name: "Enviar aviso" }));

    expect(await screen.findByText('Notificación enviada: "Llegué al conjunto"')).toBeOnTheScreen();
    expect(JSON.parse(String(envios()[0].data))).toEqual({
      tipo: "LLEGADA_RECICLADOR",
      id_conjunto_residencial: "c-a",
    });
    expect(await screen.findByText("Ya avisaste tu llegada")).toBeOnTheScreen();
    expect(boton("SHUT está lleno")).toBeEnabled();
  });

  it("si el servidor rechaza, el motivo sale en la tarjeta", async () => {
    await abrir([A], [estado("c-a", { presente: true })], {
      status: 400,
      detail: "El SHUT de este conjunto ya está reportado como lleno.",
    });
    await userEvent.press(await screen.findByRole("button", { name: "SHUT está lleno" }));

    await userEvent.press(await screen.findByRole("button", { name: "Enviar aviso" }));

    expect(
      await screen.findByText("El SHUT de este conjunto ya está reportado como lleno."),
    ).toBeOnTheScreen();
    expect(boton("SHUT está lleno")).toBeEnabled();
  });

  it("con varios conjuntos el aviso va al que está elegido", async () => {
    await abrir([A, B], [estado("c-a"), estado("c-b")]);
    await userEvent.press(
      await screen.findByRole("button", {
        name: "Elige el conjunto que estás atendiendo: Torres del Sol",
      }),
    );
    await userEvent.press(await screen.findByText("Villa Verde"));

    await userEvent.press(await screen.findByRole("button", { name: "Llegué al conjunto" }));
    expect(
      await screen.findByText("Se lo diremos a los residentes y al administrador de Villa Verde."),
    ).toBeOnTheScreen();
    await userEvent.press(screen.getByRole("button", { name: "Enviar aviso" }));

    await waitFor(() => expect(envios()).toHaveLength(1));
    expect(JSON.parse(String(envios()[0].data)).id_conjunto_residencial).toBe("c-b");
  });

  it("sin conjuntos no dibuja los botones", async () => {
    await abrir([], []);
    await screen.findByText("Sin conjuntos autorizados");

    expect(screen.queryByText(/Tu visita/)).toBeNull();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir([A], [estado("c-a")]);

    expect(await screen.findByRole("button", { name: "I arrived at the building" })).toBeEnabled();
    expect(screen.getAllByText("Notify your arrival first")).toHaveLength(2);
  });
});

describe("claveBloqueo (reglas del backend)", () => {
  const e = (extra: Partial<Estado> = {}) => estado("c", extra);
  const casos: [TipoAviso, Partial<Estado>, string | null][] = [
    ["LLEGADA_RECICLADOR", {}, null],
    ["LLEGADA_RECICLADOR", { presente: true }, "yaPresente"],
    ["LLEGADA_RECICLADOR", { puede_avisar_llegada: false }, "avisoLlegadaReciente"],
    ["SHUT_LLENO", {}, "debesLlegarPrimero"],
    ["SHUT_LLENO", { presente: true }, null],
    ["SHUT_LLENO", { presente: true, shut_lleno: true }, "yaEstaLleno"],
    ["SHUT_LIBRE", { presente: true }, "yaEstaLibre"],
    ["SHUT_LIBRE", { presente: true, shut_lleno: true }, null],
    ["FINALIZACION_RECICLADOR", {}, "debesLlegarPrimero"],
    ["FINALIZACION_RECICLADOR", { presente: true }, null],
  ];

  it.each(casos)("%s con %j -> %s", (tipo, extra, esperado) => {
    expect(claveBloqueo(tipo, e(extra))).toBe(esperado);
  });

  it("sin el estado del conjunto no bloquea nada (decide el servidor)", () => {
    expect(claveBloqueo("SHUT_LIBRE", undefined)).toBeNull();
    expect(claveBloqueo(null, e())).toBeNull();
  });
});
