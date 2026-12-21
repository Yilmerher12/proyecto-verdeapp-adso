import { render } from "@testing-library/react-native";
import { useColorScheme } from "react-native";

import { IconoNivel } from "@/components/IconoNivel";
import { NIVELES } from "@/desempeno/niveles";

// ¿Qué? Pruebas de la carita de nivel de auditoría (Bueno, Regular y Malo).
// ¿Para qué? Si dos niveles terminan con la misma carita, el color vuelve a ser la única señal (issue #859).
// ¿Impacto? Es decorativa: el nombre del nivel siempre va escrito al lado, así que el lector de pantalla la esconde.
const modo = jest.mocked(useColorScheme);

describe("IconoNivel", () => {
  it("cada nivel tiene su carita y su color, no solo el color", () => {
    expect(NIVELES.BUENA.cara).toBe("sonrisa");
    expect(NIVELES.REGULAR.cara).toBe("neutra");
    expect(NIVELES.DEFICIENTE.cara).toBe("triste");
  });

  it("se dibuja para los tres niveles y no se anuncia al lector de pantalla", async () => {
    modo.mockReturnValue("light");
    const { toJSON } = await render(
      <>
        <IconoNivel nivel="BUENA" />
        <IconoNivel nivel="REGULAR" variante="linea" />
        <IconoNivel nivel="DEFICIENTE" />
      </>,
    );

    expect(JSON.stringify(toJSON())).toContain("no-hide-descendants");
  });
});
