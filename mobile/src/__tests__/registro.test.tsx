import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { Linking } from "react-native";

import { borrarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas de la pantalla de registro: elegir rol, llenar los datos, los errores por campo y el envío.
// ¿Para qué? Que el botón no se active con datos malos o sin aceptar los términos, que cada rol mande lo que el backend espera
//           y que los errores (límite de intentos, sin conexión) se digan con su texto.
// ¿Impacto? Se usa el router real sobre src/app, sin sesión (el registro es una pantalla de «sin sesión»). El backend y el navegador
//           se simulan. El idioma se fija en español.

const abrirUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

const LOCALIDADES = [
  { id_localidad: 1, nombre_localidad: "Usaquén" },
  { id_localidad: 2, nombre_localidad: "Chapinero" },
];
const CONJUNTO = { id_conjunto_residencial: "c-1", nombre_conjunto: "Altos del Norte" };

function backend(registro: { status: number } = { status: 201 }) {
  simular((config) => {
    if (esRuta(config, "/geography/localidades")) return { status: 200, data: LOCALIDADES };
    if (esRuta(config, "/geography/conjuntos/")) return { status: 200, data: [CONJUNTO] };
    if (esRuta(config, "/auth/register")) return registro;
    return { status: 404 };
  });
}

// ¿Qué? Abre el login y entra a «Regístrate», como lo haría una persona: así el login queda debajo en el historial.
async function abrir() {
  await borrarTokens();
  await renderRouter("./src/app", { initialUrl: "/login" });
  const usuario = userEvent.setup();
  await usuario.press(await screen.findByRole("link", { name: "Regístrate" }));
  await screen.findByRole("button", { name: /Residente/ });
  return usuario;
}

async function escribir(
  usuario: ReturnType<typeof userEvent.setup>,
  etiqueta: string,
  texto: string,
) {
  await usuario.type(screen.getByLabelText(etiqueta), texto);
}

async function elegirLocalidad(usuario: ReturnType<typeof userEvent.setup>, nombre: string) {
  await usuario.press(screen.getByRole("button", { name: /^Localidad:/ }));
  await usuario.press(await screen.findByRole("radio", { name: nombre }));
}

async function llenarComunes(usuario: ReturnType<typeof userEvent.setup>) {
  await escribir(usuario, "Nombres", "Ana María");
  await escribir(usuario, "Apellidos", "Pérez Gómez");
  await escribir(usuario, "Correo electrónico", "ana@correo.com");
  await escribir(usuario, "Confirmar correo electrónico", "ana@correo.com");
  await escribir(usuario, "Contraseña", "Abcdefg1");
  await escribir(usuario, "Confirmar contraseña", "Abcdefg1");
}

async function llenarResidente(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.press(screen.getByRole("button", { name: /Residente/ }));
  await llenarComunes(usuario);
  await elegirLocalidad(usuario, "Usaquén");
  await usuario.press(screen.getByRole("button", { name: "Busca el nombre de tu conjunto" }));
  await usuario.press(await screen.findByRole("button", { name: "Altos del Norte" }));
  await escribir(usuario, "Número o letra", "12-b");
  await escribir(usuario, "Apartamento", "402");
  await escribir(usuario, "Código de acceso del conjunto", "abc 234");
}

const botonCrear = () => screen.getByRole("button", { name: "Crear cuenta" });

describe("pantalla de registro", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });
  beforeEach(() => {
    reiniciarLlamadas();
    abrirUrl.mockClear();
  });

  it("primero pide el rol y «volver» regresa del formulario a la elección del rol y de ahí al login", async () => {
    backend();
    const usuario = await abrir();
    expect(screen.getByRole("button", { name: /Residente/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Reciclador/ })).toBeTruthy();
    expect(screen.queryByLabelText("Nombres")).toBeNull();
    expect(screen.queryByText("Crea tu cuenta")).toBeNull(); // el título lo pone solo el encabezado

    await usuario.press(screen.getByRole("button", { name: /Reciclador/ }));
    expect(screen.getByLabelText("Nombres")).toBeTruthy();
    expect(screen.queryByLabelText("Código de acceso del conjunto")).toBeNull();
    expect(screen.queryByRole("button", { name: "Cambiar de rol" })).toBeNull();

    expect(screen).toHaveSearchParams({ rol: "reciclador" });

    await act(async () => router.back());
    expect(screen).toHavePathname("/registro");
    expect(screen).toHaveSearchParams({});
    expect(screen.getByRole("button", { name: /Residente/ })).toBeTruthy();

    await act(async () => router.back());
    expect(screen).toHavePathname("/login");
  });

  it("muestra el error de un campo al salir de él", async () => {
    backend();
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Reciclador/ }));
    await escribir(usuario, "Nombres", "Juan123");
    await escribir(usuario, "Apellidos", "Pérez");
    expect(
      screen.getByText("Solo se permiten letras, espacios, apóstrofe, punto o guion"),
    ).toBeTruthy();
    await escribir(usuario, "Contraseña", "abc");
    await usuario.press(screen.getByLabelText("Confirmar contraseña"));
    expect(screen.getByText("Mínimo 8 caracteres")).toBeTruthy();
  });

  it("un Reciclador se registra con localidad y asociación", async () => {
    backend();
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Reciclador/ }));
    await llenarComunes(usuario);
    await escribir(usuario, "Asociación (opcional)", "ARB");
    await elegirLocalidad(usuario, "Chapinero");
    expect(botonCrear()).toBeDisabled(); // faltan los términos

    await usuario.press(screen.getByRole("checkbox"));
    expect(botonCrear()).toBeEnabled();
    await usuario.press(botonCrear());

    await waitFor(() => expect(screen.getByText(/Registro recibido/)).toBeTruthy());
    const cuerpo = JSON.parse(llamadas.find((c) => esRuta(c, "/auth/register"))?.data as string);
    expect(cuerpo).toEqual({
      rol: "reciclador",
      correo_electronico: "ana@correo.com",
      password: "Abcdefg1",
      nombre: "Ana María",
      apellidos: "Pérez Gómez",
      numero_telefonico: "N/A",
      localidad_id: 2,
      asociacion: "ARB",
    });

    await usuario.press(screen.getByRole("button", { name: "Volver al inicio de sesión" }));
    expect(screen).toHavePathname("/login");
  });

  it("un Residente elige localidad y conjunto y manda torre, apto y código normalizados", async () => {
    backend();
    const usuario = await abrir();
    await llenarResidente(usuario);
    await usuario.press(screen.getByRole("checkbox"));
    await usuario.press(botonCrear());

    await waitFor(() => expect(screen.getByText(/Registro recibido/)).toBeTruthy());
    const cuerpo = JSON.parse(llamadas.find((c) => esRuta(c, "/auth/register"))?.data as string);
    expect(cuerpo).toMatchObject({
      rol: "residente",
      id_conjunto_residencial: "c-1",
      torre: "TORRE 12-B",
      apto: "402",
      codigo_acceso: "ABC234",
    });
    expect(llamadas.some((c) => esRuta(c, "/geography/conjuntos/1"))).toBe(true);
  });

  it("no se activa sin elegir el conjunto", async () => {
    backend();
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Residente/ }));
    await llenarComunes(usuario);
    await elegirLocalidad(usuario, "Usaquén");
    await usuario.press(screen.getByRole("checkbox"));
    expect(botonCrear()).toBeDisabled();
  });

  it("los términos y la privacidad piden abrir su dirección exacta en el navegador del teléfono", async () => {
    backend();
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Reciclador/ }));
    await usuario.press(screen.getByText("Términos de uso"));
    await usuario.press(screen.getByText("Política de privacidad"));
    const abiertas = abrirUrl.mock.calls.map(([url]) => url);
    expect(abiertas[0]).toMatch(/\/terminos-de-uso$/);
    expect(abiertas[1]).toMatch(/\/privacidad$/);

    // Tocar el mismo enlace otra vez vuelve a pedir la misma dirección (antes mostraba la página donde se había dejado la web).
    await usuario.press(screen.getByText("Términos de uso"));
    expect(abrirUrl).toHaveBeenCalledTimes(3);
    expect(abrirUrl.mock.calls[2][0]).toBe(abiertas[0]);
  });

  it("dice «demasiadas peticiones» con 429 y conserva lo escrito", async () => {
    backend({ status: 429 });
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Reciclador/ }));
    await llenarComunes(usuario);
    await elegirLocalidad(usuario, "Usaquén");
    await usuario.press(screen.getByRole("checkbox"));
    await usuario.press(botonCrear());
    await waitFor(() =>
      expect(screen.getByRole("alert", { name: /demasiadas peticiones/ })).toBeTruthy(),
    );
    expect(screen.getByLabelText("Nombres").props.value).toBe("Ana María");
  });

  it("dice que no hay conexión si el servidor no responde al registrar", async () => {
    simular((config) =>
      esRuta(config, "/auth/register")
        ? "sin-conexion"
        : { status: 200, data: esRuta(config, "/localidades") ? LOCALIDADES : [] },
    );
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Reciclador/ }));
    await llenarComunes(usuario);
    await elegirLocalidad(usuario, "Usaquén");
    await usuario.press(screen.getByRole("checkbox"));
    await usuario.press(botonCrear());
    await waitFor(() => expect(screen.getByText(/No se pudo conectar/)).toBeTruthy());
  });
});
