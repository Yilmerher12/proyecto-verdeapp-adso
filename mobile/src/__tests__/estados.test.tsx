import "@testing-library/react-native/matchers";

import { act, render, screen, userEvent } from "@testing-library/react-native";
import { AxiosError, type InternalAxiosRequestConfig } from "axios";

import { api, registrarAlExpirarSesion } from "@/api/cliente";
import { marcarConexion } from "@/api/conexion";
import { tipoDeError } from "@/api/tipo-de-error";
import {
  EsqueletoLista,
  EstadoDeError,
  EstadoErrorServidor,
  EstadoVacio,
} from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import i18n from "@/i18n";
import { reiniciarLlamadas, simular, type Respuesta } from "@/test-utils/adaptador-falso";
import { borrarTokens } from "@/auth/tokens";

// ¿Qué? Pruebas de los estados comunes: la franja de «sin conexión» (cuándo aparece y cuándo se quita), la
//       clasificación de errores y los mensajes de vacío, error del servidor, sin permiso y cargando.
// ¿Para qué? Todas las pantallas dependen de estos estados; si se rompen, la persona ve una pantalla en blanco
//           o un error que no entiende.
// ¿Impacto? La conexión se reinicia en cada caso. El idioma se fija en español para leer los textos.
async function pedir(respuesta: Respuesta) {
  simular(() => respuesta);
  await api.get("/api/v1/algo").catch(() => undefined);
}

function errorHttp(status: number) {
  const config = {} as InternalAxiosRequestConfig;
  return new AxiosError("falló", String(status), config, null, {
    status,
    data: {},
    statusText: "",
    headers: {},
    config,
  });
}

