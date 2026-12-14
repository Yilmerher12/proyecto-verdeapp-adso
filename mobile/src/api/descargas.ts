import { isAxiosError } from "axios";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import { api } from "@/api/cliente";

// ¿Qué? Pide un archivo al backend (un PDF o un CSV), lo guarda en la carpeta temporal del teléfono y abre el menú de compartir
//       para que la persona elija qué hacer con él (guardarlo en Archivos, mandarlo por WhatsApp o por correo...).
// ¿Para qué? Es `descargarArchivo` de la web, pero en el teléfono no existe «una descarga»: sin carpeta de descargas, lo normal
//           es el menú de compartir. Lo usan «Descargar PDF» de Desempeño y las descargas de la Agenda (issue #798).
// ¿Impacto? La petición pasa por el mismo cliente (`api`): lleva el token de sesión y, si venció, se renueva sola. El archivo vive en
//           `Paths.cache` y el sistema puede borrarlo cuando necesite espacio. Si el backend rechaza (por ejemplo 422 «no hay
//           auditorías en el período»), se lanza un `Error` con ese motivo: como la respuesta se pide en bytes, el JSON del error
//           llega como bytes y se lee a mano.
export type ArchivoADescargar = {
  ruta: string;
  params?: Record<string, unknown>;
  nombre: string;
  mimeType: string;
  tituloDelMenu?: string;
};

// ¿Qué? Falla cuando el teléfono no tiene menú de compartir (por ejemplo un emulador sin aplicaciones).
export class SinMenuDeCompartir extends Error {}

// ¿Qué? Falla cuando el backend rechaza la descarga con un motivo escrito para la persona; `message` es ese motivo.
export class DescargaRechazada extends Error {}

// ¿Qué? Saca el motivo (`detail`) de un error cuyo cuerpo llegó en bytes; devuelve null si no era un JSON con motivo.
function motivoDelCuerpo(cuerpo: unknown): string | null {
  if (Object.prototype.toString.call(cuerpo) !== "[object ArrayBuffer]") return null;
  try {
    const detalle = JSON.parse(new TextDecoder().decode(cuerpo as ArrayBuffer)).detail;
    return typeof detalle === "string" ? detalle : null;
  } catch {
    return null;
  }
}

export async function descargarYCompartir({
  ruta,
  params,
  nombre,
  mimeType,
  tituloDelMenu,
}: ArchivoADescargar): Promise<void> {
  let bytes: ArrayBuffer;
  try {
    const { data } = await api.get<ArrayBuffer>(ruta, { params, responseType: "arraybuffer" });
    bytes = data;
  } catch (error) {
    const motivo = isAxiosError(error) ? motivoDelCuerpo(error.response?.data) : null;
    if (motivo) throw new DescargaRechazada(motivo);
    throw error;
  }

  if (!(await Sharing.isAvailableAsync())) throw new SinMenuDeCompartir(nombre);
  const archivo = new File(Paths.cache, nombre);
  archivo.create({ overwrite: true });
  await archivo.write(bytes);
  await Sharing.shareAsync(archivo.uri, { mimeType, dialogTitle: tituloDelMenu });
}

// ¿Qué? Vuelve un nombre («Altos de Usaquén #2») apto para un archivo: sin tildes, en minúsculas y con guiones («altos-de-usaquen-2»).
// ¿Para qué? Los nombres de archivo del PDF de desempeño y del historial de la Agenda llevan el del conjunto; un espacio o una tilde se
//           ven mal en WhatsApp y en Archivos. Sin letras ni números devuelve «conjunto».
export function slugDeNombre(nombre: string): string {
  return (
    nombre
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "conjunto"
  );
}

// ¿Qué? El nombre del PDF de desempeño: `desempeno-torres-del-sol-8semanas-2026-12-13.pdf`.
// ¿Para qué? Es `nombreArchivoDesempeno` de la web: sin tildes ni espacios, con el período y la fecha, para reconocerlo en Archivos.
export function nombreArchivoDesempeno(
  nombreConjunto: string,
  semanas: number,
  hoy: Date = new Date(),
): string {
  return `desempeno-${slugDeNombre(nombreConjunto)}-${semanas}semanas-${hoy.toISOString().slice(0, 10)}.pdf`;
}
