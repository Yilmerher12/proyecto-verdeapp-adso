import "@testing-library/react-native/matchers";

import { screen } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import type { Perfil } from "@/auth/SesionProvider";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la pantalla «Perfil» en solo lectura: qué datos ve cada uno de los 4 roles.
// ¿Para qué? Cada rol tiene datos propios distintos (conjunto y unidad, zona de trabajo, conjuntos que
//           administra) y el Administrador del Sistema no tiene ninguno: no debe verse un bloque vacío.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado, y se abre /perfil con el router real.
async function abrirPerfil(cambios: Partial<Perfil>) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular(() => ({ status: 200, data: perfilDePrueba(cambios) }));
  await renderRouter("./src/app", { initialUrl: "/perfil" });
  await screen.findByText("Información personal");
}

describe("pantalla Perfil", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("el Residente ve su conjunto y su unidad", async () => {
    await abrirPerfil({ role_id: 2 });

    expect(screen.getByText("Mi conjunto")).toBeOnTheScreen();
    expect(screen.getByLabelText("Conjunto, Conjunto Prueba")).toBeOnTheScreen();
    expect(screen.getByLabelText("Unidad, 1 · Apto 101")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Correo electrónico, residente.prueba@verdeapp.com"),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Teléfono, 3001234567")).toBeOnTheScreen();
    expect(screen.queryByText("Visibilidad del teléfono")).toBeNull();
  });

  it("el Reciclador ve su zona, su asociación y la visibilidad de su teléfono", async () => {
    await abrirPerfil({
      role_id: 3,
      asociacion: "Recicladores del Sur",
      mostrar_contacto_directorio: false,
    });

    expect(screen.getByText("Mi zona de trabajo")).toBeOnTheScreen();
    expect(screen.getByLabelText("Localidad base, Usaquén")).toBeOnTheScreen();
    expect(screen.getByLabelText("Asociación, Recicladores del Sur")).toBeOnTheScreen();
    expect(screen.getByLabelText("Visibilidad del teléfono, No visible")).toBeOnTheScreen();
  });

  it("el Administrador de Conjunto ve cada conjunto en su propia casilla", async () => {
    await abrirPerfil({ role_id: 4, conjuntos_administrados: ["Torres del Sol", "Villa Verde"] });

    expect(screen.getByText("Conjuntos que administras")).toBeOnTheScreen();
    expect(screen.getByLabelText("Conjunto, Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByLabelText("Conjunto, Villa Verde")).toBeOnTheScreen();
  });

  it("con un solo conjunto el título va en singular", async () => {
    await abrirPerfil({ role_id: 4, conjuntos_administrados: ["Torres del Sol"] });

    expect(screen.getByText("Conjunto que administras")).toBeOnTheScreen();
  });

  it("el Administrador del Sistema no tiene bloque de datos propios", async () => {
    await abrirPerfil({
      role_id: 1,
      nombre_conjunto: null,
      torre: null,
      apto: null,
      nombre_localidad: null,
    });

    expect(screen.queryByText("Mi conjunto")).toBeNull();
    expect(screen.queryByText("Mi zona de trabajo")).toBeNull();
    expect(screen.queryByText("Conjuntos que administras")).toBeNull();
    expect(screen.getByText("Administrador")).toBeOnTheScreen();
  });

  it("un teléfono «No registrado» o «N/A» se muestra con el texto traducido", async () => {
    await abrirPerfil({ numero_telefonico: "N/A" });

    expect(screen.getByLabelText("Teléfono, No registrado")).toBeOnTheScreen();
  });
});
