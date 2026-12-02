import axios from "axios";
import { API_BASE_URL } from "@/api/axios";
import type { components } from "@/types/esquemaApi";

// ¿Qué? Cliente HTTP para el endpoint genérico de subida de imágenes
//       adjuntas (comunicados/novedades) — POST /api/v1/uploads/adjunto.
const API_BASE = `${API_BASE_URL}/api/v1/uploads`;

/**
 * ¿Qué? Sube un archivo (imagen, o también PDF/Word/Excel si se pide) y
 *       devuelve la URL pública ya servida por el backend
 *       (/uploads/adjuntos/...).
 * ¿Para qué? Reemplaza el link externo que antes había que escribir a
 *           mano en comunicados/novedades/contenido educativo — la URL
 *           que devuelve esta función se guarda tal cual en el campo
 *           url_adjunto/url_guia. `permitirDocumentos` es false por
 *           defecto: solo la guía de apoyo del contenido educativo y los
 *           adjuntos de comunicados lo necesitan en true — novedades
 *           sigue aceptando solo imagen.
 */
export async function subirAdjunto(
  archivo: File,
  opciones?: { permitirDocumentos?: boolean; onProgress?: (porcentaje: number) => void },
): Promise<string> {
  const formData = new FormData();
  formData.append("archivo", archivo);
  const url = opciones?.permitirDocumentos
    ? `${API_BASE}/adjunto?permitir_documentos=true`
    : `${API_BASE}/adjunto`;
  // ¿Qué? `onProgress` recibe el porcentaje real de la subida (0 a 100).
  // ¿Para qué? Issue #458: la barra de progreso de las subidas. Sin esto solo
  //           se veía un círculo girando, igual con una subida que avanza que
  //           con una que se colgó.
  // ¿Impacto? Es opcional: quien no lo pasa sigue funcionando igual.
  const response = await axios.post<components["schemas"]["AdjuntoSubidoResponse"]>(url, formData, {
    onUploadProgress: (evento) => {
      if (!opciones?.onProgress || !evento.total) return;
      opciones.onProgress(Math.round((evento.loaded / evento.total) * 100));
    },
  });
  return response.data.url;
}
