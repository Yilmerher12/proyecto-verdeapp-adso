import "@testing-library/react-native/matchers";

import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { Linking } from "react-native";

import { borrarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas de la pantalla de registro: elegir rol, los pasos del formulario (con su barra de avance), los errores por campo y el envío.
// ¿Para qué? Que «Siguiente» y «Crear cuenta» no se activen con datos malos o sin aceptar los términos, que lo escrito se conserve
//           al ir y volver entre pasos, que cada rol mande lo que el backend espera y que los errores se digan con su texto (issue #878).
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

type Usuario = ReturnType<typeof userEvent.setup>;

const siguiente = () => screen.getByRole("button", { name: "Siguiente" });
const botonCrear = () => screen.getByRole("button", { name: "Crear cuenta" });

// ¿Qué? Cada paso del formulario, como lo llenaría una persona.
async function llenarDatos(usuario: Usuario) {
  await escribir(usuario, "Nombres", "Ana María");
  await escribir(usuario, "Apellidos", "Pérez Gómez");
}

async function llenarConjunto(usuario: Usuario) {
  await elegirLocalidad(usuario, "Usaquén");
  await usuario.press(screen.getByRole("button", { name: "Busca el nombre de tu conjunto" }));
  await usuario.press(await screen.findByRole("button", { name: "Altos del Norte" }));
  await escribir(usuario, "Número o letra", "12-b");
  await escribir(usuario, "Apartamento", "402");
  await escribir(usuario, "Código de acceso del conjunto", "abc 234");
}

async function llenarCuenta(usuario: Usuario) {
  await escribir(usuario, "Correo electrónico", "ana@correo.com");
  await escribir(usuario, "Confirmar correo electrónico", "ana@correo.com");
  await escribir(usuario, "Contraseña", "Abcdefg1");
  await escribir(usuario, "Confirmar contraseña", "Abcdefg1");
}

// ¿Qué? Llega hasta «Tu cuenta» llenando los pasos de cada rol.
async function hastaLaCuentaDelReciclador(usuario: Usuario) {
  await usuario.press(screen.getByRole("button", { name: /Reciclador/ }));
  await llenarDatos(usuario);
  await elegirLocalidad(usuario, "Chapinero");
  await escribir(usuario, "Asociación (opcional)", "ARB");
  await usuario.press(siguiente());
}

async function hastaLaCuentaDelResidente(usuario: Usuario) {
  await usuario.press(screen.getByRole("button", { name: /Residente/ }));
  await llenarDatos(usuario);
  await usuario.press(siguiente());
  await llenarConjunto(usuario);
  await usuario.press(siguiente());
}

describe("pantalla de registro", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });
  beforeEach(() => {
    reiniciarLlamadas();
    abrirUrl.mockClear();
  });

  it("la fila del administrador abre los tres pasos y el correo del registro", async () => {
    backend();
    const usuario = await abrir();

    await usuario.press(screen.getByRole("button", { name: /Administras un conjunto/ }));

    expect(screen).toHavePathname("/cuenta-administrador");
    expect(screen.getByText("Prepara dos documentos")).toBeTruthy();
    expect(screen.getByText("Recibe tu autorización de ingreso")).toBeTruthy();
    await usuario.press(screen.getByRole("button", { name: "Escribir al equipo de VerdeApp" }));
    const enlace = decodeURIComponent(String(abrirUrl.mock.calls[0][0]));
    expect(enlace).toContain("subject=Administrador Conjunto");
    expect(enlace).toContain("Correo electrónico:");
  });

  it("primero pide el rol con dos roles y la fila para administradores, y «volver» regresa al login", async () => {
    backend();
    const usuario = await abrir();
    expect(screen.getByRole("button", { name: /Residente/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Reciclador/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Administras un conjunto/ })).toBeTruthy();
    expect(screen.queryByLabelText("Nombres")).toBeNull();

    await usuario.press(screen.getByRole("button", { name: /Reciclador/ }));
    expect(screen.getByLabelText("Nombres")).toBeTruthy();
    expect(screen).toHaveSearchParams({ rol: "reciclador" });

    // Desde el primer paso, «volver» regresa a la elección del rol y de ahí al login.
    await act(async () => router.back());
    expect(screen).toHavePathname("/registro");
    expect(screen).toHaveSearchParams({});
    expect(screen.getByRole("button", { name: /Residente/ })).toBeTruthy();

    await act(async () => router.back());
    expect(screen).toHavePathname("/login");
  });

  it("el Residente tiene 3 pasos y el Reciclador 2, con su barra de avance", async () => {
    backend();
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Residente/ }));
    expect(screen.getByRole("progressbar", { name: /Paso 1 de 3/ })).toBeTruthy();
    expect(screen.getByText("Tus datos")).toBeTruthy();

    await llenarDatos(usuario);
    await usuario.press(siguiente());
    expect(screen.getByRole("progressbar", { name: /Paso 2 de 3/ })).toBeTruthy();
    expect(screen.getByText("Tu conjunto")).toBeTruthy();

    await llenarConjunto(usuario);
    await usuario.press(siguiente());
    expect(screen.getByRole("progressbar", { name: /Paso 3 de 3/ })).toBeTruthy();
    expect(screen.getByText("Tu cuenta")).toBeTruthy();
    expect(botonCrear()).toBeDisabled();
  });

  it("el Reciclador pide su localidad y asociación en «Tus datos» y luego «Tu cuenta»", async () => {
    backend();
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Reciclador/ }));
    expect(screen.getByRole("progressbar", { name: /Paso 1 de 2/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Localidad:/ })).toBeTruthy();
    expect(screen.queryByLabelText("Código de acceso del conjunto")).toBeNull();

    await llenarDatos(usuario);
    expect(siguiente()).toBeDisabled(); // falta la localidad
    await elegirLocalidad(usuario, "Usaquén");
    await usuario.press(siguiente());
    expect(screen.getByRole("progressbar", { name: /Paso 2 de 2/ })).toBeTruthy();
    expect(screen.getByText("Tu cuenta")).toBeTruthy();
  });

  it("«Siguiente» está apagado hasta que los campos del paso sean válidos", async () => {
    backend();
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Residente/ }));
    expect(siguiente()).toBeDisabled();

    await escribir(usuario, "Nombres", "Ana María");
    expect(siguiente()).toBeDisabled();
    await escribir(usuario, "Apellidos", "Pérez Gómez");
    expect(siguiente()).toBeEnabled();

    await usuario.press(siguiente());
    expect(siguiente()).toBeDisabled(); // falta elegir localidad, conjunto y datos de la unidad
  });

  it("«Crear cuenta» solo aparece en «Tu cuenta» y pide los términos", async () => {
    backend();
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Reciclador/ }));
    expect(screen.queryByRole("button", { name: "Crear cuenta" })).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();

    await llenarDatos(usuario);
    await elegirLocalidad(usuario, "Usaquén");
    await usuario.press(siguiente());
    await llenarCuenta(usuario);
    expect(screen.queryByRole("button", { name: "Siguiente" })).toBeNull();
    expect(botonCrear()).toBeDisabled(); // faltan los términos

    await usuario.press(screen.getByRole("checkbox"));
    expect(botonCrear()).toBeEnabled();
  });

  it("al volver a un paso anterior lo escrito sigue ahí, y «volver» desde el primero va a la elección del rol", async () => {
    backend();
    const usuario = await abrir();
    await hastaLaCuentaDelResidente(usuario);
    await escribir(usuario, "Correo electrónico", "ana@correo.com");

    await act(async () => router.back());
    expect(screen.getByRole("progressbar", { name: /Paso 2 de 3/ })).toBeTruthy();
    expect(screen.getByLabelText("Número o letra").props.value).toBe("12-b");
    expect(screen.getByLabelText("Código de acceso del conjunto").props.value).toBe("ABC234");
    expect(screen.getByRole("button", { name: /Altos del Norte/ })).toBeTruthy();

    await act(async () => router.back());
    expect(screen.getByRole("progressbar", { name: /Paso 1 de 3/ })).toBeTruthy();
    expect(screen.getByLabelText("Nombres").props.value).toBe("Ana María");

    // Al avanzar otra vez, lo del último paso también se conservó.
    await usuario.press(siguiente());
    await usuario.press(siguiente());
    expect(screen.getByLabelText("Correo electrónico").props.value).toBe("ana@correo.com");

    await act(async () => router.back());
    await act(async () => router.back());
    await act(async () => router.back());
    expect(screen).toHavePathname("/registro");
    expect(screen).toHaveSearchParams({});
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
    expect(siguiente()).toBeDisabled();
  });

  it("un Reciclador se registra con localidad y asociación", async () => {
    backend();
    const usuario = await abrir();
    await hastaLaCuentaDelReciclador(usuario);
    await llenarCuenta(usuario);
    await usuario.press(screen.getByRole("checkbox"));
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

  it("tras crear la cuenta, «volver» lleva al login y no a los pasos ni a la elección de rol", async () => {
    backend();
    const usuario = await abrir();
    await hastaLaCuentaDelReciclador(usuario);
    await llenarCuenta(usuario);
    await usuario.press(screen.getByRole("checkbox"));
    await usuario.press(botonCrear());
    await waitFor(() => expect(screen.getByText(/Registro recibido/)).toBeTruthy());

    await act(async () => router.back());
    expect(screen).toHavePathname("/login");
  });

  it("«Atrás» y «Siguiente» van juntos desde el paso 2; en el paso 1 solo está «Siguiente»", async () => {
    backend();
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Residente/ }));
    expect(screen.queryByRole("button", { name: "Atrás" })).toBeNull();

    await llenarDatos(usuario);
    await usuario.press(siguiente());
    expect(screen.getByRole("button", { name: "Atrás" })).toBeTruthy();
    expect(siguiente()).toBeTruthy();

    await usuario.press(screen.getByRole("button", { name: "Atrás" }));
    expect(screen.getByRole("progressbar", { name: /Paso 1 de 3/ })).toBeTruthy();
    expect(screen.getByLabelText("Nombres").props.value).toBe("Ana María");
  });

  it("en «Tu cuenta» muestra los requisitos de la contraseña y los va marcando", async () => {
    backend();
    const usuario = await abrir();
    await hastaLaCuentaDelReciclador(usuario);
    expect(screen.getByText("Requisitos de la contraseña")).toBeTruthy();
    expect(screen.getByText("8 caracteres o más")).toBeTruthy();
    expect(screen.getByRole("checkbox")).not.toBeChecked();

    await escribir(usuario, "Contraseña", "Abcdefg1");
    await usuario.press(screen.getByRole("checkbox"));
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("un Residente elige localidad y conjunto y manda torre, apto y código normalizados", async () => {
    backend();
    const usuario = await abrir();
    await hastaLaCuentaDelResidente(usuario);
    await llenarCuenta(usuario);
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

  it("el Residente no pasa de «Tu conjunto» sin elegir el conjunto", async () => {
    backend();
    const usuario = await abrir();
    await usuario.press(screen.getByRole("button", { name: /Residente/ }));
    await llenarDatos(usuario);
    await usuario.press(siguiente());
    await elegirLocalidad(usuario, "Usaquén");
    expect(siguiente()).toBeDisabled();
  });

  it("los términos y la privacidad piden abrir su dirección exacta en el navegador del teléfono", async () => {
    backend();
    const usuario = await abrir();
    await hastaLaCuentaDelReciclador(usuario);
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
    await hastaLaCuentaDelReciclador(usuario);
    await llenarCuenta(usuario);
    await usuario.press(screen.getByRole("checkbox"));
    await usuario.press(botonCrear());
    await waitFor(() =>
      expect(screen.getByRole("alert", { name: /demasiadas peticiones/ })).toBeTruthy(),
    );
    expect(screen.getByLabelText("Correo electrónico").props.value).toBe("ana@correo.com");

    await act(async () => router.back());
    expect(screen.getByLabelText("Nombres").props.value).toBe("Ana María");
  });

  it("dice que no hay conexión si el servidor no responde al registrar", async () => {
    simular((config) =>
      esRuta(config, "/auth/register")
        ? "sin-conexion"
        : { status: 200, data: esRuta(config, "/localidades") ? LOCALIDADES : [] },
    );
    const usuario = await abrir();
    await hastaLaCuentaDelReciclador(usuario);
    await llenarCuenta(usuario);
    await usuario.press(screen.getByRole("checkbox"));
    await usuario.press(botonCrear());
    await waitFor(() => expect(screen.getByText(/No se pudo conectar/)).toBeTruthy());
  });
});
