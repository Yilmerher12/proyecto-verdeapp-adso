import * as WebBrowser from "expo-web-browser";

import { urlDeArchivo } from "@/api/archivos";

// ¿Qué? Abre un archivo subido (el adjunto de un comunicado o de una novedad) con el visor del teléfono.
// ¿Para qué? Es el «Ver adjunto» de la web: ahí se abre en una pestaña nueva; en el teléfono se abre en el navegador interno
//           de la app (`expo-web-browser`, que ya viene instalado), sin sacar a la persona de VerdeApp.
// ¿Impacto? La dirección SIEMPRE pasa por `urlDeArchivo()`: una ruta que no sea de `/uploads/` ni `https://` (o que lleve `..`)
//           no se abre y devuelve false. Quien llama decide si mostrar el botón con `urlDeArchivo(ruta) !== null`.
export async function abrirArchivo(ruta: string | null | undefined): Promise<boolean> {
  const url = urlDeArchivo(ruta);
  if (!url) return false;
  await WebBrowser.openBrowserAsync(url);
  return true;
}
