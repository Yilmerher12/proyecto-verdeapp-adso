import { Image } from "expo-image";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Gallery, ResumableZoom } from "react-native-zoom-toolkit";
import { useTranslation } from "react-i18next";

import { abrirArchivo } from "@/api/abrir-archivo";
import { esImagen, urlDeArchivo } from "@/api/archivos";
import { useTheme } from "@/hooks/use-theme";
import { X } from "lucide-react-native";

// ¿Qué? El visor de imágenes de la app: una pantalla negra con la imagen completa (sin recortar) y un botón para cerrar.
// ¿Para qué? Antes, tocar un adjunto o una foto de evidencia abría el navegador del teléfono y la persona salía de la app
//           (issue #828). Ahora se ve dentro, y al cerrar queda en la pantalla donde estaba.
// ¿Impacto? `VisorDeImagenProvider` envuelve la app (en `app/_layout.tsx`); cualquier pantalla pide `useAbrirImagen()` y llama
//           a `abrir(ruta)`. Si la ruta es una imagen segura se abre el visor; si es otro tipo de archivo (PDF, Word) se abre
//           con el navegador, como antes; si no es segura no hace nada y devuelve `false`. Solo imágenes ya publicadas: tocar la
//           vista previa de un formulario no abre el visor (queda como opción futura). Con `galeria` (varias fotos, issue #929)
//           se desliza entre ellas y `alCerrar` recibe el número de la última vista. Todas tienen zoom con dos dedos.
type Galeria = { rutas: string[]; alCerrar: (indice: number) => void };
type Abrir = (ruta: string | null | undefined, galeria?: Galeria) => Promise<boolean>;
type Abierto = { urls: string[]; inicial: number; alCerrar?: Galeria["alCerrar"] };

// Fuera del proveedor (por ejemplo en una prueba de un solo componente) se comporta como antes: abre el navegador.
const Contexto = createContext<Abrir>(abrirArchivo);

export function useAbrirImagen(): Abrir {
  return useContext(Contexto);
}

export function VisorDeImagenProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const [abierto, setAbierto] = useState<Abierto | null>(null);
  const [actual, setActual] = useState(0);

  const abrir = useCallback<Abrir>(async (ruta, galeria) => {
    if (!esImagen(ruta)) return abrirArchivo(ruta);
    const segura = urlDeArchivo(ruta);
    if (!segura) return false;
    const urls = galeria
      ? galeria.rutas.map(urlDeArchivo).filter((u): u is string => u !== null)
      : [segura];
    const inicial = Math.max(urls.indexOf(segura), 0);
    setActual(inicial);
    setAbierto({ urls, inicial, alCerrar: galeria?.alCerrar });
    return true;
  }, []);
  const valor = useMemo(() => abrir, [abrir]);

  function cerrar() {
    abierto?.alCerrar?.(actual);
    setAbierto(null);
  }

  const foto = (url: string) => (
    <Image
      accessibilityLabel={t("visor.imagen")}
      accessible
      contentFit="contain"
      source={{ uri: url }}
      style={{ width, height }}
    />
  );

  return (
    <Contexto.Provider value={valor}>
      {children}
      <Modal
        animationType="fade"
        onRequestClose={cerrar}
        statusBarTranslucent
        visible={abierto !== null}
      >
        {/* ¿Qué? Un GestureHandlerRootView propio dentro del Modal. ¿Para qué? En Android un Modal es una ventana aparte: los gestos
            (pellizcar, arrastrar, doble toque) no funcionan dentro de ella si no tiene su propia raíz de gestos. */}
        <GestureHandlerRootView
          accessibilityViewIsModal
          style={[styles.fondo, { backgroundColor: theme.visor }]}
        >
          {abierto === null ? null : abierto.urls.length === 1 ? (
            <ResumableZoom maxScale={4}>{foto(abierto.urls[0])}</ResumableZoom>
          ) : (
            <Gallery
              data={abierto.urls}
              initialIndex={abierto.inicial}
              keyExtractor={(url) => url}
              maxScale={4}
              onIndexChange={setActual}
              renderItem={foto}
              tapOnEdgeToItem={false}
            />
          )}
          {abierto !== null && abierto.urls.length > 1 ? (
            <Text style={[styles.contador, { color: theme.onVisor }]}>
              {actual + 1} / {abierto.urls.length}
            </Text>
          ) : null}
          <Pressable
            accessibilityLabel={t("visor.cerrar")}
            accessibilityRole="button"
            onPress={cerrar}
            style={[styles.cerrar, { backgroundColor: theme.visorControl }]}
          >
            <X size={22} color={theme.onVisor} />
          </Pressable>
        </GestureHandlerRootView>
      </Modal>
    </Contexto.Provider>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, justifyContent: "center" },
  contador: { position: "absolute", top: 60, alignSelf: "center", fontSize: 14 },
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
