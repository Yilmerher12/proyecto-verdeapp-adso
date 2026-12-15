import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import {
  Pressable,
  StyleSheet,
  Text,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useTranslation } from "react-i18next";

import { esImagen, urlDeArchivo } from "@/api/archivos";
import { useAbrirImagen } from "@/components/VisorDeImagen";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La forma única de mostrar una imagen ya publicada (adjunto de un comunicado o de una novedad, foto de soporte, de agenda,
//       de un punto de acopio o de una auditoría): una miniatura que se toca y abre el visor con zoom.
// ¿Para qué? Antes cada pantalla lo hacía a su manera (issue #842): la foto de auditoría se tocaba, la de Soporte se veía pero no se
//           tocaba y tenía un botón «Ver foto» aparte, y en comunicados, novedades y agenda no se veía la imagen y solo había un
//           botón «Ver adjunto». Es el equivalente de mostrar la imagen y abrirla al hacer clic en la web.
// ¿Impacto? La dirección SIEMPRE pasa por `urlDeArchivo()`: una ruta no segura no dibuja nada (devuelve null). Si el adjunto NO es una
//           imagen (un enlace o un documento), se queda el botón «Ver adjunto», que lo abre con el navegador del teléfono. La
//           miniatura es un botón de al menos 44 px (ocupa todo el ancho) y lleva `etiqueta` para los lectores de pantalla; sin
//           `etiqueta` dice «Ampliar imagen». `estiloImagen` cambia el tamaño de la foto (por defecto ancho completo en 4:3; por
//           ejemplo 16:9 en la ficha de un punto o 80×80 en una tarjeta). Fuera de `VisorDeImagenProvider` abre el navegador, igual que `useAbrirImagen`.
export function MiniaturaImagen({
  ruta,
  etiqueta,
  estilo,
  estiloImagen,
}: {
  ruta: string | null | undefined;
  etiqueta?: string;
  estilo?: StyleProp<ViewStyle>;
  estiloImagen?: StyleProp<ImageStyle>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const abrirImagen = useAbrirImagen();
  const url = urlDeArchivo(ruta);
  if (!url) return null;

  if (!esImagen(ruta)) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => void abrirImagen(ruta)}
        style={[styles.adjunto, { borderColor: theme.borderControl }, estilo]}
      >
        <SymbolView
          name={{ ios: "paperclip", android: "attach_file" }}
          size={18}
          tintColor={theme.link}
        />
        <Text style={{ color: theme.link, fontWeight: "600" }}>{t("visor.verAdjunto")}</Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityLabel={etiqueta ?? t("visor.ampliar")}
      accessibilityRole="button"
      onPress={() => void abrirImagen(ruta)}
      style={estilo}
    >
      <Image
        contentFit="cover"
        source={{ uri: url }}
        style={[styles.imagen, { backgroundColor: theme.inset }, estiloImagen]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  imagen: { width: "100%", aspectRatio: 4 / 3, borderRadius: 12 },
  adjunto: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 8,
  },
});
