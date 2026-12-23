import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { avisarCambioDeUsuario } from "@/admin-sistema/estado";
import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la ficha de un usuario del Administrador del Sistema y de activar o desactivar su cuenta.
// ¿Para qué? Desactivar una cuenta le quita a una persona el acceso a la app: la confirmación, el motivo y el aviso de qué pasó tienen
//           que ser exactos, y la lista del Inicio tiene que reflejar el cambio.
// ¿Impacto? El backend se simula; se revisa lo que se manda (`PATCH .../habilitado`) y lo que la pantalla dibuja después.
const CORREO = "laura@correo.com";
const base = {
  correo_electronico: CORREO,
  role_id: 2,
  rol: "Residente",
  habilitado: true,
  correo_verificado: true,
  idioma: "es",
  foto_perfil_url: null,
  bloqueado_hasta: null,
  fecha_desactivacion: null,
  motivo_desactivacion: null,
  nombre: "Laura",
  apellidos: "Gómez",
  telefono: "3001234567",
  detalle: { conjunto: "Torres del Sol", torre: "2", apto: "301", localidad: "Kennedy" },
};

let ficha: Record<string, unknown> = base;
let respuestaCambio: { status: number; data?: unknown } = { status: 200, data: {} };
let falloFicha = false;

async function abrir(url = `/admin-sistema/usuario?correo=${encodeURIComponent(CORREO)}`) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "/habilitado")) {
      if (respuestaCambio.status === 200) {
        const habilitado = JSON.parse(config.data).habilitado;
        ficha = { ...ficha, habilitado };
      }
      return respuestaCambio;
    }
    if (esRuta(config, "admin/usuarios/")) {
      return falloFicha ? { status: 500 } : { status: 200, data: ficha };
    }
    if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
    if (esRuta(config, "admin/vista-residentes")) {
      return {
        status: 200,
        data: {
          items: [
            {
              Correo: CORREO,
              Nombre: "Laura",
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
            },
          ],
          total: 1,
        },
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
  await renderRouter("./src/app", { initialUrl: url });
  return userEvent.setup();
}

const parchesDe = () => llamadas.filter((c) => esRuta(c, "/habilitado"));

describe("Ficha de un usuario (Administrador del Sistema)", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    ficha = base;
    respuestaCambio = { status: 200, data: {} };
    falloFicha = false;
  });

  it("tocar una tarjeta de la lista abre su ficha, pidiendo el correo codificado", async () => {
    const usuario = await abrir("/admin-sistema");

    await usuario.press(
      await screen.findByRole("button", { name: "Laura Gómez, Torres del Sol · Kennedy, Activo" }),
    );

    expect(await screen.findByText("Datos personales")).toBeOnTheScreen();
    expect(llamadas.some((c) => c.url === "/api/v1/admin/usuarios/laura%40correo.com")).toBe(true);
  });

  it("muestra los datos del residente, su rol y su estado con palabra", async () => {
    await abrir();

    expect(await screen.findByText("Laura Gómez")).toBeOnTheScreen();
    expect(screen.getByText("Residente")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Puede entrar, Correo verificado y sin bloqueo"),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Conjunto, Torres del Sol")).toBeOnTheScreen();
    expect(screen.getByLabelText("Torre y apartamento, 2 · Apto 301")).toBeOnTheScreen();
    expect(screen.getByLabelText("Teléfono, 3001234567")).toBeOnTheScreen();
    expect(screen.queryByText("Cuenta desactivada")).not.toBeOnTheScreen();
    expect(screen.queryByText("Idioma")).not.toBeOnTheScreen();
  });

  it("el reciclador muestra su asociación y si su teléfono es visible", async () => {
    ficha = {
      ...base,
      role_id: 3,
      detalle: { asociacion: "Eco Bogotá", mostrar_contacto_directorio: false },
    };
    await abrir();

    expect(await screen.findByLabelText("Asociación, Eco Bogotá")).toBeOnTheScreen();
    expect(screen.getByLabelText("Contacto en el Directorio, Oculto")).toBeOnTheScreen();
  });

  it("el administrador de conjunto muestra los conjuntos que administra", async () => {
    ficha = { ...base, role_id: 4, detalle: { conjuntos: ["Torres del Sol", "Villa Verde"] } };
    await abrir();

    expect(
      await screen.findByLabelText("Conjuntos, Torres del Sol, Villa Verde"),
    ).toBeOnTheScreen();
  });

  it("una cuenta bloqueada por intentos dice hasta qué hora", async () => {
    ficha = { ...base, bloqueado_hasta: new Date(Date.now() + 3_600_000).toISOString() };
    await abrir();

    expect(
      await screen.findByLabelText(/^Bloqueada por intentos, Se libera sola a las/),
    ).toBeOnTheScreen();
  });

  it("con el correo sin verificar lo dice, aunque además esté bloqueada", async () => {
    ficha = {
      ...base,
      correo_verificado: false,
      bloqueado_hasta: new Date(Date.now() + 3_600_000).toISOString(),
    };
    await abrir();

    expect(await screen.findByText("Correo sin verificar")).toBeOnTheScreen();
    expect(screen.queryByText("Bloqueada por intentos")).not.toBeOnTheScreen();
  });

  it("desactivar pide confirmación, manda el motivo sin espacios y muestra qué pasó", async () => {
    const usuario = await abrir();
    await usuario.press(await screen.findByRole("button", { name: "Desactivar cuenta" }));

    expect(await screen.findByText("¿Desactivar esta cuenta?")).toBeOnTheScreen();
    expect(parchesDe()).toHaveLength(0);
    await usuario.type(screen.getByLabelText("Motivo (opcional)"), "  Cuenta duplicada ");
    await usuario.press(screen.getByRole("button", { name: "Desactivar" }));

    await waitFor(() => expect(parchesDe()).toHaveLength(1));
    expect(JSON.parse(parchesDe()[0].data)).toEqual({
      habilitado: false,
      motivo: "Cuenta duplicada",
    });
    expect(await screen.findByText("Cuenta desactivada.")).toBeOnTheScreen();
    expect(screen.getByText("Cuenta desactivada")).toBeOnTheScreen();
    expect(await screen.findByRole("button", { name: "Activar cuenta" })).toBeOnTheScreen();
  });

  it("una cuenta inactiva muestra desde cuándo y por qué, y se puede activar sin motivo", async () => {
    ficha = {
      ...base,
      habilitado: false,
      fecha_desactivacion: "2026-12-02T10:00:00Z",
      motivo_desactivacion: "Se mudó",
    };
    const usuario = await abrir();

    expect(await screen.findByText("Cuenta desactivada")).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/Cuenta desactivada, Desde el .+ · Motivo: Se mudó/),
    ).toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Activar cuenta" }));
    expect(await screen.findByText("¿Activar esta cuenta?")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Motivo (opcional)")).not.toBeOnTheScreen();
    await usuario.press(screen.getByRole("button", { name: "Activar" }));

    await waitFor(() => expect(parchesDe()).toHaveLength(1));
    expect(JSON.parse(parchesDe()[0].data)).toEqual({ habilitado: true });
    expect(await screen.findByText("Cuenta activada.")).toBeOnTheScreen();
  });

  it("sin motivo registrado lo dice", async () => {
    ficha = { ...base, habilitado: false, motivo_desactivacion: null };
    await abrir();

    expect(
      await screen.findByLabelText("Cuenta desactivada, Sin motivo registrado"),
    ).toBeOnTheScreen();
  });

  it("cancelar no cambia nada", async () => {
    const usuario = await abrir();
    await usuario.press(await screen.findByRole("button", { name: "Desactivar cuenta" }));

    await usuario.press(await screen.findByRole("button", { name: "Cancelar" }));

    expect(parchesDe()).toHaveLength(0);
    expect(screen.queryByText("¿Desactivar esta cuenta?")).not.toBeOnTheScreen();
  });

  it("si el servidor rechaza, el motivo sale en la ventana y se puede reintentar", async () => {
    respuestaCambio = { status: 400, data: { detail: "No puedes desactivar tu propia cuenta." } };
    const usuario = await abrir();
    await usuario.press(await screen.findByRole("button", { name: "Desactivar cuenta" }));
    await usuario.type(screen.getByLabelText("Motivo (opcional)"), "Prueba");
    await usuario.press(screen.getByRole("button", { name: "Desactivar" }));

    expect(await screen.findByText("No puedes desactivar tu propia cuenta.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Motivo (opcional)")).toHaveDisplayValue("Prueba");
    respuestaCambio = { status: 200, data: {} };
    await usuario.press(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("Cuenta desactivada.")).toBeOnTheScreen();
    expect(parchesDe()).toHaveLength(2);
  });

  it("si falla la carga de la ficha ofrece «Reintentar»", async () => {
    falloFicha = true;
    const usuario = await abrir();

    const reintentar = await screen.findByRole("button", { name: "Reintentar" });
    falloFicha = false;
    await usuario.press(reintentar);

    expect(await screen.findByText("Laura Gómez")).toBeOnTheScreen();
  });

  it("al cambiar una cuenta, la lista del Inicio se pide de nuevo", async () => {
    await abrir("/admin-sistema");
    await screen.findByText("Laura Gómez");
    const antes = llamadas.filter((c) => esRuta(c, "vista-residentes") && c.params?.limit === 20);

    await act(async () => avisarCambioDeUsuario(null));

    await waitFor(() =>
      expect(
        llamadas.filter((c) => esRuta(c, "vista-residentes") && c.params?.limit === 20).length,
      ).toBeGreaterThan(antes.length),
    );
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    const usuario = await abrir();

    await usuario.press(await screen.findByRole("button", { name: "Disable account" }));

    expect(await screen.findByText("Disable this account?")).toBeOnTheScreen();
  });
});
