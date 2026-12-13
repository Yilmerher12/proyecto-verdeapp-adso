import * as SecureStore from "expo-secure-store";
import { Appearance } from "react-native";

import i18n from "@/i18n";
import { IDIOMAS, type Idioma } from "@/i18n/idioma";

// ¿Qué? El idioma y el tema (claro, oscuro o automático) que la persona eligió en «Cuenta», guardados en el
//       teléfono.
// ¿Para qué? Que la elección se conserve al cerrar y abrir la app. Sin elección guardada, la app sigue al
//           teléfono: su idioma (idiomaDelTelefono) y su modo claro u oscuro.
// ¿Impacto? "automatico" es el valor por defecto del tema. El tema se aplica con Appearance.setColorScheme,
//           así que useTheme() y la barra de estado lo respetan sin tocar ninguna pantalla. Se guarda en
//           expo-secure-store porque ya está instalado (no se agrega otra librería de almacenamiento); en la web
//           ese almacén no existe y las funciones no hacen nada. Las preferencias son del teléfono, no de la
//           cuenta: no se borran al cerrar sesión.
export type Tema = "automatico" | "claro" | "oscuro";
export const TEMAS: Tema[] = ["automatico", "claro", "oscuro"];

type Preferencias = { idioma?: Idioma; tema?: Tema };

const CLAVE = "verdeapp.preferencias";

export async function leerPreferencias(): Promise<Preferencias> {
  try {
    const texto = await SecureStore.getItemAsync(CLAVE);
    const guardado: Preferencias = texto ? JSON.parse(texto) : {};
    return {
      idioma: IDIOMAS.includes(guardado.idioma as Idioma) ? guardado.idioma : undefined,
      tema: TEMAS.includes(guardado.tema as Tema) ? guardado.tema : undefined,
    };
  } catch {
    return {};
  }
}

async function guardar(cambio: Preferencias) {
  try {
    await SecureStore.setItemAsync(
      CLAVE,
      JSON.stringify({ ...(await leerPreferencias()), ...cambio }),
    );
  } catch {
    // Sin almacén (web) o disco lleno: la elección vale en esta sesión y no se conserva.
  }
}

// ¿Qué? Cambia el modo de la app. "automatico" devuelve el control al teléfono ("unspecified" en Appearance).
function aplicarTema(tema: Tema) {
  Appearance.setColorScheme(
    tema === "automatico" ? "unspecified" : tema === "claro" ? "light" : "dark",
  );
}

export async function elegirIdioma(idioma: Idioma) {
  await i18n.changeLanguage(idioma);
  await guardar({ idioma });
}

export async function elegirTema(tema: Tema) {
  aplicarTema(tema);
  await guardar({ tema });
}

// ¿Qué? Aplica lo guardado al abrir la app.
export async function aplicarPreferenciasGuardadas() {
  const { idioma, tema } = await leerPreferencias();
  if (idioma) await i18n.changeLanguage(idioma);
  if (tema) aplicarTema(tema);
}
