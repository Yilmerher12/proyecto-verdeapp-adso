import "@testing-library/react-native/matchers";

import { render, screen } from "@testing-library/react-native";

import Login from "@/app/login";
import { SesionProvider } from "@/auth/SesionProvider";
import i18n from "@/i18n";

// ¿Qué? Se cambia KeyboardAvoidingView por un View con un testID que deja ver las propiedades que recibe.
// ¿Para qué? Comprobar que el login usa el mismo ajuste del teclado que <Pantalla>, sin teclado real.
jest.mock("react-native/Libraries/Components/Keyboard/KeyboardAvoidingView", () => {
  const { View: Vista } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: (props: object) => <Vista testID="evitador-del-teclado" {...props} />,
  };
});

// ¿Qué? Prueba de que el login evita el teclado (issue #844).
// ¿Para qué? El login no usa <Pantalla> (es la única pantalla sin sesión con su propio ScrollView), así que no hereda
//           el ajuste: si se quita su <EvitarTeclado>, el teclado vuelve a tapar la contraseña.
// ¿Impacto? Solo comprueba la estructura. Que la contraseña quede sobre el teclado se ve en el teléfono.
describe("login y el teclado", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  it("deja el formulario dentro del ajuste del teclado, con «padding»", async () => {
    await render(
      <SesionProvider>
        <Login />
      </SesionProvider>,
    );

    const evitador = screen.getByTestId("evitador-del-teclado");
    expect(evitador.props.behavior).toBe("padding");
    expect(evitador).toContainElement(screen.getByLabelText("Contraseña"));
    expect(evitador).toContainElement(screen.getByRole("button", { name: "Iniciar Sesión" }));
  });
});
