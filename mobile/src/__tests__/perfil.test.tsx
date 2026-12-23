import "@testing-library/react-native/matchers";

import { fireEvent, screen, userEvent } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import type { Perfil } from "@/auth/SesionProvider";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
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

// ¿Qué? Edición del perfil: el backend simulado guarda lo que recibe en PUT /users/me y lo devuelve en el
//       siguiente GET, como el real.
async function abrirParaEditar(
  cambios: Partial<Perfil>,
  put: { status: number } = { status: 200 },
) {
  let actual = perfilDePrueba(cambios);
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (config.method === "put") {
      if (put.status === 200) {
        const cuerpo = JSON.parse(config.data as string);
        actual = {
          ...actual,
          first_name: cuerpo.nombre,
          last_name: cuerpo.apellidos,
          numero_telefonico: cuerpo.numero_telefonico ?? "No registrado",
          asociacion: cuerpo.asociacion,
          mostrar_contacto_directorio: cuerpo.mostrar_contacto_directorio,
        };
      }
      return put.status === 200 ? { status: 200, data: { ok: true } } : { status: put.status };
    }
    return { status: 200, data: actual };
  });
  await renderRouter("./src/app", { initialUrl: "/perfil" });
  await screen.findByText("Información personal");
  const usuario = userEvent.setup();
  return { usuario, editar: () => usuario.press(screen.getByRole("button", { name: "Editar" })) };
}

const pedidoPut = () => llamadas.find((c) => c.method === "put" && esRuta(c, "users/me"));

