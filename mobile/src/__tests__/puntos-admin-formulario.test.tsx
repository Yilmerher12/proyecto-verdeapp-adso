import "@testing-library/react-native/matchers";

import { fireEvent, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de los formularios «Nuevo punto de acopio» y «Editar punto de acopio» del Administrador del Sistema: qué se manda al
//       servidor, los campos obligatorios, el «motivo del cambio» solo al editar y qué pasa si falla el guardado.
// ¿Para qué? Un punto mal armado (sin localidad, con teléfono vacío como texto) o que pierde lo escrito al fallar el envío hace que el
//           administrador no sepa si su cambio llegó a los demás roles.
// ¿Impacto? Se entra desde «+ Nuevo punto» y desde «Editar» del detalle, como en la app; el backend está simulado.
const LOCALIDADES = [
  { id_localidad: 8, nombre_localidad: "Kennedy" },
  { id_localidad: 11, nombre_localidad: "Suba" },
];
const PUNTO = {
  id_punto_acopio: "p-1",
  nombre: "ECA Kennedy",
  direccion: "Carrera 84 # 11A-34",
  id_localidad: 8,
  nombre_localidad: "Kennedy",
  nombre_encargado: "Ana Pérez",
  telefono_contacto: "3001234567",
  url_foto: "/uploads/adjuntos/eca.png",
  correo_contacto: null,
  activo: true,
};

let respuesta: { status: number; data?: unknown } = { status: 201, data: PUNTO };
let fallanLocalidades = false;

async function abrir() {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method !== "get" && esRuta(config, "admin/puntos-acopio")) return respuesta;
    if (esRuta(config, "geography/localidades")) {
      return fallanLocalidades ? { status: 500 } : { status: 200, data: LOCALIDADES };
    }
    if (esRuta(config, "puntos-acopio/resumen")) {
      return { status: 200, data: { total: 1, activos: 1, de_baja: 0, localidades: LOCALIDADES } };
    }
    if (esRuta(config, "admin/puntos-acopio")) {
      return { status: 200, data: { items: [PUNTO], total: 1 } };
    }
    if (esRuta(config, "novedades-enviadas/soporte")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    if (esRuta(config, "solicitudes-desvinculacion")) return { status: 200, data: [] };
    if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 0 } };
    if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
    return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
  });
  await renderRouter("./src/app", { initialUrl: "/admin-sistema/puntos" });
  return userEvent.setup();
}

async function abrirNuevo() {
  const usuario = await abrir();
  await usuario.press(await screen.findByRole("button", { name: "+ Nuevo punto" }));
  await screen.findByLabelText("Nombre");
  return usuario;
}

async function abrirEdicion() {
  const usuario = await abrir();
  await usuario.press(await screen.findByLabelText(/^ECA Kennedy, /));
  await usuario.press(await screen.findByRole("button", { name: "Editar" }));
  await screen.findByLabelText("Nombre");
  return usuario;
}

async function elegirLocalidad(usuario: ReturnType<typeof userEvent.setup>, nombre: string) {
  await usuario.press(screen.getByRole("button", { name: /^Localidad/ }));
  await usuario.press(await screen.findByRole("radio", { name: nombre }));
}

const guardados = (metodo: string) =>
  llamadas.filter((c) => c.method === metodo && esRuta(c, "admin/puntos-acopio"));
const cuerpoJson = (metodo: string) => JSON.parse(guardados(metodo)[0]?.data as string);

