import { Image } from "expo-image";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { urlDeArchivo } from "@/api/archivos";
import { textoDeProgreso } from "@/api/subida";
import type { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Campo «Imagen adjunta (opcional)»: botón para adjuntar (cámara o galería), progreso de la subida, miniatura
//       con «Quitar imagen» y, si falla, el motivo con «Reintentar».
// ¿Para qué? Es la parte visible de `ImagenAdjuntaField` de la web. La lógica está en `useImagenAdjunta`.
// ¿Impacto? La miniatura se arma con `urlDeArchivo`: solo muestra direcciones propias de `/uploads/`. El progreso y los
//           errores se anuncian a los lectores de pantalla. Todos los botones miden al menos 44 px.
export function ImagenAdjunta({
  etiqueta,
  imagen,
}: {
  etiqueta: string;
  imagen: ReturnType<typeof useImagenAdjunta>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const foto = urlDeArchivo(imagen.url);

  const preguntar = () =>
    Alert.alert(t("soporte.imagen.adjuntar"), undefined, [
      { text: t("profile.photo.takePhoto"), onPress: () => void imagen.elegir("camara") },
      { text: t("profile.photo.chooseFromGallery"), onPress: () => void imagen.elegir("galeria") },
      { text: t("common.cancel"), style: "cancel" },
    ]);

  return (
    <View style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: theme.text }]}>{etiqueta}</Text>

      {imagen.url ? (
        <View style={styles.fila}>
          {!!foto && (
            <Image
              accessibilityLabel={t("soporte.imagen.vistaPrevia")}
              source={{ uri: foto }}
              style={[styles.foto, { backgroundColor: theme.inset }]}
            />
          )}
          <View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: imagen.subiendo }}
              disabled={imagen.subiendo}
              onPress={preguntar}
              style={[styles.quitar, { opacity: imagen.subiendo ? 0.5 : 1 }]}
            >
              <Text style={{ color: theme.link, fontWeight: "600" }}>
                {t("soporte.imagen.cambiar")}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: imagen.subiendo }}
              disabled={imagen.subiendo}
              onPress={imagen.limpiar}
              style={[styles.quitar, { opacity: imagen.subiendo ? 0.5 : 1 }]}
            >
              <Text style={{ color: theme.error, fontWeight: "600" }}>
                {t("soporte.imagen.quitar")}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityLabel={t("soporte.imagen.adjuntar")}
          accessibilityRole="button"
          accessibilityState={{ disabled: imagen.subiendo }}
          disabled={imagen.subiendo}
          onPress={preguntar}
          style={[
            styles.boton,
            {
              backgroundColor: theme.inset,
              borderColor: theme.borderControl,
              opacity: imagen.subiendo ? 0.5 : 1,
            },
          ]}
        >
          {imagen.subiendo ? (
            <ActivityIndicator color={theme.text} />
          ) : (
            <Text style={{ color: theme.text, fontWeight: "600" }}>
              {t("soporte.imagen.adjuntar")}
            </Text>
          )}
        </Pressable>
      )}

      {imagen.subiendo && (
        <Text accessibilityRole="progressbar" style={{ color: theme.textMuted }}>
          {textoDeProgreso(imagen.progreso, t)}
        </Text>
      )}
      {!!imagen.error && (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {imagen.error}
        </Text>
      )}
      {imagen.fallo && (
        <Pressable
          accessibilityRole="button"
          onPress={() => void imagen.reintentar()}
          style={styles.quitar}
        >
          <Text style={{ color: theme.link, fontWeight: "600" }}>{t("estados.reintentar")}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 8 },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  fila: { flexDirection: "row", alignItems: "center", gap: 12 },
  foto: { width: 72, height: 72, borderRadius: 12 },
  boton: {
    minHeight: 48,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  quitar: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
});
