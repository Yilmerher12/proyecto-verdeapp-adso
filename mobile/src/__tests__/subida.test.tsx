import { act, renderHook, waitFor } from "@testing-library/react-native";
import { AxiosError } from "axios";

import {
  ErrorDeImagen,
  MAXIMO_DE_IMAGEN_EN_BYTES,
  mensajeDeSubida,
  problemaDeImagen,
  subirMultipart,
  textoDeProgreso,
  type ArchivoParaSubir,
} from "@/api/subida";
import { useSubida } from "@/hooks/use-subida";
import i18n from "@/i18n";
import { llamadas, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";

// ¿Qué? Pruebas de la subida de archivos: las reglas de las imágenes, el envío en multipart con progreso, los
//       mensajes de error y el hook que lleva el estado y permite reintentar.
// ¿Para qué? Auditorías, Soporte y el perfil suben fotos con esto: una foto mal validada gasta datos del Reciclador
//           en la calle, y un reintento que pide elegir otra vez las fotos hace perder el trabajo.
// ¿Impacto? El servidor se simula con el adaptador falso; el progreso lo dispara la propia prueba llamando a
//           `onUploadProgress`. El idioma se fija en español para leer los textos.
const FOTO: ArchivoParaSubir = {
  uri: "file:///foto1.jpg",
  name: "foto1.jpg",
  type: "image/jpeg",
  size: 1_000_000,
};

// ¿Qué? En las pruebas FormData es el de Node, que no entiende `{ uri, name, type }` como archivo (React Native sí):
//       por eso aquí solo se revisan los NOMBRES de los campos y su orden, no el contenido de cada archivo.
type Formulario = { keys: () => Iterable<string> };

function avance(loaded: number, total?: number) {
  return { loaded, total, bytes: loaded, lengthComputable: total !== undefined };
}

describe("reglas de las imágenes", () => {
  it.each(["image/jpeg", "image/png", "image/webp", "IMAGE/PNG"])("acepta %s", (type) => {
    expect(problemaDeImagen({ ...FOTO, type })).toBeNull();
  });

  it.each(["image/gif", "application/pdf", "text/plain"])("rechaza %s por su tipo", (type) => {
    expect(problemaDeImagen({ ...FOTO, type })).toBe("tipo");
  });

  it("rechaza una imagen de más de 5 MB y acepta una de exactamente 5 MB", () => {
    expect(problemaDeImagen({ ...FOTO, size: MAXIMO_DE_IMAGEN_EN_BYTES + 1 })).toBe("tamano");
    expect(problemaDeImagen({ ...FOTO, size: MAXIMO_DE_IMAGEN_EN_BYTES })).toBeNull();
  });

  it("si el selector no informa el tamaño, solo revisa el tipo", () => {
    expect(problemaDeImagen({ ...FOTO, size: undefined })).toBeNull();
  });
});

describe("subirMultipart", () => {
  beforeEach(() => {
    reiniciarLlamadas();
  });

  it("envía los campos y los archivos por POST en multipart, sin los campos vacíos", async () => {
    simular(() => ({ status: 201, data: { id: "a1" } }));

    const respuesta = await subirMultipart<{ id: string }>("/api/v1/auditorias-conjunto", {
      campos: { nivel_desempeno: "BUENO", descripcion: undefined, cantidad: 2 },
      archivos: [
        { campo: "evidencias", archivo: FOTO },
        { campo: "evidencias", archivo: { ...FOTO, uri: "file:///foto2.jpg", name: "foto2.jpg" } },
      ],
    });

    expect(respuesta).toEqual({ id: "a1" });
    const [llamada] = llamadas;
    expect(llamada.method).toBe("post");
    expect(llamada.url).toBe("/api/v1/auditorias-conjunto");
    expect(llamada.headers.get("Content-Type")).toContain("multipart/form-data");
    expect(llamada.timeout).toBe(60_000);
    expect(Array.from((llamada.data as Formulario).keys())).toEqual([
      "nivel_desempeno",
      "cantidad",
      "evidencias",
      "evidencias",
    ]);
  });

  it("informa el progreso de 0 a 100 y no pasa de 100", async () => {
    simular((config) => {
      config.onUploadProgress?.(avance(25, 100));
      config.onUploadProgress?.(avance(100, 100));
      config.onUploadProgress?.(avance(130, 100));
      config.onUploadProgress?.(avance(10));
      return { status: 200, data: {} };
    });
    const avances: number[] = [];

    await subirMultipart("/api/v1/algo", { alProgreso: (p) => avances.push(p) });

    expect(avances).toEqual([25, 100, 100]);
  });

  it("una imagen que no cumple las reglas falla antes de enviar nada", async () => {
    simular(() => ({ status: 200, data: {} }));

    await expect(
      subirMultipart("/api/v1/algo", {
        archivos: [{ campo: "evidencias", archivo: { ...FOTO, type: "image/gif" } }],
      }),
    ).rejects.toBeInstanceOf(ErrorDeImagen);

    expect(llamadas).toHaveLength(0);
  });
});

describe("mensajeDeSubida", () => {
  const t = i18n.t.bind(i18n);

  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  function errorHttp(status: number, data: unknown = {}) {
    return new AxiosError("falló", String(status), undefined, null, {
      status,
      data,
      statusText: "",
      headers: {},
      config: {} as never,
    });
  }

  it("cada problema tiene su texto", () => {
    expect(mensajeDeSubida(new ErrorDeImagen("tipo"), t)).toBe("La foto debe ser JPG, PNG o WEBP.");
    expect(mensajeDeSubida(new ErrorDeImagen("tamano"), t)).toBe("La foto no puede superar 5 MB.");
    expect(mensajeDeSubida(new AxiosError("x", "ECONNABORTED"), t)).toContain("tardando demasiado");
    expect(mensajeDeSubida(new AxiosError("x", "ERR_NETWORK"), t)).toContain("No se pudo conectar");
    expect(mensajeDeSubida(errorHttp(413), t)).toBe("La foto no puede superar 5 MB.");
    expect(mensajeDeSubida(errorHttp(429), t)).toContain("demasiadas peticiones");
    expect(mensajeDeSubida(errorHttp(400, { detail: "Ya enviaste la auditoría" }), t)).toBe(
      "Ya enviaste la auditoría",
    );
    expect(mensajeDeSubida(errorHttp(500), t)).toBe(
      "No se pudo completar la acción. Inténtalo de nuevo.",
    );
    expect(mensajeDeSubida(new Error("otra cosa"), t)).toBe(
      "No se pudo completar la acción. Inténtalo de nuevo.",
    );
  });
});

describe("textoDeProgreso", () => {
  it("sin porcentaje conocido dice «Subiendo…» y con porcentaje lo muestra", async () => {
    await i18n.changeLanguage("es");
    expect(textoDeProgreso(null, i18n.t)).toBe("Subiendo…");
    expect(textoDeProgreso(40, i18n.t)).toBe("Enviando… 40%");
  });
});

describe("useSubida", () => {
  it("si el servidor no manda el total, el progreso queda sin conocer (no «0 %»)", async () => {
    const { result } = await renderHook(() => useSubida<string>());
    expect(result.current.progreso).toBeNull();

    let terminar: (valor: string) => void = () => undefined;
    let promesa: Promise<string | undefined> = Promise.resolve(undefined);
    await act(async () => {
      promesa = result.current.enviar(
        () => new Promise<string>((resolver) => (terminar = resolver)),
      );
    });
    expect(result.current.subiendo).toBe(true);
    expect(result.current.progreso).toBeNull();

    await act(async () => {
      terminar("hecho");
      await promesa;
    });
    expect(result.current.progreso).toBe(100);

    await act(async () => result.current.reiniciar());
    expect(result.current.progreso).toBeNull();
  });

  it("pasa de inactivo a subiendo con progreso y termina en listo", async () => {
    const { result } = await renderHook(() => useSubida<string>());
    expect(result.current.estado).toBe("inactivo");

    let terminar: (valor: string) => void = () => undefined;
    let alProgreso: (p: number) => void = () => undefined;
    let promesa: Promise<string | undefined> = Promise.resolve(undefined);
    await act(async () => {
      promesa = result.current.enviar(
        (avance) =>
          new Promise<string>((resolver) => {
            alProgreso = avance;
            terminar = resolver;
          }),
      );
    });
    expect(result.current.subiendo).toBe(true);

    await act(async () => alProgreso(40));
    expect(result.current.progreso).toBe(40);

    await act(async () => {
      terminar("hecho");
      await promesa;
    });
    expect(result.current.estado).toBe("listo");
    expect(result.current.progreso).toBe(100);
    await expect(promesa).resolves.toBe("hecho");
  });

  it("si falla guarda el error y «reintentar» repite la misma acción", async () => {
    const accion = jest
      .fn<Promise<string>, [(p: number) => void]>()
      .mockRejectedValueOnce(new Error("sin red"))
      .mockResolvedValueOnce("ok");
    const { result } = await renderHook(() => useSubida<string>());

    await act(async () => {
      await result.current.enviar(accion);
    });
    expect(result.current.estado).toBe("error");
    expect(result.current.error).toBeInstanceOf(Error);

    await act(async () => {
      await result.current.reintentar();
    });
    await waitFor(() => expect(result.current.estado).toBe("listo"));
    expect(accion).toHaveBeenCalledTimes(2);
    expect(result.current.error).toBeNull();
  });

  it("mientras sube, un segundo envío no manda otra vez", async () => {
    let terminar: () => void = () => undefined;
    const accion = jest.fn(
      () =>
        new Promise<string>((resolver) => {
          terminar = () => resolver("ok");
        }),
    );
    const { result } = await renderHook(() => useSubida<string>());

    await act(async () => {
      void result.current.enviar(accion);
    });
    await act(async () => {
      await result.current.reintentar();
    });
    expect(accion).toHaveBeenCalledTimes(1);

    await act(async () => terminar());
  });
});