describe("Formulario de puntos de acopio", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    respuesta = { status: 201, data: PUNTO };
    fallanLocalidades = false;
  });

  it("si las localidades no cargan lo dice y deja reintentar", async () => {
    fallanLocalidades = true;
    const usuario = await abrirNuevo();
    expect(await screen.findByText("No se pudieron cargar las localidades.")).toBeOnTheScreen();

    fallanLocalidades = false;
    await usuario.press(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByRole("button", { name: /^Localidad/ })).toBeOnTheScreen();
  });

  it("crea un punto con lo escrito, vacío como null, y vuelve a la lista con el aviso", async () => {
    const usuario = await abrirNuevo();

    await usuario.type(screen.getByLabelText("Nombre"), "  ECA Suba ", { skipBlur: true });
    await usuario.type(screen.getByLabelText("Dirección"), "Calle 100 # 20-30", {
      skipBlur: true,
    });
    await elegirLocalidad(usuario, "Suba");
    await usuario.press(screen.getByRole("button", { name: "Guardar punto" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/puntos"));
    expect(cuerpoJson("post")).toEqual({
      nombre: "ECA Suba",
      direccion: "Calle 100 # 20-30",
      id_localidad: 11,
      nombre_encargado: null,
      telefono_contacto: null,
      url_foto: null,
    });
    expect(
      await screen.findByText("Punto de acopio creado.", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it("al crear no hay «motivo del cambio»", async () => {
    await abrirNuevo();

    expect(screen.queryByLabelText(/Motivo del cambio/)).not.toBeOnTheScreen();
  });

  it("«Guardar» está apagado hasta tener nombre, localidad y dirección", async () => {
    const usuario = await abrirNuevo();
    const boton = () => screen.getByRole("button", { name: "Guardar punto" });

    expect(boton()).toBeDisabled();
    await usuario.type(screen.getByLabelText("Nombre"), "ECA Suba", { skipBlur: true });
    await usuario.type(screen.getByLabelText("Dirección"), "Calle 100", { skipBlur: true });
    expect(boton()).toBeDisabled();
    await elegirLocalidad(usuario, "Suba");

    expect(boton()).toBeEnabled();
  });

  it("al salir de un campo obligatorio vacío dice qué falta", async () => {
    await abrirNuevo();

    await fireEvent(screen.getByLabelText("Nombre"), "blur");
    await fireEvent(screen.getByLabelText("Dirección"), "blur");

    expect(await screen.findByText("El nombre es obligatorio.")).toBeOnTheScreen();
    expect(screen.getByText("La dirección es obligatoria.")).toBeOnTheScreen();
  });

  it("si el servidor rechaza, muestra su motivo y no pierde lo escrito", async () => {
    respuesta = { status: 422, data: { detail: "Ya existe un punto con ese nombre." } };
    const usuario = await abrirNuevo();

    await usuario.type(screen.getByLabelText("Nombre"), "ECA Suba", { skipBlur: true });
    await usuario.type(screen.getByLabelText("Dirección"), "Calle 100", { skipBlur: true });
    await elegirLocalidad(usuario, "Suba");
    await usuario.press(screen.getByRole("button", { name: "Guardar punto" }));

    expect(await screen.findByText("Ya existe un punto con ese nombre.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/admin-sistema/nuevo-punto");
    expect(screen.getByLabelText("Nombre")).toHaveDisplayValue("ECA Suba");

    respuesta = { status: 201, data: PUNTO };
    await usuario.press(screen.getByRole("button", { name: "Guardar punto" }));
    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/puntos"));
  });

  it("cancelar vuelve a la lista sin enviar nada", async () => {
    const usuario = await abrirNuevo();

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/puntos"));
    expect(guardados("post")).toHaveLength(0);
  });

  it("editar llega con los datos puestos", async () => {
    await abrirEdicion();

    expect(screen).toHavePathname("/admin-sistema/editar-punto");
    expect(screen.getByLabelText("Nombre")).toHaveDisplayValue("ECA Kennedy");
    expect(screen.getByLabelText("Dirección")).toHaveDisplayValue("Carrera 84 # 11A-34");
    expect(screen.getByLabelText("Nombre del encargado")).toHaveDisplayValue("Ana Pérez");
    expect(screen.getByLabelText("Teléfono de contacto")).toHaveDisplayValue("3001234567");
    expect(screen.getByRole("button", { name: "Cambiar imagen" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeOnTheScreen();
  });

  it("editar manda el motivo del cambio con PUT y vuelve a la lista con el aviso", async () => {
    respuesta = { status: 200, data: PUNTO };
    const usuario = await abrirEdicion();

    await usuario.clear(screen.getByLabelText("Teléfono de contacto"));
    await usuario.type(screen.getByLabelText(/Motivo del cambio/), " Cambió el teléfono ", {
      skipBlur: true,
    });
    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-sistema/puntos"));
    expect(guardados("put")[0].url).toBe("/api/v1/admin/puntos-acopio/p-1");
    expect(cuerpoJson("put")).toEqual({
      nombre: "ECA Kennedy",
      direccion: "Carrera 84 # 11A-34",
      id_localidad: 8,
      nombre_encargado: "Ana Pérez",
      telefono_contacto: null,
      url_foto: "/uploads/adjuntos/eca.png",
      motivo_cambio: "Cambió el teléfono",
    });
    expect(
      await screen.findByText("Punto de acopio actualizado.", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it("se puede quitar la foto actual al editar", async () => {
    respuesta = { status: 200, data: PUNTO };
    const usuario = await abrirEdicion();

    await usuario.press(screen.getByRole("button", { name: "Quitar imagen" }));
    await usuario.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(guardados("put")).toHaveLength(1));
    expect(cuerpoJson("put").url_foto).toBeNull();
  });

  it("abierta sin pasar por la lista dice que el punto ya no está disponible", async () => {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular(() => ({ status: 200, data: perfilDePrueba({ role_id: 1 }) }));
    await renderRouter("./src/app", { initialUrl: "/admin-sistema/editar-punto?id=otro" });

    expect(await screen.findByText("Este punto ya no está disponible.")).toBeOnTheScreen();
  });
});
