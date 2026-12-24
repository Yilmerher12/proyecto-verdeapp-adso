import "@testing-library/react-native/matchers";

import { render, screen } from "@testing-library/react-native";

import { ConfirmarAuditoria } from "@/components/ConfirmarAuditoria";
import { ConfirmarCuenta } from "@/components/ConfirmarCuenta";
import { ConfirmarSolicitud } from "@/components/ConfirmarSolicitud";
import { Colors } from "@/constants/theme";
import i18n from "@/i18n";

// ¿Qué? Pruebas de que las ventanas de confirmación usan el botón estándar (`Boton`) con sus variantes (issue #845).
// ¿Para qué? Antes cada ventana armaba sus botones a mano, con colores distintos entre sí: la acción peligrosa en rosado, la
//           principal en verde o ámbar. Ahora la acción que quita es roja, la principal es verde y «Cancelar» es secundario. Desactivar una cuenta confirma en rojo porque sale de
//           un botón gris y quita el acceso (issue #891).
// ¿Impacto? Se comprueba el color de fondo del botón (el del tema claro) y que, mientras se envía, el botón queda apagado y
//           ocupado, sin cambiar qué hace cada botón.
const claro = Colors.light;

describe("botones de las ventanas de confirmación", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  it("desactivar una cuenta confirma con el botón de peligro y «Cancelar» con el secundario", async () => {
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

    expect(screen.getByRole("button", { name: "Desactivar" })).toHaveStyle({
      backgroundColor: claro.peligro,
    });
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveStyle({
      backgroundColor: claro.secundario,
    });
  });

  it("reactivar una cuenta usa el botón principal", async () => {
    await render(
      <ConfirmarCuenta
        accion="activar"
        alCancelar={jest.fn()}
        alConfirmar={jest.fn()}
        correo="a@b.co"
        enviando={false}
        error={null}
      />,
    );

    expect(screen.getByRole("button", { name: "Activar" })).toHaveStyle({
      backgroundColor: claro.accent,
    });
  });

  it("la ventana de «Solicitudes» usa peligro solo si la acción es peligrosa", async () => {
    await render(
      <ConfirmarSolicitud
        alCancelar={jest.fn()}
        alConfirmar={jest.fn()}
        enviando={false}
        error={null}
        peligro
        textoConfirmar="Rechazar"
        titulo="Rechazar solicitud"
        visible
      />,
    );

    expect(screen.getByRole("button", { name: "Rechazar" })).toHaveStyle({
      backgroundColor: claro.peligro,
    });
  });

  it("mientras se envía, los dos botones quedan apagados y el principal ocupado", async () => {
    await render(
      <ConfirmarAuditoria
        alCancelar={jest.fn()}
        alConfirmar={jest.fn()}
        datos={{ tema: "Plásticos", nivel: "Bueno", conjunto: "Torres" }}
        enviando
        progreso={null}
        error={null}
      />,
    );

    const botones = screen.getAllByRole("button");
    expect(botones).toHaveLength(2);
    expect(botones[0]).toBeDisabled();
    expect(botones[1]).toBeDisabled();
    expect(botones[1]).toBeBusy();
  });
});
