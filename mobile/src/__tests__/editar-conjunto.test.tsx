import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { AccessibilityInfo } from "react-native";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { totalDeApartamentos } from "@/admin-conjunto/validacion";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de los datos del conjunto: la tarjeta «Datos del conjunto» del Resumen y el formulario «Editar datos del conjunto»
//       (NIT y apartamentos opcionales, validación, guardado, errores y cancelar).
// ¿Para qué? Un total mal guardado descuadra la cobertura («cuántos faltan»), y un formulario que pierde lo escrito al fallar frustra.
// ¿Impacto? Se entra con una sesión guardada y el backend simulado; se parte del Inicio, que con un solo conjunto muestra su detalle.
const CONJUNTO = {
  id_conjunto_residencial: "c-a",
  nombre_conjunto: "Torres del Sol",
  nit: "900123456-7",
  direccion: "Cra 80 # 12-20",
  nombre_localidad: "Kennedy",
  tiene_solicitud_pendiente: false,
  codigo_acceso: "K7M2QX",
  total_apartamentos: 100,
  apartamentos_registrados: 58,
  residentes_registrados: 70,
};

let conjunto: Record<string, unknown> = CONJUNTO;
let respuestaPatch: { status: number; data?: unknown } = { status: 200, data: {} };

async function abrir(url = "/admin-conjunto") {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "patch" && esRuta(config, "conjunto-panel/mis-conjuntos")) {
      if (respuestaPatch.status === 200) {
        const cuerpo = JSON.parse(config.data as string);
        conjunto = { ...conjunto, nit: cuerpo.nit, total_apartamentos: cuerpo.total_apartamentos };
      }
      return respuestaPatch;
    }
    if (esRuta(config, "conjunto-panel/mis-conjuntos")) return { status: 200, data: [conjunto] };
    if (esRuta(config, "no-leidas-por-conjunto")) return { status: 200, data: [] };
    if (esRuta(config, "mis-notificaciones")) return { status: 200, data: [] };
    return { status: 200, data: perfilDePrueba({ role_id: 4 }) };
  });
  await renderRouter("./src/app", { initialUrl: url });
}

const parches = () => llamadas.filter((c) => c.method === "patch");

async function abrirFormulario() {
  await abrir();
  const usuario = userEvent.setup();
  await usuario.press(await screen.findByRole("button", { name: "Editar datos del conjunto" }));
  await screen.findByLabelText("NIT (opcional)");
  return usuario;
}

