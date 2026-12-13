import * as ImagePicker from "expo-image-picker";

import type { ArchivoParaSubir } from "@/api/subida";

// ¿Qué? Convierte lo que entrega el selector de imágenes en el archivo que espera `subirMultipart`.
// ¿Impacto? Si el selector no informa el tipo, se deduce de la extensión; si tampoco, queda vacío y la regla de
//           imágenes lo rechaza antes de enviar.
export function aArchivo(asset: ImagePicker.ImagePickerAsset): ArchivoParaSubir {
  const extension = asset.uri.split(".").pop()?.toLowerCase() ?? "";
  const deLaExtension =
    extension === "jpg" || extension === "jpeg"
      ? "image/jpeg"
      : extension === "png"
        ? "image/png"
        : extension === "webp"
          ? "image/webp"
          : "";
  return {
    uri: asset.uri,
    name: asset.fileName ?? `foto.${extension || "jpg"}`,
    type: asset.mimeType ?? deLaExtension,
    size: asset.fileSize,
  };
}

export type ResultadoDelSelector =
  { estado: "ok"; archivo: ArchivoParaSubir } | { estado: "sinPermiso" } | { estado: "cancelado" };

// ¿Qué? Abre la cámara o la galería y devuelve el archivo elegido, sin enviarlo.
// ¿Para qué? Lo comparten el cambio de foto de perfil (recorta en cuadrado) y las imágenes adjuntas (sin recortar).
// ¿Impacto? La cámara pide permiso la primera vez: si la persona lo niega devuelve `sinPermiso` y la pantalla le
//           explica cómo darlo. La galería no pide permiso para elegir una foto.
export async function elegirImagen(
  origen: "camara" | "galeria",
  cuadrada: boolean,
): Promise<ResultadoDelSelector> {
  if (origen === "camara") {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) return { estado: "sinPermiso" };
  }
  const opciones: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    allowsEditing: cuadrada,
    ...(cuadrada ? { aspect: [1, 1] as [number, number] } : {}),
    quality: 0.8,
  };
  const resultado =
    origen === "camara"
      ? await ImagePicker.launchCameraAsync(opciones)
      : await ImagePicker.launchImageLibraryAsync(opciones);
  if (resultado.canceled || !resultado.assets[0]) return { estado: "cancelado" };
  return { estado: "ok", archivo: aArchivo(resultado.assets[0]) };
}
