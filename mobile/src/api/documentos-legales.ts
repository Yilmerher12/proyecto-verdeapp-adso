import { Linking } from "react-native";

// ¿Qué? Dirección de la web de VerdeApp. Sale de EXPO_PUBLIC_WEB_URL; si no existe, se usa la web local de desarrollo (Vite).
// ¿Para qué? Los términos de uso y la política de privacidad viven SOLO en la web: la app los abre en el navegador del teléfono
//           y así no hay dos copias del texto legal que puedan quedar distintas.
// ¿Impacto? En un teléfono «localhost» es el propio teléfono: para probar hay que poner la IP del computador (igual que
//           EXPO_PUBLIC_API_URL), por ejemplo http://192.168.20.22:5173. Cuando la web sea pública, solo cambia esta variable.
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL ?? "http://localhost:5173").replace(
  /\/+$/,
  "",
);

// ¿Qué? Rutas de la web de cada documento (fe/src/App.tsx).
// ¿Para qué? Se abren con el navegador del teléfono (`Linking.openURL`) y no con el navegador interno de la app (`openBrowserAsync`):
//           el interno conserva su sesión y, al tocar el enlace por segunda vez, mostraba la página donde la persona había dejado
//           de navegar en vez de cargar la dirección pedida. `openURL` siempre pide la dirección exacta.
export type DocumentoLegal = "terminos-de-uso" | "privacidad";

export async function abrirDocumentoLegal(documento: DocumentoLegal): Promise<void> {
  await Linking.openURL(`${WEB_URL}/${documento}`);
}
