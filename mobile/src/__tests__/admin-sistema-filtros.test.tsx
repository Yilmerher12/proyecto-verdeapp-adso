import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de los filtros de la lista de usuarios del Administrador del Sistema: buscador, localidad, conjunto e «Inactivos».
// ¿Para qué? Un filtro que no llega al backend, o que se queda pegado al cambiar de pestaña o de localidad, muestra al administrador una
//           lista que no es la que pidió, y él actúa sobre la persona equivocada.
// ¿Impacto? Se mira lo que se manda al backend (`params`) y lo que la lista dibuja. Las esperas del buscador (350 ms) son reales.
const LOCALIDADES = [
  { id_localidad: 8, nombre_localidad: "Kennedy" },
  { id_localidad: 1, nombre_localidad: "Usaquén" },
  { id_localidad: 2, nombre_localidad: "Chapinero" },
  { id_localidad: 3, nombre_localidad: "Santa Fe" },
  { id_localidad: 4, nombre_localidad: "San Cristóbal" },
  { id_localidad: 5, nombre_localidad: "Usme" },
  { id_localidad: 7, nombre_localidad: "Bosa" },
];
const CONJUNTOS = [
  {
    id_conjunto_residencial: "c-a",
    nombre_conjunto: "Torres del Sol",
    nombre_localidad: "Kennedy",
  },
  { id_conjunto_residencial: "c-b", nombre_conjunto: "Villa Verde", nombre_localidad: "Usaquén" },
];
const fila = (n: number) => ({
  Correo: `r${n}@correo.com`,
  Nombre: `Residente${n}`,
  Apellido: "Gómez",
  Teléfono: null,
  Conjunto: "Torres del Sol",
  Bloque: "2",
  Apartamento: "301",
  id_localidad: 8,
  Localidad: "Kennedy",
  Habilitado: true,
  id_conjunto_residencial: "c-a",
  Fecha_Desactivacion: null,
  Motivo_Desactivacion: null,
});

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "geography/localidades")) return { status: 200, data: LOCALIDADES };
    if (esRuta(config, "geography/conjuntos/todos")) {
      const id = config.params?.id_localidad;
      return {
        status: 200,
        data: CONJUNTOS.filter((c) => !id || (id === 8) === (c.nombre_localidad === "Kennedy")),
      };
    }
    if (esRuta(config, "admin/vista-residentes")) {
      const inactivos = config.params?.habilitado === false;
      return {
        status: 200,
        data: { items: inactivos ? [] : [fila(1)], total: inactivos ? 2 : 128 },
      };
    }
    if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "novedades-enviadas/soporte")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "solicitudes-desvinculacion")) return { status: 200, data: [] };
    if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
    return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-sistema" });
  await screen.findByText("Residente1 Gómez");
  return userEvent.setup();
}

// Elige una localidad en la hoja del filtro: el de conjunto solo se habilita después (issue #845).
async function elegirLocalidad(
  usuario: ReturnType<typeof userEvent.setup>,
  nombre: string,
  actual = "Todas las localidades",
) {
  await usuario.press(screen.getByRole("button", { name: `Filtrar por localidad: ${actual}` }));
  await usuario.press(await screen.findByRole("radio", { name: nombre }));
}

const ultimaLista = (ruta = "admin/vista-residentes") =>
  llamadas.filter((c) => esRuta(c, ruta) && c.params?.limit === 20).at(-1)?.params;

