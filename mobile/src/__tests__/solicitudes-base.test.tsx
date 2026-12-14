import "@testing-library/react-native/matchers";

import { act, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { registrarAlExpirarSesion } from "@/api/cliente";
import { borrarTokens, guardarTokens } from "@/auth/tokens";
import i18n from "@/i18n";
import {
  actualizarSoporte,
  pedirDesvinculaciones,
  pedirSoporte,
  resolverDesvinculacion,
} from "@/solicitudes/api";
import { avisarCambioDeSolicitudes } from "@/solicitudes/estado";
import {
  cambiosDeEstado,
  parametrosDeSoporte,
  nombreDelAdministrador,
  type SolicitudDesvinculacion,
} from "@/solicitudes/reglas";
import { esRuta, llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { perfilDePrueba } from "@/test-utils/perfil";

// ¿Qué? Pruebas de la base de «Solicitudes»: los filtros que se mandan, qué cambios de estado se ofrecen, las llamadas al backend y el
//       número de pendientes sobre el botón de la barra.
// ¿Para qué? Un filtro mal armado muestra consultas que no son, una acción de estado que no corresponde da un error al enviar, y un
//           número de pendientes que no baja hace que el administrador siga buscando lo que ya resolvió.
// ¿Impacto? Las reglas y las llamadas se prueban sin pantalla; el número de la barra, abriendo la pantalla real con el backend simulado.
describe("reglas de Soporte", () => {
  it("«Pendientes» y «Todas» no mandan nada", () => {
    expect(parametrosDeSoporte("PENDIENTES", "TODAS")).toEqual({});
  });

  it("manda solo el estado y la prioridad elegidos", () => {
    expect(parametrosDeSoporte("RESUELTA", "ALTA")).toEqual({
      estado: "RESUELTA",
      prioridad: "ALTA",
    });
    expect(parametrosDeSoporte("NUEVA", "TODAS")).toEqual({ estado: "NUEVA" });
    expect(parametrosDeSoporte("PENDIENTES", "BAJA")).toEqual({ prioridad: "BAJA" });
  });

  it("ofrece los cambios de estado que corresponden a cada estado", () => {
    expect(cambiosDeEstado("NUEVA")).toEqual(["revision", "resolver"]);
    expect(cambiosDeEstado("EN_REVISION")).toEqual(["resolver"]);
    expect(cambiosDeEstado("RESUELTA")).toEqual(["reabrir"]);
  });

  it("junta nombre y apellidos de quien pide dejar el conjunto", () => {
    expect(
      nombreDelAdministrador({
        nombre_administrador: "Ana",
        apellidos_administrador: "Pérez",
      } as SolicitudDesvinculacion),
    ).toBe("Ana Pérez");
  });
});

describe("llamadas de Solicitudes", () => {
  beforeEach(() => {
    reiniciarLlamadas();
    simular(() => ({ status: 200, data: { items: [], total: 0 } }));
  });

  it("pide un bloque de soporte con sus filtros y la paginación", async () => {
    await pedirSoporte("NUEVA", "ALTA")(20, 40);

    expect(llamadas[0].url).toBe("/api/v1/novedades-enviadas/soporte");
    expect(llamadas[0].params).toEqual({
      estado: "NUEVA",
      prioridad: "ALTA",
      limit: 20,
      offset: 40,
    });
  });

  it("actualiza una consulta con solo lo que cambió", async () => {
    await actualizarSoporte("s-1", { prioridad: "BAJA" });
    await actualizarSoporte("s-1", { respuesta: "Listo" });

    expect(llamadas[0].method).toBe("patch");
    expect(llamadas[0].url).toBe("/api/v1/novedades-enviadas/soporte/s-1");
    expect(JSON.parse(llamadas[0].data)).toEqual({ prioridad: "BAJA" });
    expect(JSON.parse(llamadas[1].data)).toEqual({ respuesta: "Listo" });
  });

  it("pide las desvinculaciones pendientes", async () => {
    simular(() => ({ status: 200, data: [{ id: "d-1" }] }));

    expect(await pedirDesvinculaciones()).toHaveLength(1);
    expect(llamadas[0].url).toBe("/api/v1/admin-conjunto/solicitudes-desvinculacion");
  });

  it("aprobar no manda motivo; rechazar manda el motivo sin espacios", async () => {
    simular(() => ({ status: 200, data: {} }));

    await resolverDesvinculacion("d-1", true, "ignorado");
    await resolverDesvinculacion("d-2", false, "  Sin acuerdo ");

    expect(llamadas[0].url).toBe("/api/v1/admin-conjunto/solicitudes-desvinculacion/d-1/resolver");
    expect(JSON.parse(llamadas[0].data)).toEqual({ aprobar: true, motivo_rechazo: null });
    expect(JSON.parse(llamadas[1].data)).toEqual({ aprobar: false, motivo_rechazo: "Sin acuerdo" });
  });
});

describe("número de pendientes sobre «Solicitudes»", () => {
  let soporte = 0;
  let desvinculaciones = 0;
  let falla = false;

  async function abrir() {
    await guardarTokens({ access_token: "acceso-1", refresh_token: "renovacion-1" });
    simular((config) => {
      if (esRuta(config, "novedades-enviadas/soporte")) {
        return falla ? { status: 500 } : { status: 200, data: { items: [], total: soporte } };
      }
      if (esRuta(config, "solicitudes-desvinculacion")) {
        return {
          status: 200,
          data: Array.from({ length: desvinculaciones }, (_, i) => ({ id: i })),
        };
      }
      if (esRuta(config, "geography/localidades")) return { status: 200, data: [] };
      if (esRuta(config, "admin/")) return { status: 200, data: { items: [], total: 0 } };
      if (esRuta(config, "no-leidas-count")) return { status: 200, data: { count: 0 } };
      return { status: 200, data: perfilDePrueba({ role_id: 1 }) };
    });
    await renderRouter("./src/app", { initialUrl: "/admin-sistema" });
  }

  beforeEach(async () => {
    await i18n.changeLanguage("es");
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    soporte = 0;
    desvinculaciones = 0;
    falla = false;
  });

  it("suma soporte y desvinculaciones sobre el botón", async () => {
    soporte = 3;
    desvinculaciones = 2;
    await abrir();

    expect(await screen.findByText("5")).toBeOnTheScreen();
  });

  it("con cero pendientes no dibuja ningún número", async () => {
    await abrir();
    await screen.findByRole("tab", { name: /^Residentes/ });

    await waitFor(() =>
      expect(llamadas.some((c) => esRuta(c, "novedades-enviadas/soporte"))).toBe(true),
    );
    expect(screen.queryByText("0")).not.toBeOnTheScreen();
  });

  it("baja cuando se avisa que una solicitud cambió", async () => {
    soporte = 3;
    await abrir();
    expect(await screen.findByText("3")).toBeOnTheScreen();

    soporte = 2;
    await act(async () => avisarCambioDeSolicitudes());

    expect(await screen.findByText("2")).toBeOnTheScreen();
    expect(screen.queryByText("3")).not.toBeOnTheScreen();
  });

  it("si falla al actualizar conserva el último número bueno", async () => {
    soporte = 4;
    await abrir();
    expect(await screen.findByText("4")).toBeOnTheScreen();

    falla = true;
    await act(async () => avisarCambioDeSolicitudes());

    await waitFor(() => expect(screen.getByText("4")).toBeOnTheScreen());
  });
});