describe("estados comunes", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(async () => {
    reiniciarLlamadas();
    registrarAlExpirarSesion(null);
    await borrarTokens();
    await act(async () => {
      marcarConexion(true);
    });
  });

  describe("franja de sin conexión", () => {
    it("no se ve cuando hay conexión", async () => {
      await render(<Pantalla>{null}</Pantalla>);

      expect(screen.queryByText("Sin conexión con el servidor")).toBeNull();
    });

    it("aparece cuando una petición no recibe respuesta y se quita cuando una vuelve a funcionar", async () => {
      await render(<Pantalla>{null}</Pantalla>);

      await act(async () => {
        await pedir("sin-conexion");
      });
      expect(await screen.findByText("Sin conexión con el servidor")).toBeOnTheScreen();

      await act(async () => {
        await pedir({ status: 200, data: {} });
      });
      expect(screen.queryByText("Sin conexión con el servidor")).toBeNull();
    });

    it("un error del servidor (500) la quita: el servidor sí contestó", async () => {
      await render(<Pantalla>{null}</Pantalla>);
      await act(async () => {
        await pedir("sin-conexion");
      });
      expect(await screen.findByText("Sin conexión con el servidor")).toBeOnTheScreen();

      await act(async () => {
        await pedir({ status: 500 });
      });

      expect(screen.queryByText("Sin conexión con el servidor")).toBeNull();
    });

    it("empuja el contenido: el contenido sigue en pantalla con la franja visible", async () => {
      await render(
        <Pantalla>
          <EstadoVacio titulo="Aún no hay avisos" mensaje="Cuando haya uno, lo verás aquí." />
        </Pantalla>,
      );

      await act(async () => {
        await pedir("sin-conexion");
      });

      expect(await screen.findByText("Sin conexión con el servidor")).toBeOnTheScreen();
      expect(screen.getByText("Aún no hay avisos")).toBeOnTheScreen();
    });
  });

  describe("tipoDeError", () => {
    it("clasifica sin respuesta, 403, 5xx y el resto", () => {
      expect(tipoDeError(new AxiosError("sin red", "ERR_NETWORK"))).toBe("sin-conexion");
      expect(tipoDeError(errorHttp(403))).toBe("sin-permiso");
      expect(tipoDeError(errorHttp(500))).toBe("servidor");
      expect(tipoDeError(errorHttp(503))).toBe("servidor");
      expect(tipoDeError(errorHttp(404))).toBe("otro");
      expect(tipoDeError(new Error("otra cosa"))).toBe("otro");
    });
  });

  describe("pantallas de estado", () => {
    it("el vacío muestra el título y el mensaje que le da la pantalla", async () => {
      await render(
        <EstadoVacio titulo="Aún no hay avisos" mensaje="Cuando haya uno, lo verás aquí." />,
      );

      expect(screen.getByText("Aún no hay avisos")).toBeOnTheScreen();
      expect(screen.getByText("Cuando haya uno, lo verás aquí.")).toBeOnTheScreen();
    });

    it("el error del servidor ofrece «Reintentar» y lo llama", async () => {
      const reintentar = jest.fn();
      await render(<EstadoErrorServidor alReintentar={reintentar} />);

      await userEvent.setup().press(screen.getByRole("button", { name: "Reintentar" }));

      expect(screen.getByText("El servidor falló")).toBeOnTheScreen();
      expect(reintentar).toHaveBeenCalledTimes(1);
    });

    it("EstadoDeError: un 500 muestra el error del servidor", async () => {
      await render(<EstadoDeError error={errorHttp(500)} alReintentar={jest.fn()} />);

      expect(screen.getByText("El servidor falló")).toBeOnTheScreen();
    });

    it("EstadoDeError: un 403 muestra «sin permiso» y no ofrece «Reintentar»", async () => {
      await render(<EstadoDeError error={errorHttp(403)} alReintentar={jest.fn()} />);

      expect(screen.getByText("No tienes acceso a esta pantalla")).toBeOnTheScreen();
      expect(screen.queryByRole("button", { name: "Reintentar" })).toBeNull();
    });

    it("EstadoDeError: sin respuesta o un 404 muestra «No se pudo cargar» con «Reintentar»", async () => {
      const reintentar = jest.fn();
      await render(
        <EstadoDeError
          error={new AxiosError("sin red", "ERR_NETWORK")}
          alReintentar={reintentar}
        />,
      );

      await userEvent.setup().press(screen.getByRole("button", { name: "Reintentar" }));

      expect(screen.getByText("No se pudo cargar")).toBeOnTheScreen();
      expect(reintentar).toHaveBeenCalledTimes(1);
    });

    it("cargando muestra la silueta con la cantidad de filas pedida", async () => {
      await render(<EsqueletoLista filas={3} />);

      const silueta = screen.getByRole("progressbar", { name: "Cargando..." });
      expect(silueta).toBeOnTheScreen();
      expect(silueta.children).toHaveLength(3);
    });

    it("la forma «tarjeta» dibuja una tarjeta por fila, con título y dos líneas dentro", async () => {
      await render(<EsqueletoLista filas={2} />);

      const silueta = screen.getByRole("progressbar", { name: "Cargando..." });
      expect(silueta.children).toHaveLength(2);
      expect(silueta.children[0]).toHaveStyle({ borderRadius: 16, backgroundColor: "#ffffff" });
      expect((silueta.children[0] as { children: unknown[] }).children).toHaveLength(3);
    });

    it("la forma «grafica» es una sola tarjeta con ocho barras, sin importar `filas`", async () => {
      await render(<EsqueletoLista forma="grafica" filas={5} />);

      const silueta = screen.getByRole("progressbar", { name: "Cargando..." });
      expect(silueta.children).toHaveLength(1);
      const barras = (silueta.children[0] as { children: { children: unknown[] }[] }).children[1];
      expect(barras.children).toHaveLength(8);
    });

    it("el vacío no lleva ningún botón", async () => {
      await render(<EstadoVacio titulo="Sin comunicados" mensaje="Todavía no hay ninguno." />);

      expect(screen.getByText("Sin comunicados")).toBeOnTheScreen();
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("la forma «fila» mide lo mismo que una fila de auditoría y no lleva margen propio (issue #843)", async () => {
      await render(<EsqueletoLista forma="fila" filas={2} />);

      const silueta = screen.getByRole("progressbar", { name: "Cargando..." });
      expect(silueta).toHaveStyle({ padding: 0, gap: 12 });
      expect(silueta.children[0]).toHaveStyle({ height: 44 });
    });
  });
});
