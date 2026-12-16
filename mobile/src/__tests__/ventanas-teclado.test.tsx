import "@testing-library/react-native/matchers";

import { render, screen, userEvent } from "@testing-library/react-native";
import { TextInput } from "react-native";

import { ConfirmarSolicitud } from "@/components/ConfirmarSolicitud";
import { ConfirmarCuenta } from "@/components/ConfirmarCuenta";
import { DesvinculacionConjuntoAdmin } from "@/components/DesvinculacionConjuntoAdmin";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import i18n from "@/i18n";

// ¿Qué? Se cambia KeyboardAvoidingView por un View con un testID que deja ver las propiedades que recibe.
// ¿Para qué? Comprobar, sin teclado real, que cada ventana emergente con campo de texto usa el ajuste del teclado.
jest.mock("react-native/Libraries/Components/Keyboard/KeyboardAvoidingView", () => {
  const { View: Vista } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: (props: object) => <Vista testID="evitador-del-teclado" {...props} />,
  };
});

// ¿Qué? Pruebas de que las ventanas emergentes con campo de texto evitan el teclado (issue #844).
// ¿Para qué? Una ventana emergente (Modal) se dibuja en una capa propia, fuera de <Pantalla>: no hereda el ajuste del
//           teclado y tiene que llevar el suyo. Antes dos de ellas solo lo hacían en iPhone.
// ¿Impacto? Solo comprueba la estructura. Que el campo quede sobre el teclado se ve en el teléfono.
describe("ventanas emergentes y el teclado", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  it("la ventana de suspender una cuenta deja el campo «motivo» dentro del ajuste del teclado", async () => {
    await render(
      <ConfirmarCuenta
        accion="desactivar"
        alCancelar={jest.fn()}
        alConfirmar={jest.fn()}
        correo="a@b.co"
        enviando={false}
        error={null}
      />,
    );

    const evitador = screen.getByTestId("evitador-del-teclado");
    expect(evitador.props.behavior).toBe("padding");
    expect(evitador).toContainElement(screen.getByLabelText(/Motivo/));
  });

  it("la ventana de dejar de administrar un conjunto lo usa también en Android", async () => {
    await render(
      <DesvinculacionConjuntoAdmin
        alEnviada={jest.fn()}
        idConjunto="c-a"
        tieneSolicitudPendiente={false}
      />,
    );
    await userEvent
      .setup()
      .press(screen.getByRole("button", { name: "Dejar de administrar este conjunto" }));

    const evitador = await screen.findByTestId("evitador-del-teclado");
    expect(evitador.props.behavior).toBe("padding");
    expect(evitador).toContainElement(screen.getByLabelText("Motivo (opcional)"));
  });

  it("la ventana de «Solicitudes» deja su campo opcional dentro del ajuste del teclado", async () => {
    await render(
      <ConfirmarSolicitud
        alCancelar={jest.fn()}
        alConfirmar={jest.fn()}
        enviando={false}
        error={null}
        textoConfirmar="Rechazar"
        titulo="Rechazar solicitud"
        visible
      >
        <TextInput accessibilityLabel="Motivo del rechazo" />
      </ConfirmarSolicitud>,
    );

    const evitador = screen.getByTestId("evitador-del-teclado");
    expect(evitador.props.behavior).toBe("padding");
    expect(evitador).toContainElement(screen.getByLabelText("Motivo del rechazo"));
  });

  it("el selector de conjunto con buscador usa «padding» en Android y en iPhone", async () => {
    const conjuntos = Array.from({ length: 7 }, (_, i) => ({
      id: `c${i}`,
      nombre: `Conjunto ${i}`,
    }));
    await render(
      <SelectorConjunto
        activo="c0"
        conjuntos={conjuntos}
        etiqueta="Conjunto"
        onCambiar={jest.fn()}
      />,
    );
    await userEvent.setup().press(screen.getByRole("button", { name: "Conjunto: Conjunto 0" }));

    expect((await screen.findByTestId("evitador-del-teclado")).props.behavior).toBe("padding");
  });
});
