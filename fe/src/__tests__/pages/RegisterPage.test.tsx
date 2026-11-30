/**
 * Archivo: __tests__/pages/RegisterPage.test.tsx
 * Descripción: Tests de la página de registro de VerdeApp — selector de rol,
 *              campos de identidad, ubicación de residencia/operación,
 *              credenciales, términos obligatorios y envío.
 * ¿Para qué? Asegurar que el flujo real de registro (con rol, conjunto y
 *           localidad) funciona correctamente y valida inputs.
 * ¿Impacto? Si el registro falla silenciosamente, los usuarios no podrían
 *           crear cuentas.
 */

import { createEvent, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import { RegisterPage } from "@/pages/RegisterPage";
import { renderWithProviders } from "../helpers";

// ¿Qué? Mock de axios — RegisterPage llama a axios.get() para cargar
//       Localidades y Conjuntos apenas se monta (useEffect).
// ¿Para qué? Sin este mock, cada test dispararía una petición HTTP real.
// ¿Impacto? IMPORTANTE: a diferencia de un mock genérico, aquí se preserva
//           axios.create() como una función real (que a su vez devuelve un
//           objeto con sus propios interceptors.request/response). Esto es
//           necesario porque src/api/axios.ts hace "axios.create({...})" y
//           luego "api.interceptors.request.use(...)" sobre el resultado —
//           ese archivo se ejecuta indirectamente cuando RegisterPage
//           renderiza LandingPage -> LanguageSwitcher -> api/auth.ts ->
//           api/axios.ts. Si axios.create no es una función real, esa
//           cadena falla con "Cannot read properties of undefined
//           (reading 'interceptors')" antes de que el test llegue a correr.
vi.mock("axios", async () => {
  const actual = await vi.importActual<typeof import("axios")>("axios");
  return {
    ...actual,
    default: {
      ...actual.default,
      get: vi.fn(),
      create: actual.default.create, // se preserva real para que interceptors funcione
    },
  };
});

const mockedAxiosGet = axios.get as unknown as ReturnType<typeof vi.fn>;

const LOCALIDADES_MOCK = [
  { id_localidad: 1, nombre_localidad: "Usaquén" },
  { id_localidad: 11, nombre_localidad: "Suba" },
];

const CONJUNTOS_MOCK = [
  {
    id_conjunto_residencial: "00000000-0000-7000-8000-000000000001",
    nombre_conjunto: "TORRES DE ARANJUEZ",
  },
];

beforeEach(() => {
  mockedAxiosGet.mockImplementation((url: string) => {
    if (url.includes("/geography/localidades")) {
      return Promise.resolve({ data: LOCALIDADES_MOCK });
    }
    if (url.includes("/geography/conjuntos/")) {
      return Promise.resolve({ data: CONJUNTOS_MOCK });
    }
    return Promise.resolve({ data: [] });
  });
});

/**
 * ¿Qué? Llena los campos comunes a Residente y Reciclador: Nombres,
 *       Apellidos, Correo, Confirmar correo, Contraseña, Confirmar
 *       contraseña — y marca el checkbox de Términos.
 */
async function llenarCamposComunes(
  user: ReturnType<typeof userEvent.setup>,
  overrides: Partial<{
    nombre: string;
    apellidos: string;
    email: string;
    confirmEmail: string;
    password: string;
    confirmPassword: string;
  }> = {},
) {
  const datos = {
    nombre: "Juan",
    apellidos: "Pérez Gómez",
    email: "juan@correo.com",
    confirmEmail: "juan@correo.com",
    password: "Password1",
    confirmPassword: "Password1",
    ...overrides,
  };

  await user.type(screen.getByLabelText("Nombres *"), datos.nombre);
  await user.type(screen.getByLabelText("Apellidos *"), datos.apellidos);
  await user.type(screen.getByLabelText("Correo Electrónico *"), datos.email);
  await user.type(screen.getByLabelText("Confirmar Correo Electrónico *"), datos.confirmEmail);
  await user.type(screen.getByLabelText("Contraseña *"), datos.password);
  await user.type(screen.getByLabelText("Confirmar Contraseña *"), datos.confirmPassword);

  await user.click(screen.getByRole("checkbox"));
}

/**
 * ¿Qué? Vuelve a la pantalla de elegir rol y elige Reciclador.
 * ¿Para qué? Los tests abren `/register?rol=residente`; los que necesitan el
 *           formulario de Reciclador pasan por el mismo camino que el usuario.
 */
async function elegirReciclador(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Cambiar de rol" }));
  await user.click(screen.getByText("Reciclador"));
}

describe("RegisterPage", () => {
  it("renderiza el formulario de registro con los campos comunes", async () => {
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    expect(screen.getByRole("heading", { name: "Crea tu cuenta" })).toBeInTheDocument();
    expect(screen.getByLabelText("Nombres *")).toBeInTheDocument();
    expect(screen.getByLabelText("Apellidos *")).toBeInTheDocument();
    expect(screen.getByLabelText("Correo Electrónico *")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirmar Correo Electrónico *")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña *")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirmar Contraseña *")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Registrar Cuenta|Completa los campos/ }),
    ).toBeInTheDocument();
  });

  it("muestra los campos de Ubicación de Residencia cuando el rol es Residente", () => {
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    expect(screen.getByText("Ubicación de Residencia *")).toBeInTheDocument();
    expect(screen.getByText("Localidad")).toBeInTheDocument();
    expect(screen.getByText("Conjunto Residencial")).toBeInTheDocument();
  });

  it("muestra los campos de Perfil Operativo cuando se selecciona Reciclador", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await elegirReciclador(user);

    expect(screen.getByText("Perfil Operativo *")).toBeInTheDocument();
    expect(screen.getByText("Localidad de Trabajo *")).toBeInTheDocument();
    expect(screen.getByLabelText("Asociación (Opcional)")).toBeInTheDocument();
    expect(screen.queryByText("Ubicación de Residencia *")).not.toBeInTheDocument();
  });

  it("muestra enlace para iniciar sesión", () => {
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });
    expect(screen.getAllByText("Iniciar sesión").length).toBeGreaterThan(0);
  });

  it("mantiene el botón deshabilitado si no se aceptan los términos", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await user.type(screen.getByLabelText("Nombres *"), "Juan");
    await user.type(screen.getByLabelText("Apellidos *"), "Pérez");
    await user.type(screen.getByLabelText("Correo Electrónico *"), "juan@correo.com");
    await user.type(screen.getByLabelText("Confirmar Correo Electrónico *"), "juan@correo.com");
    await user.type(screen.getByLabelText("Contraseña *"), "Password1");
    await user.type(screen.getByLabelText("Confirmar Contraseña *"), "Password1");

    expect(
      screen.getByRole("button", { name: "Completa los campos y acepta los términos" }),
    ).toBeDisabled();
  });

  // ¿Qué? Antes estos 5 tests llenaban un dato inválido y recién veían el
  //       error DESPUÉS de hacer clic en "Registrar Cuenta". Ahora el botón
  //       ya no se habilita mientras un campo tenga formato inválido, así
  //       que ese clic ya no es posible (el botón ni se llama "Registrar
  //       Cuenta" en ese estado) — el aviso aparece solo con salir del
  //       campo (blur), sin necesidad de intentar enviar el formulario.
  it("muestra error si la contraseña es muy corta, apenas se sale del campo", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    // ¿Qué? Al escribir "Ab1" y luego pasar a Confirmar Contraseña, el
    //       campo de contraseña pierde el foco (blur) y se valida solo.
    await llenarCamposComunes(user, { password: "Ab1", confirmPassword: "Ab1" });

    // ¿Qué? Mismo texto que usan ChangePasswordPage/ResetPasswordPage — las
    //       4 pantallas que piden contraseña comparten a propósito las
    //       claves auth.register.validation.* (ver PasswordStrengthIndicator.tsx).
    expect(screen.getByText("Mínimo 8 caracteres")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Completa los campos y acepta los términos" }),
    ).toBeDisabled();
  });

  it("muestra error si las contraseñas no coinciden, apenas se sale del campo", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await llenarCamposComunes(user, { confirmPassword: "Password2" });
    // ¿Qué? Confirmar Contraseña queda con el foco al terminar
    //       llenarCamposComunes — hay que salir de él para que se valide.
    await elegirReciclador(user);

    expect(screen.getByText("Las contraseñas no coinciden")).toBeInTheDocument();
  });

  it("muestra error si los correos no coinciden, apenas se sale del campo", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await llenarCamposComunes(user, { confirmEmail: "otro@correo.com" });

    expect(screen.getByText("Los correos electrónicos no coinciden")).toBeInTheDocument();
  });

  it("muestra error si el nombre es muy corto, apenas se sale del campo", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await llenarCamposComunes(user, { nombre: "A" });

    expect(screen.getByText("El nombre debe tener al menos 2 caracteres")).toBeInTheDocument();
  });

  it("no permite escribir letras ni símbolos en el campo de teléfono", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    const telefono = screen.getByLabelText("Teléfono");
    await user.type(telefono, "abc123!!");

    // ¿Qué? Cada tecla que no es un dígito se descarta antes de guardarse
    //       en el estado — no basta con rechazar el valor después.
    expect(telefono).toHaveValue("123");
  });

  it("muestra error de teléfono inválido apenas se sale del campo, aunque ya no se puedan teclear letras", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await llenarCamposComunes(user);
    await user.type(screen.getByLabelText("Teléfono"), "abc123!!");
    await elegirReciclador(user);

    expect(screen.getByText("El número telefónico tiene un formato inválido.")).toBeInTheDocument();
  });

  it("mantiene el botón deshabilitado si algún campo tiene formato inválido, aunque ninguno esté vacío", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await llenarCamposComunes(user);
    await user.type(screen.getByLabelText("Teléfono"), "123");
    await elegirReciclador(user);
    await waitFor(() => screen.getByText("Localidad de Trabajo *"));
    const selects = screen.getAllByRole("combobox");
    await user.selectOptions(selects[0], "1");

    expect(
      screen.getByRole("button", { name: "Completa los campos y acepta los términos" }),
    ).toBeDisabled();
  });

  it("desactiva la validación nativa del navegador (noValidate)", () => {
    const { container } = renderWithProviders(<RegisterPage />, {
      initialRoute: "/register?rol=residente",
    });

    // ¿Qué? Sin esto, Chrome mostraba sus propios globos de aviso (ej. en
    //       los campos de correo) en vez de los mensajes en rojo del
    //       formulario — inconsistentes con el diseño de la app.
    expect(container.querySelector("form")).toHaveAttribute("novalidate");
  });

  it("bloquea el pegado en el campo Confirmar Correo Electrónico", () => {
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    const input = screen.getByLabelText("Confirmar Correo Electrónico *");
    const pasteEvent = createEvent.paste(input);
    fireEvent(input, pasteEvent);

    expect(pasteEvent.defaultPrevented).toBe(true);
  });

  it("bloquea el pegado en el campo Confirmar Contraseña", () => {
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    const input = screen.getByLabelText("Confirmar Contraseña *");
    const pasteEvent = createEvent.paste(input);
    fireEvent(input, pasteEvent);

    expect(pasteEvent.defaultPrevented).toBe(true);
  });

  it("permite pegar en el campo Contraseña (no es un campo de confirmación)", () => {
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    const input = screen.getByLabelText("Contraseña *");
    const pasteEvent = createEvent.paste(input);
    fireEvent(input, pasteEvent);

    expect(pasteEvent.defaultPrevented).toBe(false);
  });

  it("ejecuta register con el payload correcto al registrar un Reciclador", async () => {
    const registerMock = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    renderWithProviders(<RegisterPage />, {
      initialRoute: "/register?rol=residente",
      authContext: { register: registerMock },
    });

    await elegirReciclador(user);
    await waitFor(() => screen.getByText("Localidad de Trabajo *"));

    await llenarCamposComunes(user, {
      nombre: "Carlos",
      apellidos: "Ramírez",
      email: "carlos@correo.com",
      confirmEmail: "carlos@correo.com",
    });

    const selects = screen.getAllByRole("combobox");
    await user.selectOptions(selects[0], "1");

    await user.click(screen.getByRole("button", { name: "Registrar Cuenta" }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith(
        expect.objectContaining({
          rol: "reciclador",
          correo_electronico: "carlos@correo.com",
          nombre: "Carlos",
          apellidos: "Ramírez",
          localidad_id: 1,
        }),
      );
    });
    expect(await screen.findByText("¡Revisa tu bandeja!")).toBeInTheDocument();
  });

  // ¿Qué? Issue #373: el modal de éxito sale solo si register() no falla;
  //       un error real del backend se muestra tal cual, sin modal.
  it("muestra el error del backend y no el modal de éxito si el registro falla", async () => {
    const registerMock = vi
      .fn()
      .mockRejectedValue(new Error("El código de acceso no es válido para este conjunto."));
    const user = userEvent.setup();

    renderWithProviders(<RegisterPage />, {
      initialRoute: "/register?rol=residente",
      authContext: { register: registerMock },
    });

    await elegirReciclador(user);
    await waitFor(() => screen.getByText("Localidad de Trabajo *"));
    await llenarCamposComunes(user, {
      nombre: "Carlos",
      apellidos: "Ramírez",
      email: "carlos@correo.com",
      confirmEmail: "carlos@correo.com",
    });
    await user.selectOptions(screen.getAllByRole("combobox")[0], "1");
    await user.click(screen.getByRole("button", { name: "Registrar Cuenta" }));

    expect(
      await screen.findByText("El código de acceso no es válido para este conjunto."),
    ).toBeInTheDocument();
    expect(screen.queryByText("¡Revisa tu bandeja!")).not.toBeInTheDocument();
  });

  it("mantiene el botón deshabilitado para Residente si falta Conjunto/Torre/Apto", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await llenarCamposComunes(user);

    expect(
      screen.getByRole("button", { name: "Completa los campos y acepta los términos" }),
    ).toBeDisabled();
  });

  it("busca el conjunto por nombre en el combobox y ejecuta register con el payload correcto (Residente)", async () => {
    const registerMock = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    renderWithProviders(<RegisterPage />, {
      initialRoute: "/register?rol=residente",
      authContext: { register: registerMock },
    });

    await llenarCamposComunes(user, {
      nombre: "Ana",
      apellidos: "Torres",
      email: "ana@correo.com",
      confirmEmail: "ana@correo.com",
    });

    // ¿Qué? El rol Residente es el que viene por defecto — no hace falta
    //       hacer clic en nada para verlo. El primer combobox es la
    //       Localidad (<select> nativo); el segundo es el ConjuntoCombobox.
    const comboboxes = screen.getAllByRole("combobox");
    await user.selectOptions(comboboxes[0], "1");

    const buscadorConjunto = screen.getByPlaceholderText("Escribe el nombre de tu conjunto...");
    await user.type(buscadorConjunto, "TORRES");

    const opcionConjunto = await screen.findByText("TORRES DE ARANJUEZ");
    await user.click(opcionConjunto);

    await user.type(screen.getByPlaceholderText("Ej: 3, B"), "A");
    await user.type(screen.getByPlaceholderText("Ej: 402"), "101");
    // ¿Qué? Issue #168 — el código de acceso ahora es obligatorio para
    //       Residente, igual que torre/apto.
    await user.type(screen.getByPlaceholderText("6 letras o números"), "ab3k9q");

    await user.click(screen.getByRole("button", { name: "Registrar Cuenta" }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith(
        expect.objectContaining({
          rol: "residente",
          correo_electronico: "ana@correo.com",
          id_conjunto_residencial: "00000000-0000-7000-8000-000000000001",
          codigo_acceso: "AB3K9Q",
        }),
      );
    });
  });

  it("mantiene el botón deshabilitado para Residente si falta el código de acceso", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await llenarCamposComunes(user);

    const comboboxes = screen.getAllByRole("combobox");
    await user.selectOptions(comboboxes[0], "1");

    const buscadorConjunto = screen.getByPlaceholderText("Escribe el nombre de tu conjunto...");
    await user.type(buscadorConjunto, "TORRES");
    const opcionConjunto = await screen.findByText("TORRES DE ARANJUEZ");
    await user.click(opcionConjunto);

    await user.type(screen.getByPlaceholderText("Ej: 3, B"), "A");
    await user.type(screen.getByPlaceholderText("Ej: 402"), "101");

    expect(
      screen.getByRole("button", { name: "Completa los campos y acepta los términos" }),
    ).toBeDisabled();
  });

  it("muestra error si el número de unidad es solo símbolos, apenas se sale del campo", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });
    await llenarCamposComunes(user);

    // ¿Qué? El campo de número de unidad está deshabilitado hasta elegir
    //       un conjunto residencial.
    const comboboxes = screen.getAllByRole("combobox");
    await user.selectOptions(comboboxes[0], "1");
    const buscadorConjunto = screen.getByPlaceholderText("Escribe el nombre de tu conjunto...");
    await user.type(buscadorConjunto, "TORRES");
    const opcionConjunto = await screen.findByText("TORRES DE ARANJUEZ");
    await user.click(opcionConjunto);

    await user.type(screen.getByPlaceholderText("Ej: 3, B"), "!!!");
    await user.click(screen.getByPlaceholderText("Ej: 402")); // blur -> valida numero_bloque

    expect(
      screen.getByText("Solo se permiten letras, números, y un espacio o guion como separador."),
    ).toBeInTheDocument();
  });

  it("mantiene el botón deshabilitado para Residente si el número de unidad tiene guiones repetidos", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await llenarCamposComunes(user);

    const comboboxes = screen.getAllByRole("combobox");
    await user.selectOptions(comboboxes[0], "1");
    const buscadorConjunto = screen.getByPlaceholderText("Escribe el nombre de tu conjunto...");
    await user.type(buscadorConjunto, "TORRES");
    const opcionConjunto = await screen.findByText("TORRES DE ARANJUEZ");
    await user.click(opcionConjunto);

    await user.type(screen.getByPlaceholderText("Ej: 3, B"), "1----B");
    await user.type(screen.getByPlaceholderText("Ej: 402"), "101");
    await user.type(screen.getByPlaceholderText("6 letras o números"), "ab3k9q");

    expect(
      screen.getByRole("button", { name: "Completa los campos y acepta los términos" }),
    ).toBeDisabled();
  });

  // ¿Qué? Reglas nuevas de nombre y código de acceso (lib/validacion.ts).
  it("muestra error al salir del campo Nombres si tiene números", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await user.type(screen.getByLabelText("Nombres *"), "Juan123");
    await user.tab();

    expect(
      await screen.findByText("Solo se permiten letras, espacios, apóstrofe, punto o guion"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nombres *")).toHaveAttribute("aria-invalid", "true");
  });

  it("acepta nombres reales con tilde, guion y apóstrofe", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    await user.type(screen.getByLabelText("Nombres *"), "María-José");
    await user.type(screen.getByLabelText("Apellidos *"), "O'Connor");
    await user.tab();

    expect(
      screen.queryByText("Solo se permiten letras, espacios, apóstrofe, punto o guion"),
    ).not.toBeInTheDocument();
  });

  it("limita cada campo al máximo de la base de datos", () => {
    renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

    expect(screen.getByLabelText("Nombres *")).toHaveAttribute("maxLength", "100");
    expect(screen.getByLabelText("Apellidos *")).toHaveAttribute("maxLength", "150");
    expect(screen.getByPlaceholderText("Ej: 3, B")).toHaveAttribute("maxLength", "10");
    expect(screen.getByPlaceholderText("Ej: 402")).toHaveAttribute("maxLength", "10");
    expect(screen.getByPlaceholderText("6 letras o números")).toHaveAttribute("maxLength", "6");
  });

  // ¿Qué? Primer paso del registro: la pantalla que pregunta el rol (#455).
  // ¿Para qué? Sin `?rol=` válido no debe verse ningún campo del formulario;
  //           con uno válido se salta la pantalla y se ve solo ese rol.
  describe("paso de elegir rol", () => {
    it("sin rol muestra las 3 opciones y ningún campo del formulario", () => {
      renderWithProviders(<RegisterPage />, { initialRoute: "/register" });

      expect(screen.getByText("Elige tu rol para mostrarte lo que necesitas")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Residente/ })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Reciclador/ })).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /¿Administras un conjunto\?/ }),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("Nombres *")).not.toBeInTheDocument();
      expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    });

    it("una opción con el teclado (Tab + Enter) abre solo el formulario de ese rol", async () => {
      const user = userEvent.setup();
      renderWithProviders(<RegisterPage />, { initialRoute: "/register" });

      screen.getByRole("button", { name: /Reciclador/ }).focus();
      await user.keyboard("{Enter}");

      expect(screen.getByText("Perfil Operativo *")).toBeInTheDocument();
      expect(screen.queryByText("Ubicación de Residencia *")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Residente/ })).not.toBeInTheDocument();
    });

    it("elegir Residente muestra solo los campos de Residente", async () => {
      const user = userEvent.setup();
      renderWithProviders(<RegisterPage />, { initialRoute: "/register" });

      await user.click(screen.getByRole("button", { name: /Residente/ }));

      expect(screen.getByText("Ubicación de Residencia *")).toBeInTheDocument();
      expect(screen.queryByText("Perfil Operativo *")).not.toBeInTheDocument();
    });

    it("la dirección con ?rol=reciclador abre directo el formulario de Reciclador", () => {
      renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=reciclador" });

      expect(screen.getByText("Perfil Operativo *")).toBeInTheDocument();
      expect(
        screen.queryByText("Elige tu rol para mostrarte lo que necesitas"),
      ).not.toBeInTheDocument();
    });

    it("la dirección con ?rol=admin_conjunto abre directo las instrucciones", () => {
      renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=admin_conjunto" });

      expect(
        screen.getByText("Las cuentas de administrador se crean por invitación"),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("Nombres *")).not.toBeInTheDocument();
    });

    it("una dirección con un rol que no existe lleva a la pantalla de elegir", () => {
      renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=superusuario" });

      expect(screen.getByText("Elige tu rol para mostrarte lo que necesitas")).toBeInTheDocument();
      expect(screen.queryByLabelText("Nombres *")).not.toBeInTheDocument();
    });

    it("el enlace Cambiar de rol vuelve a la pantalla de elegir", async () => {
      const user = userEvent.setup();
      renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

      await user.click(screen.getByRole("button", { name: "Cambiar de rol" }));

      expect(screen.getByText("Elige tu rol para mostrarte lo que necesitas")).toBeInTheDocument();
      expect(screen.queryByLabelText("Nombres *")).not.toBeInTheDocument();
    });
  });

  // ¿Qué? Opción "¿Administras un conjunto?": no es un rol registrable, así
  //       que reemplaza el formulario por las instrucciones para pedir la
  //       cuenta (solo se crea por invitación).
  describe("opción ¿Administras un conjunto?", () => {
    it("al elegirla oculta el formulario y muestra las instrucciones y los documentos", async () => {
      const user = userEvent.setup();
      renderWithProviders(<RegisterPage />, { initialRoute: "/register" });

      await user.click(screen.getByRole("button", { name: /¿Administras un conjunto\?/ }));

      expect(
        screen.getByText("Las cuentas de administrador se crean por invitación"),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Certificado de Representación Legal de la Propiedad Horizontal/),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Copia de tu cédula de ciudadanía, ampliada al 150 %/),
      ).toBeInTheDocument();
      expect(screen.getByText(/nunca se suben a VerdeApp/)).toBeInTheDocument();
      expect(screen.queryByLabelText("Nombres *")).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Contraseña *")).not.toBeInTheDocument();
      expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Registrar Cuenta|Completa los campos/ }),
      ).not.toBeInTheDocument();
    });

    // ¿Qué? Issue #457 — son dos documentos y dos pasos, y se pide por correo directo.
    it("pide solo dos documentos, en dos pasos, y no tiene botón de solicitar acceso", async () => {
      const user = userEvent.setup();
      renderWithProviders(<RegisterPage />, { initialRoute: "/register" });

      await user.click(screen.getByRole("button", { name: /¿Administras un conjunto\?/ }));

      expect(screen.getByText("Envía tus documentos por correo")).toBeInTheDocument();
      expect(screen.getByText("Recibe tu autorización de ingreso")).toBeInTheDocument();
      expect(
        screen.queryByText(/Acta de la asamblea|Contrato firmado|Cámara de Comercio/),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Solicitar acceso" })).not.toBeInTheDocument();
    });

    it("muestra el correo del equipo como enlace que abre el correo con el asunto y los datos a escribir", async () => {
      const user = userEvent.setup();
      renderWithProviders(<RegisterPage />, { initialRoute: "/register" });

      await user.click(screen.getByRole("button", { name: /¿Administras un conjunto\?/ }));

      const enlace = screen.getByRole("link", { name: "administradorverdeapp@gmail.com" });
      const href = enlace.getAttribute("href") ?? "";
      expect(href.startsWith("mailto:administradorverdeapp@gmail.com?")).toBe(true);
      const params = new URLSearchParams(href.slice(href.indexOf("?") + 1));
      expect(params.get("subject")).toBe("Administrador Conjunto");
      expect(params.get("body")).toBe(
        "Nombre y apellido:\nCorreo electrónico:\nNúmero de contacto:\nNombre del conjunto:\nDirección del conjunto:",
      );
    });

    it("el ícono de copiar deja el correo en el portapapeles y lo avisa", async () => {
      const user = userEvent.setup();
      renderWithProviders(<RegisterPage />, { initialRoute: "/register" });

      await user.click(screen.getByRole("button", { name: /¿Administras un conjunto\?/ }));
      await user.click(screen.getByRole("button", { name: "Copiar correo" }));

      expect(await navigator.clipboard.readText()).toBe("administradorverdeapp@gmail.com");
      expect(screen.getByRole("status")).toHaveTextContent("Correo copiado");
    });

    it("al volver a Residente el formulario reaparece con lo que ya se había escrito", async () => {
      const user = userEvent.setup();
      renderWithProviders(<RegisterPage />, { initialRoute: "/register?rol=residente" });

      await user.type(screen.getByLabelText("Nombres *"), "Juan");
      await user.click(screen.getByRole("button", { name: "Cambiar de rol" }));
      await user.click(screen.getByRole("button", { name: /¿Administras un conjunto\?/ }));
      await user.click(screen.getByRole("button", { name: "Cambiar de rol" }));
      await user.click(screen.getByRole("button", { name: /Residente/ }));

      expect(screen.getByLabelText("Nombres *")).toHaveValue("Juan");
      expect(screen.getByText("Ubicación de Residencia *")).toBeInTheDocument();
    });
  });
});
