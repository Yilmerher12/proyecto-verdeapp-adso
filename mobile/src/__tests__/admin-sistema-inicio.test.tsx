import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas del Inicio del Administrador del Sistema: el aviso de pendientes, los totales en las pestañas y la lista de cada una.
// ¿Para qué? Un total que no corresponde a su pestaña, o un aviso que aparece con cero pendientes, hacen que el administrador mire donde
//           no es o ignore una solicitud que sí está esperando.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado; las peticiones se anotan para revisar la dirección y los filtros.
const residente = (n: number) => ({
  Correo: `r${n}@correo.com`,
  Nombre: `Residente${n}`,
  Apellido: "Gómez",
  Teléfono: null,
  Conjunto: "Torres del Sol",
  Bloque: "2",
  Apartamento: "301",
  id_localidad: 8,
  Localidad: "Kennedy",
  Habilitado: n !== 2,
  id_conjunto_residencial: "c-a",
  Fecha_Desactivacion: null,
  Motivo_Desactivacion: null,
});
const reciclador = {
  Correo: "pedro@correo.com",
  Nombre_Completo: "Pedro Ruiz",
  Asociacion: "Eco Bogotá",
  id_localidad: 8,
  Localidad: "Kennedy",
  Habilitado: true,
  Fecha_Desactivacion: null,
  Motivo_Desactivacion: null,
};
const administrador = {
  Correo: "ana@correo.com",
  Nombre: "Ana",
  Apellido: "Pérez",
  Teléfono: null,
  Habilitado: true,
  Fecha_Desactivacion: null,
  Motivo_Desactivacion: null,
  Conjuntos: "Torres del Sol, Villa Verde",
};

let soporte = 0;
let desvinculaciones = 0;
let falla: { status: number } | null = null;

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
    const inactivos = config.params?.habilitado === false;
    if (esRuta(config, "admin/vista-residentes")) {
      if (falla && config.params?.limit !== 1) return falla;
      return {
        status: 200,
        data: inactivos
          ? { items: [residente(2)], total: 1 }
          : { items: [residente(1), residente(2)], total: 128 },
      };
    }
    if (esRuta(config, "admin/sp-recicladores")) {
      return { status: 200, data: { items: [reciclador], total: inactivos ? 0 : 14 } };
    }
    if (esRuta(config, "admin/administradores-conjunto")) {
      return { status: 200, data: { items: [administrador], total: inactivos ? 0 : 9 } };
    }
    if (esRuta(config, "novedades-enviadas/soporte")) {
      return { status: 200, data: { items: [], total: soporte } };
    }
    if (esRuta(config, "solicitudes-desvinculacion")) {
      return { status: 200, data: Array.from({ length: desvinculaciones }, (_, i) => ({ id: i })) };
    }
    if (esRuta(config, "no-leidas-count") || esRuta(config, "mis-notificaciones")) {
      return { status: 200, data: esRuta(config, "count") ? { count: 0 } : [] };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-sistema" });
  return userEvent.setup();
}

const pedidasDe = (fragmento: string) =>
  llamadas.filter((c) => esRuta(c, fragmento) && c.params?.limit !== 1);

describe("Inicio del Administrador del Sistema", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    soporte = 0;
    desvinculaciones = 0;
    falla = null;
  });

  it("muestra las tres pestañas con su total y la lista de residentes", async () => {
    await abrir();

    expect(await screen.findByRole("tab", { name: "Residentes 128" })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Recicladores 14" })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Administradores 9" })).toBeOnTheScreen();
    expect(await screen.findByText("Residente1 Gómez")).toBeOnTheScreen();
    expect(screen.getAllByText("Torres del Sol · Kennedy").length).toBe(2);
    expect(pedidasDe("admin/vista-residentes")[0].params).toEqual({ limit: 20, offset: 0 });
  });

  it("cada usuario dice si está activo o inactivo con palabra, no solo con color", async () => {
    await abrir();
    await screen.findByText("Residente1 Gómez");

    expect(screen.getByText("Activo")).toBeOnTheScreen();
    expect(screen.getByText("Inactivo")).toBeOnTheScreen();
  });

  it("tocar una pestaña pide su lista y muestra sus datos", async () => {
    const usuario = await abrir();
    await screen.findByText("Residente1 Gómez");

    await usuario.press(screen.getByRole("tab", { name: "Recicladores 14" }));

    expect(await screen.findByText("Pedro Ruiz")).toBeOnTheScreen();
    expect(screen.getByText("Eco Bogotá · Kennedy")).toBeOnTheScreen();
    expect(pedidasDe("admin/sp-recicladores").length).toBeGreaterThan(0);

    await usuario.press(screen.getByRole("tab", { name: "Administradores 9" }));

    expect(await screen.findByText("Ana Pérez")).toBeOnTheScreen();
    expect(screen.getByText("Torres del Sol, Villa Verde")).toBeOnTheScreen();
  });

  it("sin solicitudes pendientes no hay aviso", async () => {
    await abrir();
    await screen.findByRole("tab", { name: "Residentes 128" });

    expect(screen.queryByText(/pendiente/)).not.toBeOnTheScreen();
  });

  it("con solicitudes suma soporte y desvinculaciones, y tocar el aviso abre esa pantalla", async () => {
    soporte = 3;
    desvinculaciones = 1;
    const usuario = await abrir();

    expect(await screen.findByText("4 solicitudes pendientes por resolver.")).toBeOnTheScreen();
    await usuario.press(screen.getByText("4 solicitudes pendientes por resolver."));

    expect(await screen.findByRole("tab", { name: "Soporte técnico" })).toBeSelected();
    expect(screen).toHavePathname("/admin-sistema/solicitudes");
  });

  it("con una sola solicitud lo dice en singular", async () => {
    soporte = 1;
    await abrir();

    expect(await screen.findByText("1 solicitud pendiente por resolver.")).toBeOnTheScreen();
  });

  it("si falla la lista ofrece «Reintentar» y los totales se ven igual", async () => {
    falla = { status: 500 };
    const usuario = await abrir();

    const reintentar = await screen.findByRole("button", { name: "Reintentar" });
    expect(screen.getByRole("tab", { name: "Recicladores 14" })).toBeOnTheScreen();
    falla = null;
    await usuario.press(reintentar);

    expect(await screen.findByText("Residente1 Gómez")).toBeOnTheScreen();
  });

  it("si un total falla, esa pestaña queda sin número", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
      if (esRuta(config, "admin/sp-recicladores")) return { status: 500 };
      if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 5 } };
      if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
      return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
    });
    await renderRouter("./src/app", { initialUrl: "/admin-sistema" });

    expect(await screen.findByRole("tab", { name: "Residentes 5" })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Recicladores" })).toBeOnTheScreen();
  });

  it("una pestaña sin usuarios lo dice", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
      if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 0 } };
      if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
      return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
    });
    await renderRouter("./src/app", { initialUrl: "/admin-sistema" });

    expect(await screen.findByText("Todavía no hay usuarios en esta pestaña.")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    soporte = 2;
    await abrir();

    expect(await screen.findByRole("tab", { name: "Residents 128" })).toBeOnTheScreen();
    expect(await screen.findByText("2 pending requests to resolve.")).toBeOnTheScreen();
    await waitFor(() => expect(screen.getAllByText("Active").length).toBeGreaterThan(0));
  });
});
