import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { mensajeDeSubida, subirMultipart, type ArchivoParaSubir } from "@/api/subida";
import { useSesion } from "@/auth/SesionProvider";
import { useSubida } from "@/hooks/use-subida";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Convierte lo que entrega el selector de imágenes en el archivo que espera `subirMultipart`.
// ¿Impacto? Si el selector no informa el tipo, se deduce de la extensión; si tampoco, queda vacío y la regla de
//           imágenes lo rechaza antes de enviar.
function aArchivo(asset: ImagePicker.ImagePickerAsset): ArchivoParaSubir {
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

// ¿Qué? Botón «Cambiar foto de perfil»: pregunta si tomar la foto con la cámara o elegirla de la galería, la
//       recorta en un cuadrado, la envía con su progreso y, si sale bien, recarga el perfil.
// ¿Para qué? Es el cambio de foto de ProfilePage en la web. La foto nueva aparece en el perfil, en «Cuenta» y en
//           el encabezado sin cerrar sesión.
// ¿Impacto? La cámara pide permiso la primera vez; si la persona lo niega, se le explica cómo darlo. La galería no
//           pide permiso para elegir una foto. Si el envío falla, se muestra el motivo y «Reintentar» envía la
//           misma foto sin elegirla de nuevo.
export function CambiarFoto() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { recargarPerfil } = useSesion();
  const subida = useSubida<unknown>();
  const [aviso, setAviso] = useState<string | null>(null);

  async function enviar(archivo: ArchivoParaSubir) {
    const resultado = await subida.enviar((alProgreso) =>
      subirMultipart("/api/v1/users/me/foto-perfil", {
        archivos: [{ campo: "archivo", archivo }],
        alProgreso,
      }),
    );
    if (resultado !== undefined) await recargarPerfil();
  }

  async function reintentar() {
    const resultado = await subida.reintentar();
    if (resultado !== undefined) await recargarPerfil();
  }

  const opcionesDelSelector: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  };

  async function elegir(origen: "camara" | "galeria") {
    setAviso(null);
    if (origen === "camara") {
      const permiso = await ImagePicker.requestCameraPermissionsAsync();
      if (!permiso.granted) {
        setAviso(t("profile.photo.noCameraPermission"));
        return;
      }
    }
    const resultado =
      origen === "camara"
        ? await ImagePicker.launchCameraAsync(opcionesDelSelector)
        : await ImagePicker.launchImageLibraryAsync(opcionesDelSelector);
    if (resultado.canceled || !resultado.assets[0]) return;
    await enviar(aArchivo(resultado.assets[0]));
  }

  const preguntar = () =>
    Alert.alert(t("profile.photo.change"), undefined, [
      { text: t("profile.photo.takePhoto"), onPress: () => void elegir("camara") },
      { text: t("profile.photo.chooseFromGallery"), onPress: () => void elegir("galeria") },
      { text: t("common.cancel"), style: "cancel" },
    ]);

  const mensajeDeError = subida.estado === "error" ? mensajeDeSubida(subida.error, t) : aviso;

  return (
    <View style={styles.contenedor}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: subida.subiendo }}
        disabled={subida.subiendo}
        onPress={preguntar}
        style={[
          styles.boton,
          {
            backgroundColor: theme.inset,
            borderColor: theme.borderControl,
            opacity: subida.subiendo ? 0.5 : 1,
          },
        ]}
      >
        {subida.subiendo ? (
          <ActivityIndicator color={theme.text} />
        ) : (
          <Text style={{ color: theme.text, fontWeight: "600" }}>{t("profile.photo.change")}</Text>
        )}
      </Pressable>

      {subida.subiendo && (
        <Text accessibilityRole="progressbar" style={{ color: theme.textMuted }}>
          {t("subida.enviando", { porcentaje: subida.progreso })}
        </Text>
      )}
      {!!mensajeDeError && (
        <Text accessibilityRole="alert" style={[styles.error, { color: theme.error }]}>
          {mensajeDeError}
        </Text>
      )}
      {subida.estado === "error" && (
        <Pressable
          accessibilityRole="button"
          onPress={() => void reintentar()}
          style={styles.reintentar}
        >
          <Text style={{ color: theme.link, fontWeight: "600" }}>{t("estados.reintentar")}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { alignItems: "center", gap: 6 },
  boton: {
    borderWidth: 1,
    borderRadius: 8,
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  error: { textAlign: "center" },
  reintentar: { minHeight: 44, justifyContent: "center" },
});
