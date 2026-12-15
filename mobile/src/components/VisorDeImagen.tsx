import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, useWindowDimensions } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ResumableZoom } from "react-native-zoom-toolkit";
import { useTranslation } from "react-i18next";

import { abrirArchivo } from "@/api/abrir-archivo";
import { esImagen, urlDeArchivo } from "@/api/archivos";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El visor de imágenes de la app: una pantalla negra con la imagen completa (sin recortar) y un botón para cerrar.
// ¿Para qué? Antes, tocar un adjunto o una foto de evidencia abría el navegador del teléfono y la persona salía de la app
//           (issue #828). Ahora se ve dentro, y al cerrar queda en la pantalla donde estaba.
// ¿Impacto? `VisorDeImagenProvider` envuelve la app (en `app/_layout.tsx`); cualquier pantalla pide `useAbrirImagen()` y llama
//           a `abrir(ruta)`. Si la ruta es una imagen segura se abre el visor; si es otro tipo de archivo (PDF, Word) se abre
//           con el navegador, como antes; si no es segura no hace nada y devuelve `false`. Solo imágenes ya publicadas: tocar la
//           vista previa de un formulario no abre el visor (queda como opción futura). El zoom con dos dedos no está.
type Abrir = (ruta: string | null | undefined) => Promise<boolean>;

// Fuera del proveedor (por ejemplo en una prueba de un solo componente) se comporta como antes: abre el navegador.
const Contexto = createContext<Abrir>(abrirArchivo);

export function useAbrirImagen(): Abrir {
  return useContext(Contexto);
}

export function VisorDeImagenProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const [url, setUrl] = useState<string | null>(null);

  const abrir = useCallback<Abrir>(async (ruta) => {
    if (!esImagen(ruta)) return abrirArchivo(ruta);
    const segura = urlDeArchivo(ruta);
    if (!segura) return false;
    setUrl(segura);
    return true;
  }, []);
  const valor = useMemo(() => abrir, [abrir]);

  return (
    <Contexto.Provider value={valor}>
      {children}
      <Modal
        animationType="fade"
        onRequestClose={() => setUrl(null)}
        statusBarTranslucent
        visible={url !== null}
      >
        {/* ¿Qué? Un GestureHandlerRootView propio dentro del Modal. ¿Para qué? En Android un Modal es una ventana aparte: los gestos
            (pellizcar, arrastrar, doble toque) no funcionan dentro de ella si no tiene su propia raíz de gestos. */}
        <GestureHandlerRootView
          accessibilityViewIsModal
          style={[styles.fondo, { backgroundColor: theme.visor }]}
        >
          {url !== null && (
            <ResumableZoom maxScale={4}>
              <Image
                accessibilityLabel={t("visor.imagen")}
                accessible
                contentFit="contain"
                source={{ uri: url }}
                style={{ width, height }}
              />
            </ResumableZoom>
          )}
          <Pressable
            accessibilityLabel={t("visor.cerrar")}
            accessibilityRole="button"
            onPress={() => setUrl(null)}
            style={[styles.cerrar, { backgroundColor: theme.visorControl }]}
          >
            <SymbolView
              name={{ ios: "xmark", android: "close" }}
              size={22}
              tintColor={theme.onVisor}
            />
          </Pressable>
        </GestureHandlerRootView>
      </Modal>
    </Contexto.Provider>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, justifyContent: "center" },
  cerrar: {
    position: "absolute",
    top: 48,
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
