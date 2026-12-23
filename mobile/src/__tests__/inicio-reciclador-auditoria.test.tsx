import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la tarjeta «Auditoría semanal pendiente» del Inicio del Reciclador: aparece solo cuando el conjunto elegido
//       necesita auditoría (nunca auditado o 7 días o más), cambia con el conjunto y lleva al formulario de auditoría.
// ¿Para qué? Es el recordatorio de la tarea semanal del Reciclador; no debe salir si ya audito esta semana.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se usa el router real.
const hoy = Date.now();
const haceDias = (n: number) => new Date(hoy - n * 24 * 60 * 60 * 1000).toISOString();
const conjunto = (id: string, nombre: string) => ({
  id_conjunto_residencial: id,
  nombre_conjunto: nombre,
  direccion: `Dirección ${nombre}`,
  nombre_localidad: "Kennedy",
});
const estado = (id: string) => ({
  id_conjunto_residencial: id,
  presente: false,
  shut_lleno: false,
  puede_avisar_llegada: true,
});

async function abrir(
  ultimas: { id: string; dias: number }[],
  conjuntos = [conjunto("c-a", "Torres del Sol")],
) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "mis-invitaciones")) return { status: 200, data: [] };
    if (esRuta(config, "mis-conjuntos-autorizados")) return { status: 200, data: conjuntos };
    if (esRuta(config, "mi-estado-reciclador")) {
      return { status: 200, data: conjuntos.map((c) => estado(c.id_conjunto_residencial)) };
    }
    if (esRuta(config, "mias/ultimas")) {
      return {
        status: 200,
        data: ultimas.map((u) => ({
          id_conjunto_residencial: u.id,
          ultima_auditoria: haceDias(u.dias),
        })),
      };
    }
    if (esRuta(config, "contenido-educativo")) return { status: 200, data: [] };
    if (esRuta(config, "auditorias-conjunto/mias")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 3 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/reciclador" });
}

describe("Inicio del Reciclador · auditoría pendiente", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("aparece con el nombre del conjunto si nunca se ha auditado", async () => {
    await abrir([]);

    expect(await screen.findByText("Auditoría semanal pendiente")).toBeOnTheScreen();
    expect(
      screen.getByText("Califica cómo separan el material en Torres del Sol esta semana."),
    ).toBeOnTheScreen();
  });

  it("aparece si la última auditoría tiene 7 días o más", async () => {
    await abrir([{ id: "c-a", dias: 7 }]);

    expect(await screen.findByText("Auditoría semanal pendiente")).toBeOnTheScreen();
  });

  it("no aparece si ya auditó hace menos de 7 días", async () => {
    await abrir([{ id: "c-a", dias: 2 }]);
    await screen.findByRole("button", { name: "Llegué al conjunto" });

    expect(screen.queryByText("Auditoría semanal pendiente")).toBeNull();
    expect(screen.queryByRole("button", { name: "Auditar ahora" })).toBeNull();
  });

  it("cambia según el conjunto elegido", async () => {
    await abrir(
      [
        { id: "c-a", dias: 2 },
        { id: "c-b", dias: 10 },
      ],
      [conjunto("c-a", "Torres del Sol"), conjunto("c-b", "Villa Verde")],
    );
    await screen.findByRole("button", { name: "Llegué al conjunto" });
    expect(screen.queryByText("Auditoría semanal pendiente")).toBeNull();

    await userEvent.press(
      screen.getByRole("button", {
        name: "Elige el conjunto que estás atendiendo: Torres del Sol",
      }),
    );
    await userEvent.press(await screen.findByText("Villa Verde"));

    expect(await screen.findByText("Auditoría semanal pendiente")).toBeOnTheScreen();
    expect(
      screen.getByText("Califica cómo separan el material en Villa Verde esta semana."),
    ).toBeOnTheScreen();
  });

  it("«Auditar ahora» abre el formulario con el conjunto elegido", async () => {
    await abrir([]);

    await userEvent.press(await screen.findByRole("button", { name: "Auditar ahora" }));

    expect(await screen.findByText("Nivel de desempeño")).toBeOnTheScreen();
    expect(screen).toHavePathname("/reciclador/auditar");
    expect(screen).toHaveSearchParams({ conjunto: "c-a" });
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir([]);

    expect(await screen.findByRole("button", { name: "Audit now" })).toBeOnTheScreen();
  });

  it("al volver a la pestaña del Inicio vuelve a pedir los datos (por ejemplo después de auditar)", async () => {
    await abrir([]);
    await screen.findByRole("button", { name: "Auditar ahora" });
    const pedidas = () => llamadas.filter((c) => esRuta(c, "mis-invitaciones")).length;
    expect(pedidas()).toBe(1);

    await act(async () => router.navigate("/reciclador/auditorias"));
    await act(async () => router.navigate("/reciclador"));

    await waitFor(() => expect(pedidas()).toBe(2));
  });
});
