import "@testing-library/react-native/matchers";

import { render, screen } from "@testing-library/react-native";

import { BotonDescargar } from "@/components/BotonDescargar";
import { Colors } from "@/constants/theme";
import i18n from "@/i18n";

// ¿Qué? Pruebas de la regla del botón de descarga: verde (principal) cuando descargar es la única acción de la pantalla y secundario cuando
//       la pantalla ya tiene otra acción principal.
// ¿Para qué? Una sola acción principal por pantalla (issue #862): Desempeño descarga en verde; si otra pantalla pasa `secundario`, el botón no debe
//           competir con su acción principal.
// ¿Impacto? Solo se mira el color del botón; la descarga en sí se prueba en `descargas.test.tsx`.
const propiedades = {
  etiqueta: "Descargar PDF",
  generando: "Generando PDF…",
  respaldoDeError: "No se pudo descargar",
  archivo: () => ({ ruta: "/x", nombre: "x.pdf", mimeType: "application/pdf", tituloDelMenu: "x" }),
};

beforeAll(async () => {
  await i18n.changeLanguage("es");
});

describe("BotonDescargar", () => {
  it("es verde (principal) por defecto", async () => {
    await render(<BotonDescargar {...propiedades} />);

    expect(screen.getByRole("button", { name: "Descargar PDF" })).toHaveStyle({
      backgroundColor: Colors.light.accent,
    });
  });

  it("es secundario cuando la pantalla ya tiene otra acción principal", async () => {
    await render(<BotonDescargar {...propiedades} secundario />);

    expect(screen.getByRole("button", { name: "Descargar PDF" })).toHaveStyle({
      backgroundColor: Colors.light.secundario,
    });
  });
});