describe("editar el perfil", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
  });

  it("el Administrador del Sistema no tiene botón Editar", async () => {
    await abrirPerfil({ role_id: 1 });

    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
  });

  it("al editar se ven los datos actuales y el correo no se puede cambiar", async () => {
    const { editar } = await abrirParaEditar({ role_id: 2 });

    await editar();

    expect(screen.getByLabelText("Nombre")).toHaveDisplayValue("Ana");
    expect(screen.getByLabelText("Apellidos")).toHaveDisplayValue("Pérez");
    expect(screen.getByLabelText("Teléfono")).toHaveDisplayValue("3001234567");
    expect(screen.getByText("El correo no se puede cambiar desde aquí.")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Asociación")).toBeNull();
  });

  it("guarda, vuelve a la lectura con lo nuevo y avisa del éxito", async () => {
    const { usuario, editar } = await abrirParaEditar({ role_id: 2 });
    await editar();

    const nombre = screen.getByLabelText("Nombre");
    await usuario.clear(nombre);
    await usuario.type(nombre, "  María ");
    const telefono = screen.getByLabelText("Teléfono");
    await usuario.clear(telefono);
    await usuario.type(telefono, "310-555 1234");
    await usuario.press(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText(/Perfil actualizado correctamente/)).toBeOnTheScreen();
    expect(JSON.parse(pedidoPut()?.data as string)).toEqual({
      nombre: "María",
      apellidos: "Pérez",
      numero_telefonico: "3105551234",
      asociacion: null,
      mostrar_contacto_directorio: false,
    });
    expect(screen.getByRole("header", { name: "María Pérez" })).toBeOnTheScreen();
    expect(screen.queryByLabelText("Nombre")).toBeNull();
  });

  it("no guarda con datos inválidos y muestra cada error", async () => {
    const { usuario, editar } = await abrirParaEditar({ role_id: 2 });
    await editar();

    await usuario.clear(screen.getByLabelText("Nombre"));
    await usuario.clear(screen.getByLabelText("Apellidos"));
    await usuario.type(screen.getByLabelText("Apellidos"), "Pérez9");
    await usuario.clear(screen.getByLabelText("Teléfono"));
    await usuario.type(screen.getByLabelText("Teléfono"), "123");
    await usuario.press(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("El nombre es obligatorio.")).toBeOnTheScreen();
    expect(
      screen.getByText("Solo se permiten letras, espacios, apóstrofe, punto o guion"),
    ).toBeOnTheScreen();
    expect(screen.getByText("El número telefónico tiene un formato inválido.")).toBeOnTheScreen();
    expect(pedidoPut()).toBeUndefined();
  });

  it("un teléfono vacío se guarda como null", async () => {
    const { usuario, editar } = await abrirParaEditar({ role_id: 2 });
    await editar();

    await usuario.clear(screen.getByLabelText("Teléfono"));
    await usuario.press(screen.getByRole("button", { name: "Guardar" }));

    await screen.findByText(/Perfil actualizado correctamente/);
    expect(JSON.parse(pedidoPut()?.data as string).numero_telefonico).toBeNull();
    expect(screen.getByLabelText("Teléfono, No registrado")).toBeOnTheScreen();
  });

  it("el Reciclador edita su asociación y la visibilidad de su teléfono", async () => {
    const { usuario, editar } = await abrirParaEditar({
      role_id: 3,
      asociacion: null,
      mostrar_contacto_directorio: false,
    });
    await editar();

    await usuario.type(screen.getByLabelText("Asociación"), "Recicladores del Sur");
    fireEvent(screen.getByRole("switch"), "valueChange", true);
    await usuario.press(screen.getByRole("button", { name: "Guardar" }));

    await screen.findByText(/Perfil actualizado correctamente/);
    const cuerpo = JSON.parse(pedidoPut()?.data as string);
    expect(cuerpo.asociacion).toBe("Recicladores del Sur");
    expect(cuerpo.mostrar_contacto_directorio).toBe(true);
    expect(screen.getByLabelText("Visibilidad del teléfono, Visible")).toBeOnTheScreen();
  });

  it("si el servidor falla conserva lo escrito y avisa", async () => {
    const { usuario, editar } = await abrirParaEditar({ role_id: 2 }, { status: 500 });
    await editar();

    const nombre = screen.getByLabelText("Nombre");
    await usuario.clear(nombre);
    await usuario.type(nombre, "María");
    await usuario.press(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("No se pudo guardar. Intenta de nuevo.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Nombre")).toHaveDisplayValue("María");
  });

  it("cancelar vuelve a la lectura sin guardar", async () => {
    const { usuario, editar } = await abrirParaEditar({ role_id: 2 });
    await editar();

    await usuario.clear(screen.getByLabelText("Nombre"));
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.getByRole("header", { name: "Ana Pérez" })).toBeOnTheScreen();
    expect(pedidoPut()).toBeUndefined();
  });

  it("cancelar con cambios pregunta antes de descartarlos; el «Cancelar» de la ventana conserva lo escrito", async () => {
    const { usuario, editar } = await abrirParaEditar({ role_id: 2 });
    await editar();

    await usuario.clear(screen.getByLabelText("Nombre"));
    await usuario.type(screen.getByLabelText("Nombre"), "María");
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));

    expect(await screen.findByText("¿Descartar los cambios?")).toBeOnTheScreen();
    // La barra y la ventana tienen un «Cancelar»; el de la ventana es el último.
    await usuario.press(screen.getAllByRole("button", { name: "Cancelar" }).at(-1)!);
    expect(screen.getByLabelText("Nombre")).toHaveDisplayValue("María");
  });

  it("cancelar con cambios y confirmar descarta lo escrito sin guardar", async () => {
    const { usuario, editar } = await abrirParaEditar({ role_id: 2 });
    await editar();

    await usuario.clear(screen.getByLabelText("Nombre"));
    await usuario.type(screen.getByLabelText("Nombre"), "María");
    await usuario.press(screen.getByRole("button", { name: "Cancelar" }));
    await usuario.press(await screen.findByRole("button", { name: "Sí, descartar" }));

    expect(await screen.findByRole("header", { name: "Ana Pérez" })).toBeOnTheScreen();
    expect(screen.queryByLabelText("Nombre")).toBeNull();
    expect(pedidoPut()).toBeUndefined();
  });

  it("no hay botones «Guardar cambios» ni «Editar» dentro de la tarjeta, y el nombre no se repite", async () => {
    const { editar } = await abrirParaEditar({ role_id: 2 });

    expect(screen.queryByLabelText(/^Nombre completo/)).toBeNull();
    expect(screen.getAllByText("Ana Pérez")).toHaveLength(1);
    await editar();
    expect(screen.queryByRole("button", { name: "Guardar cambios" })).toBeNull();
  });
});
