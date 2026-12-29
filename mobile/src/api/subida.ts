import { isAxiosError } from "axios";
import type { TFunction } from "i18next";

import { api } from "@/api/cliente";

// ¿Qué? Envío de archivos al backend en `multipart/form-data`, con el progreso, y las reglas de las imágenes.
// ¿Para qué? Las auditorías del Reciclador (hasta 3 fotos), Soporte técnico, el perfil y el contenido de los
//           administradores suben fotos. Se construye una sola vez aquí; cada pantalla solo elige la foto
//           (cámara o galería, con expo-image-picker) y llama a esta función.
// ¿Impacto? Las reglas son las de la web (fe/src/components/ui/ImagenAdjuntaField.tsx): JPG, PNG o WEBP, máximo
//           5 MB cada una. El backend las vuelve a revisar: esto solo evita gastar datos móviles en un archivo que
//           iba a ser rechazado.
export const TIPOS_DE_IMAGEN = ["image/jpeg", "image/png", "image/webp"];
export const MAXIMO_DE_IMAGEN_EN_BYTES = 5 * 1024 * 1024;

// ¿Qué? Un archivo elegido en el teléfono (lo que entrega expo-image-picker en cada `asset`).
export type ArchivoParaSubir = {
  uri: string;
  name: string;
  type: string;
  // Tamaño en bytes; el selector de imágenes lo informa como `fileSize`.
  size?: number;
};

export type ProblemaDeImagen = "tipo" | "tamano";

// ¿Qué? Revisa una imagen antes de enviarla. Devuelve null si está bien.
// ¿Impacto? Si el selector no informa el tamaño, solo se revisa el tipo: el backend decide por el tamaño real.
export function problemaDeImagen(archivo: ArchivoParaSubir): ProblemaDeImagen | null {
  if (!TIPOS_DE_IMAGEN.includes(archivo.type.toLowerCase())) return "tipo";
  if (archivo.size !== undefined && archivo.size > MAXIMO_DE_IMAGEN_EN_BYTES) return "tamano";
  return null;
}

export type OpcionesDeSubida = {
  // Campos de texto del formulario (se envían como texto; los undefined se omiten).
  campos?: Record<string, string | number | boolean | undefined | string[]>;
  // Archivos: `campo` es el nombre que espera el endpoint (por ejemplo "evidencias"); se puede repetir.
  archivos?: { campo: string; archivo: ArchivoParaSubir }[];
  // Recibe un número de 0 a 100 mientras sube.
  alProgreso?: (porcentaje: number) => void;
};

// ¿Qué? Tiempo máximo de una subida. El cliente normal espera 10 segundos, poco para varias fotos con datos móviles.
const TIEMPO_MAXIMO_DE_SUBIDA_MS = 60_000;

// ¿Qué? Envía un formulario con archivos por POST y devuelve lo que responda el backend.
// ¿Impacto? No se pone el tipo de contenido a mano con su «boundary»: en React Native el formulario con archivos lo
//           arma el propio sistema. Una imagen que no cumple las reglas lanza un error ANTES de enviar nada.
export async function subirMultipart<T>(ruta: string, opciones: OpcionesDeSubida): Promise<T> {
  const { campos = {}, archivos = [], alProgreso } = opciones;

  for (const { archivo } of archivos) {
    const problema = problemaDeImagen(archivo);
    if (problema) throw new ErrorDeImagen(problema);
  }

  const formulario = new FormData();
  for (const [nombre, valor] of Object.entries(campos)) {
    if (valor === undefined) continue;
    // Una lista va como varios campos con el mismo nombre.
    for (const v of Array.isArray(valor) ? valor : [valor]) formulario.append(nombre, String(v));
  }
  for (const { campo, archivo } of archivos) {
    // React Native entiende un objeto { uri, name, type } como un archivo; TypeScript no lo sabe.
    formulario.append(campo, { uri: archivo.uri, name: archivo.name, type: archivo.type } as never);
  }

  const { data } = await api.post<T>(ruta, formulario, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: TIEMPO_MAXIMO_DE_SUBIDA_MS,
    onUploadProgress: (evento) => {
      if (alProgreso && evento.total) {
        alProgreso(Math.min(100, Math.round((evento.loaded / evento.total) * 100)));
      }
    },
  });
  return data;
}

// ¿Qué? Error de una imagen que no se envió porque no cumple las reglas.
export class ErrorDeImagen extends Error {
  constructor(readonly problema: ProblemaDeImagen) {
    super(problema);
  }
}

// ¿Qué? Convierte el error de una subida en el texto que se le muestra a la persona.
// ¿Impacto? Los mensajes que escribe el backend en `detail` llegan siempre en español, aunque el teléfono esté en
//           inglés. Los demás salen del idioma de la app.
// ¿Qué? El texto del avance de una subida: «Enviando… 40%» cuando se conoce el porcentaje, y «Subiendo…» cuando no.
// ¿Para qué? A veces el servidor no informa el tamaño total y el porcentaje no se puede calcular: antes la pantalla se quedaba en
//           «Enviando… 0%» aunque la imagen sí se estuviera subiendo (issue #827). Un número que no se sabe no se muestra.
// ¿Impacto? `null` significa «no se conoce»; las tres pantallas que muestran el avance usan esta misma función.
export function textoDeProgreso(progreso: number | null, t: TFunction): string {
  return progreso === null ? t("subida.subiendo") : t("subida.enviando", { porcentaje: progreso });
}

export function mensajeDeSubida(error: unknown, t: TFunction): string {
  if (error instanceof ErrorDeImagen) {
    return error.problema === "tipo" ? t("subida.tipoNoPermitido") : t("subida.muyPesada");
  }
  if (!isAxiosError(error)) return t("common.actionError");
  if (error.code === "ECONNABORTED") return t("subida.tardando");
  if (!error.response) return t("serverError.message");

  const { status, data } = error.response;
  if (status === 413) return t("subida.muyPesada");
  if (status === 429) return t("common.tooManyRequests");
  return typeof data?.detail === "string" ? data.detail : t("common.actionError");
}