describe("Datos del conjunto", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    jest.restoreAllMocks();
    conjunto = CONJUNTO;
    respuestaPatch = { status: 200, data: {} };
  });

  it("la tarjeta muestra el NIT y los apartamentos", async () => {
    await abrir();

    expect(await screen.findByText("NIT: 900123456-7")).toBeOnTheScreen();
    expect(screen.getByText("Apartamentos del conjunto: 100")).toBeOnTheScreen();
  });

  it("un dato sin definir se muestra como «sin definir»", async () => {
    conjunto = { ...CONJUNTO, nit: null, total_apartamentos: null };
    await abrir();

    expect(await screen.findByText("NIT: sin definir")).toBeOnTheScreen();
    expect(screen.getByText("Apartamentos del conjunto: sin definir")).toBeOnTheScreen();
  });

  it("«Editar datos del conjunto» abre el formulario con los datos actuales", async () => {
    await abrirFormulario();

    expect(screen).toHavePathname("/admin-conjunto/editar-conjunto");
    expect(screen.getByLabelText("NIT (opcional)").props.value).toBe("900123456-7");
    expect(screen.getByLabelText("Cantidad de apartamentos (opcional)").props.value).toBe("100");
    expect(screen.getByText("Los dos datos son opcionales.")).toBeOnTheScreen();
  });

  it("guarda el NIT y los apartamentos, avisa y vuelve con los datos nuevos", async () => {
    const aviso = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    const usuario = await abrirFormulario();

    const nit = screen.getByLabelText("NIT (opcional)");
    await usuario.clear(nit);
    await usuario.type(nit, "800999888-1");
    const total = screen.getByLabelText("Cantidad de apartamentos (opcional)");
    await usuario.clear(total);
    await usuario.type(total, "120");
    await usuario.press(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(parches()).toHaveLength(1));
    expect(parches()[0].url).toContain("/mis-conjuntos/c-a");
    expect(JSON.parse(parches()[0].data as string)).toEqual({
      nit: "800999888-1",
      total_apartamentos: 120,
    });
    expect(aviso).toHaveBeenCalledWith("Conjunto actualizado correctamente.");
    expect(await screen.findByText("NIT: 800999888-1")).toBeOnTheScreen();
    expect(screen.getByText("Apartamentos del conjunto: 120")).toBeOnTheScreen();
    expect(screen).toHavePathname("/admin-conjunto");
  });

  it("los dos datos vacíos se mandan como null", async () => {
    const usuario = await abrirFormulario();

    await usuario.clear(screen.getByLabelText("NIT (opcional)"));
    await usuario.clear(screen.getByLabelText("Cantidad de apartamentos (opcional)"));
    await usuario.press(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(parches()).toHaveLength(1));
    expect(JSON.parse(parches()[0].data as string)).toEqual({
      nit: null,
      total_apartamentos: null,
    });
  });

  it("en «apartamentos» solo entran dígitos", async () => {
    const usuario = await abrirFormulario();
    const total = screen.getByLabelText("Cantidad de apartamentos (opcional)");

    await usuario.clear(total);
    await usuario.type(total, "1a2.5");

    expect(total.props.value).toBe("125");
  });

  it("un total de 0 o pasado del máximo no se guarda y dice por qué", async () => {
    const usuario = await abrirFormulario();
    const total = screen.getByLabelText("Cantidad de apartamentos (opcional)");

    await usuario.clear(total);
    await usuario.type(total, "0");
    await usuario.press(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("Escribe un número entero entre 1 y 20000.")).toBeOnTheScreen();

    await usuario.clear(total);
    await usuario.type(total, "20001");
    await usuario.press(screen.getByRole("button", { name: "Guardar" }));

    expect(screen.getByText("Escribe un número entero entre 1 y 20000.")).toBeOnTheScreen();
    expect(parches()).toHaveLength(0);
  });

  it("no marca el error mientras se escribe por primera vez: solo al salir del campo o al guardar", async () => {
    conjunto = { ...CONJUNTO, total_apartamentos: null };
    const usuario = await abrirFormulario();
    await usuario.type(screen.getByLabelText("Cantidad de apartamentos (opcional)"), "0", {
      skipBlur: true,
    });

    expect(screen.queryByText(/Escribe un número entero/)).toBeNull();
    await usuario.press(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText(/Escribe un número entero/)).toBeOnTheScreen();
  });

  it("si el servidor rechaza, dice el motivo y conserva lo escrito", async () => {
    respuestaPatch = { status: 400, data: { detail: "El NIT ya está en uso." } };
    const usuario = await abrirFormulario();
    const nit = screen.getByLabelText("NIT (opcional)");
    await usuario.clear(nit);
    await usuario.type(nit, "111");

    await usuario.press(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("El NIT ya está en uso.")).toBeOnTheScreen();
    expect(screen.getByLabelText("NIT (opcional)").props.value).toBe("111");
    expect(screen).toHavePathname("/admin-conjunto/editar-conjunto");
  });

  it("con un error sin motivo usa el mensaje de siempre", async () => {
    respuestaPatch = { status: 500 };
    const usuario = await abrirFormulario();

    await usuario.press(screen.getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText("No se pudo guardar el cambio. Intenta de nuevo."),
    ).toBeOnTheScreen();
  });

  it("«Cancelar» vuelve sin guardar", async () => {
    const usuario = await abrirFormulario();

    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(screen).toHavePathname("/admin-conjunto"));
    expect(parches()).toHaveLength(0);
  });

  it("si el conjunto ya no es del administrador dice que no está disponible", async () => {
    await abrir("/admin-conjunto/editar-conjunto?id=otro");

    expect(await screen.findByText("Este conjunto no está disponible")).toBeOnTheScreen();
  });

  it("en inglés usa los textos en inglés", async () => {
    await i18n.changeLanguage("en");
    await abrir();

    expect(await screen.findByText("Tax ID: 900123456-7")).toBeOnTheScreen();
    await userEvent.setup().press(screen.getByRole("button", { name: "Edit building details" }));
    expect(await screen.findByLabelText("Tax ID (optional)")).toBeOnTheScreen();
    expect(screen.getByLabelText("Number of apartments (optional)")).toBeOnTheScreen();
  });
});

describe("totalDeApartamentos", () => {
  it("vacío es null, un entero válido es su número y lo demás es inválido", () => {
    expect(totalDeApartamentos("")).toBeNull();
    expect(totalDeApartamentos("   ")).toBeNull();
    expect(totalDeApartamentos("1")).toBe(1);
    expect(totalDeApartamentos("20000")).toBe(20000);
    expect(totalDeApartamentos("0")).toBe("invalido");
    expect(totalDeApartamentos("20001")).toBe("invalido");
    expect(totalDeApartamentos("1.5")).toBe("invalido");
    expect(totalDeApartamentos("abc")).toBe("invalido");
  });
});