describe("Filtros de usuarios del Administrador del Sistema", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("empieza sin filtros", async () => {
    await abrir();

    expect(ultimaLista()).toEqual({ limit: 20, offset: 0 });
    expect(screen.getByRole("button", { name: "Inactivos 2" })).toBeOnTheScreen();
  });

  it("el buscador espera a que se deje de escribir y manda el texto sin espacios", async () => {
    const usuario = await abrir();
    reiniciarLlamadas();

    await usuario.type(screen.getByLabelText("Buscar por nombre o correo..."), "  laura ");

    await waitFor(() => expect(ultimaLista()?.search).toBe("laura"), { timeout: 4000 });
    expect(
      llamadas.filter((c) => esRuta(c, "vista-residentes") && c.params?.limit === 20),
    ).toHaveLength(1);
  });

  it("filtra por localidad desde la hoja", async () => {
    const usuario = await abrir();

    await usuario.press(
      screen.getByRole("button", { name: "Filtrar por localidad: Todas las localidades" }),
    );
    await usuario.press(await screen.findByRole("radio", { name: "Kennedy" }));

    await waitFor(() => expect(ultimaLista()?.localidad_id).toBe(8));
  });

  it("la hoja de localidades no trae buscador aunque haya muchas (issue #845)", async () => {
    const usuario = await abrir();

    await usuario.press(
      screen.getByRole("button", { name: "Filtrar por localidad: Todas las localidades" }),
    );

    expect(await screen.findByRole("radio", { name: "Bosa" })).toBeOnTheScreen();
    expect(screen.queryByPlaceholderText("Buscar localidad")).toBeNull();
  });

  it("«Inactivos» trae solo las cuentas inactivas y, si no hay, lo dice", async () => {
    const usuario = await abrir();

    await usuario.press(screen.getByRole("button", { name: "Inactivos 2" }));

    await waitFor(() => expect(ultimaLista()?.habilitado).toBe(false));
    expect(await screen.findByText("No hay cuentas inactivas en esta pestaña.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Inactivos 2" })).toBeSelected();

    await usuario.press(screen.getByRole("button", { name: "Inactivos 2" }));

    await waitFor(() => expect(ultimaLista()?.habilitado).toBeUndefined());
    expect(await screen.findByText("Residente1 Gómez")).toBeOnTheScreen();
  });

  it("el selector de conjunto de Residentes dice qué filtra con un texto visible", async () => {
    await abrir();

    expect(await screen.findByText("Filtrar por conjunto")).toBeOnTheScreen();
  });

  it("busca el conjunto en el servidor, lo aplica y se puede quitar", async () => {
    const usuario = await abrir();
    await elegirLocalidad(usuario, "Kennedy");

    await usuario.press(screen.getByRole("button", { name: "Conjunto: Todos los conjuntos" }));
    await usuario.press(await screen.findByRole("button", { name: "Torres del Sol, Kennedy" }));

    await waitFor(() => expect(ultimaLista()?.conjunto_id).toBe("c-a"));
    expect(screen.getByRole("button", { name: "Conjunto: Torres del Sol" })).toBeOnTheScreen();

    await usuario.press(screen.getByRole("button", { name: "Quitar el filtro de conjunto" }));

    await waitFor(() => expect(ultimaLista()?.conjunto_id).toBeUndefined());
    expect(screen.getByRole("button", { name: "Conjunto: Todos los conjuntos" })).toBeOnTheScreen();
  });

  it("la búsqueda de conjuntos se acota a la localidad elegida", async () => {
    const usuario = await abrir();
    await usuario.press(
      screen.getByRole("button", { name: "Filtrar por localidad: Todas las localidades" }),
    );
    await usuario.press(await screen.findByRole("radio", { name: "Usaquén" }));
    await waitFor(() => expect(ultimaLista()?.localidad_id).toBe(1));

    await usuario.press(screen.getByRole("button", { name: "Conjunto: Todos los conjuntos" }));

    expect(await screen.findByRole("button", { name: "Villa Verde, Usaquén" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Torres del Sol, Kennedy" })).not.toBeOnTheScreen();
    const busqueda = llamadas.filter((c) => esRuta(c, "conjuntos/todos")).at(-1);
    expect(busqueda?.params).toEqual({ limit: 20, id_localidad: 1 });
  });

  it("el filtro de conjunto está apagado hasta elegir una localidad (issue #845)", async () => {
    const usuario = await abrir();
    const antes = llamadas.filter((c) => esRuta(c, "conjuntos/todos")).length;

    const apagado = screen.getByRole("button", { name: "Conjunto: Elige primero una localidad" });
    expect(apagado).toBeDisabled();
    await usuario.press(apagado);
    expect(llamadas.filter((c) => esRuta(c, "conjuntos/todos"))).toHaveLength(antes);

    await elegirLocalidad(usuario, "Kennedy");

    expect(screen.getByRole("button", { name: "Conjunto: Todos los conjuntos" })).toBeEnabled();
  });

  it("quitar la localidad limpia el conjunto y vuelve a apagar el filtro (issue #845)", async () => {
    const usuario = await abrir();
    await elegirLocalidad(usuario, "Kennedy");
    await usuario.press(screen.getByRole("button", { name: "Conjunto: Todos los conjuntos" }));
    await usuario.press(await screen.findByRole("button", { name: "Torres del Sol, Kennedy" }));
    await waitFor(() => expect(ultimaLista()?.conjunto_id).toBe("c-a"));

    await elegirLocalidad(usuario, "Todas las localidades", "Kennedy");

    await waitFor(() => expect(ultimaLista()?.conjunto_id).toBeUndefined());
    expect(
      screen.getByRole("button", { name: "Conjunto: Elige primero una localidad" }),
    ).toBeDisabled();
  });

  it("cambiar la localidad borra el conjunto elegido", async () => {
    const usuario = await abrir();
    await elegirLocalidad(usuario, "Kennedy");
    await usuario.press(screen.getByRole("button", { name: "Conjunto: Todos los conjuntos" }));
    await usuario.press(await screen.findByRole("button", { name: "Torres del Sol, Kennedy" }));
    await waitFor(() => expect(ultimaLista()?.conjunto_id).toBe("c-a"));

    await elegirLocalidad(usuario, "Usaquén", "Kennedy");

    await waitFor(() => expect(ultimaLista()?.conjunto_id).toBeUndefined());
    expect(screen.getByRole("button", { name: "Conjunto: Todos los conjuntos" })).toBeOnTheScreen();
  });

  it("el filtro de conjunto solo existe en Residentes", async () => {
    const usuario = await abrir();

    await usuario.press(screen.getByRole("tab", { name: /^Recicladores/ }));

    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /^Conjunto:/ })).not.toBeOnTheScreen(),
    );
    expect(screen.getByRole("button", { name: /^Inactivos/ })).toBeOnTheScreen();
  });

  it("si la búsqueda de conjuntos falla, lo dice", async () => {
    const usuario = await abrir();
    await elegirLocalidad(usuario, "Kennedy");
    simular((config) =>
      esRuta(config, "geography/conjuntos/todos")
        ? { status: 500 }
        : { status: 200, data: { items: [], total: 0 } },
    );

    await usuario.press(screen.getByRole("button", { name: "Conjunto: Todos los conjuntos" }));

    expect(
      await screen.findByText("No se pudo buscar. Escribe de nuevo para reintentar."),
    ).toBeOnTheScreen();
  });
});
