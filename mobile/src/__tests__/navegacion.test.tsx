import "@testing-library/react-native/matchers";

import { act, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { BARRAS, GRUPO_POR_ROL } from "@/navegacion/barras";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la navegación por rol: cada rol ve solo la barra de su carpeta, y sin sesión solo la bienvenida.
// ¿Para qué? Un rol que viera los botones de otro, o una persona sin sesión que entrara a una pantalla, sería
//           un fallo de seguridad en la app. Se prueba con el router real sobre la carpeta src/app.
// ¿Impacto? Se entra con una sesión ya guardada; el perfil sale del backend simulado. Los textos se leen en español.
const TOKENS = { access_token: "acceso-1", refresh_token: "renovacion-1" };

const BOTONES_ESPERADOS: Record<number, string[]> = {
  2: ["Inicio", "Avisos", "Directorio", "Aprender"],
  3: ["Inicio", "Auditorías", "Avisos", "Puntos"],
  4: ["Inicio", "Comunicados", "Agenda", "Desempeño", "Novedades"],
  1: ["Inicio", "Solicitudes", "Novedades", "Contenido", "Puntos"],
};

// ¿Qué? Un botón solo de ese rol, para comprobar que los demás no lo ven.
const BOTONES_AJENOS: Record<number, string[]> = {
  2: ["Auditorías", "Comunicados", "Solicitudes"],
  3: ["Directorio", "Aprender", "Solicitudes"],
  4: ["Auditorías", "Directorio", "Solicitudes"],
  1: ["Auditorías", "Directorio", "Aprender", "Comunicados"],
};

// ¿Qué? Los botones de la barra: cada uno lleva la etiqueta «Nombre, tab, N of M» (la pone la barra de React Navigation).
function botonesDeLaBarra(): string[] {
  return screen
    .queryAllByLabelText(/, tab, \d+ of \d+$/)
    .map((boton) => String(boton.props.accessibilityLabel).split(", tab,")[0]);
}

async function abrirApp(roleId: number | null) {
  if (roleId !== null) {
    await guardarTokens(TOKENS);
    // ¿Qué? Los Inicios del Reciclador, del Administrador de Conjunto y del Administrador del Sistema piden listas (invitaciones,
    //       conjuntos, estado, auditorías, avisos sin leer, usuarios y solicitudes): se responden vacías.
    simular((config) =>
      esRuta(config, "geography/localidades")
        ? { status: 200, data: [] }
        : esRuta(config, "admin/") || esRuta(config, "novedades-enviadas/soporte")
          ? { status: 200, data: { items: [], total: 0 } }
          : [
                "reciclador-conjunto",
                "mi-estado-reciclador",
                "mias/ultimas",
                "conjunto-panel/mis-conjuntos",
                "no-leidas-por-conjunto",
                "mis-notificaciones",
                "solicitudes-desvinculacion",
              ].some((r) => esRuta(config, r))
            ? { status: 200, data: [] }
            : { status: 200, data: perfilDePrueba({ role_id: roleId }) },
    );
  }
  await renderRouter("./src/app", { initialUrl: "/" });
}

describe("navegación por rol", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(async () => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("la tabla de roles y la de barras cubren los mismos cuatro grupos", () => {
    expect(Object.values(GRUPO_POR_ROL).sort()).toEqual(Object.keys(BARRAS).sort());
  });

  it.each([2, 3, 4, 1])(
    "el rol %i ve los botones de su barra y ninguno de otro rol",
    async (rol) => {
      await abrirApp(rol);

      await screen.findByLabelText("Mi cuenta");
      expect(botonesDeLaBarra()).toEqual(BOTONES_ESPERADOS[rol]);
      for (const texto of BOTONES_AJENOS[rol]) {
        expect(botonesDeLaBarra()).not.toContain(texto);
      }
    },
  );

  it.each([
    [4, "/admin-conjunto/nuevo-comunicado"],
    [3, "/reciclador/auditar"],
    [1, "/admin-sistema/nuevo-punto"],
  ] as const)("en un formulario (rol %i, %s) no hay barra, campana ni foto", async (rol, ruta) => {
    await abrirApp(rol);
    await screen.findByLabelText("Mi cuenta");

    await act(async () => router.push(ruta));

    expect(botonesDeLaBarra()).toHaveLength(0);
    expect(screen.queryByLabelText("Mi cuenta")).toBeNull();

    await act(async () => router.back());

    expect(botonesDeLaBarra()).toEqual(BOTONES_ESPERADOS[rol]);
  });

  it("sin sesión solo se ve la bienvenida y ninguna barra", async () => {
    await abrirApp(null);

    expect(await screen.findByRole("button", { name: "Unirme a VerdeApp" })).toBeOnTheScreen();
    expect(botonesDeLaBarra()).toHaveLength(0);
  });
});
