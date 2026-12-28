import "@testing-library/react-native/matchers";

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { categoriaRepetida, textoPlano } from "@/admin-sistema/contenido";
import { rangoDeMes, sumarMeses } from "@/admin-sistema/periodo";
import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? «Contenido» y «Calificaciones» del Administrador del Sistema (issue #959).
// ¿Impacto? Una categoría en uso que se pueda eliminar, o un filtro que no llegue al backend, dan información equivocada.
const categoria = (id: string, nombre: string, total: number) => ({
  id_categoria: id,
  nombre,
  frase: "Una frase",
  url_portada: null,
  orden: 1,
  auditable: true,
  nombre_corto: null,
  total_modulos: total,
  puede_eliminarse: total === 0,
});
const modulo = {
  id_contenido: "m-1",
  id_categoria: "c-1",
  modulo_categoria: "Separación",
  titulo_tema: "Código de colores",
  cuerpo_texto: "**Blanco** y negro.",
  fecha_publicacion: "2026-12-01",
  orden: 1,
};
const calificacion = {
  id_auditoria: "a-1",
  nombre_conjunto: "Torres del Sol",
  id_categoria: "c-1",
  tema_educativo: "Separación",
  nivel_desempeno: "DEFICIENTE",
  descripcion: "Bolsas mezcladas",
  nombre_reciclador: "Carlos",
  created_at: new Date().toISOString(),
  ruta_evidencia: null,
  ruta_evidencia_2: null,
  ruta_evidencia_3: null,
};

async function abrir(ruta: string) {
  await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
  simular((config) => {
    if (esRuta(config, "categorias-educativas")) {
      return {
        status: config.method === "get" ? 200 : 201,
        data: [categoria("c-1", "Separación", 1), categoria("c-2", "Puntos limpios", 0)],
      };
    }
    if (esRuta(config, "contenido-educativo")) return { status: 200, data: [modulo] };
    if (esRuta(config, "auditorias-conjunto/admin")) {
      return {
        status: 200,
        data: {
          items: [calificacion],
          total: 1,
          conteos: { BUENA: 0, REGULAR: 0, DEFICIENTE: 1 },
        },
      };
    }
    if (esRuta(config, "geography/")) return { status: 200, data: [] };
    if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
    if (esRuta(config, "solicitudes-desvinculacion")) return { status: 200, data: [] };
    if (esRuta(config, "novedades-enviadas") || esRuta(config, "admin/")) {
      return { status: 200, data: { items: [], total: 0 } };
    }
    return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
  });
  await renderRouter("./src/app", { initialUrl: ruta });
  return userEvent.setup();
}

beforeEach(async () => {
  await i18n.changeLanguage("es");
  reiniciarLlamadas();
  registrarAlExpirarSesion(null);
  await borrarTokens();
});

describe("Contenido", () => {
  it("las categorías entran plegadas, se abre una y se lee su módulo", async () => {
    const user = await abrir("/admin-sistema/contenido");
    const titular = await screen.findByText("Separación");
    expect(screen.queryByText("Código de colores")).toBeNull();

    await user.press(titular);
    await user.press(await screen.findByText("Código de colores"));

    expect(await screen.findByText("Blanco y negro.")).toBeOnTheScreen();
  });

  it("no deja eliminar una categoría en uso", async () => {
    const user = await abrir("/admin-sistema/contenido");
    await user.press(
      await screen.findByRole("button", { name: "Acciones de la categoría Separación" }),
    );

    expect(
      await screen.findByRole("button", {
        name: "No se puede eliminar: tiene módulos o auditorías",
      }),
    ).toBeDisabled();
  });

  it("crea una categoría con nombre y frase", async () => {
    const user = await abrir("/admin-sistema/contenido");
    await user.press(await screen.findByRole("button", { name: "+ Nueva categoría" }));
    await user.type(await screen.findByLabelText("Nombre"), "Compostaje");
    await user.type(screen.getByLabelText("Frase"), "Abono");

    await user.press(screen.getByRole("button", { name: "Crear categoría" }));

    await waitFor(() =>
      expect(llamadas.some((c) => c.method === "post" && esRuta(c, "categorias-educativas"))).toBe(
        true,
      ),
    );
  });
});

describe("Calificaciones", () => {
  it("la pestaña «Calificaciones» de Contenido lista las del periodo", async () => {
    const user = await abrir("/admin-sistema/contenido");
    await screen.findByText("Separación");

    await user.press(screen.getByText("Calificaciones"));

    expect(await screen.findByText("Torres del Sol")).toBeOnTheScreen();
  });

  it("el nivel elegido llega al backend", async () => {
    const user = await abrir("/admin-sistema/contenido");
    await user.press(await screen.findByText("Calificaciones"));
    await user.press(await screen.findByRole("button", { name: "Malo 1" }));

    await waitFor(() => expect(llamadas.some((c) => c.params?.nivel === "DEFICIENTE")).toBe(true));
  });
});

describe("Reglas", () => {
  it("nombre repetido sin mirar tildes ni mayúsculas, texto sin marcas y meses", () => {
    expect(categoriaRepetida("separacion ", ["Separación"])).toBe("Separación");
    expect(textoPlano("## Título\n\n![x](/uploads/a.png)\n[aquí](/x)")).toBe("Título\n\naquí");
    expect(sumarMeses("2026-12", 1)).toBe("2027-01");
    expect(rangoDeMes("2026-02")).toEqual({ desde: "2026-02-01", hasta: "2026-02-28" });
  });
});
