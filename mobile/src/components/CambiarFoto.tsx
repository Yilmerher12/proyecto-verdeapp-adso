import { useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import {
  mensajeDeSubida,
  subirMultipart,
  textoDeProgreso,
  type ArchivoParaSubir,
} from "@/api/subida";
import { useSesion } from "@/auth/SesionProvider";
import { useSubida } from "@/hooks/use-subida";
import { useTheme } from "@/hooks/use-theme";
import { elegirImagen } from "@/imagenes/selector";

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

  // Igual que en `useImagenAdjunta`: un segundo toque antes de que empiece la subida no abre otra elección.
  const enCamino = useRef(false);

  async function elegir(origen: "camara" | "galeria") {
    if (enCamino.current || subida.subiendo) return;
    enCamino.current = true;
    try {
      setAviso(null);
      const elegida = await elegirImagen(origen, true);
      if (elegida.estado === "sinPermiso") setAviso(t("profile.photo.noCameraPermission"));
      if (elegida.estado === "ok") await enviar(elegida.archivo);
    } finally {
      enCamino.current = false;
    }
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
          {textoDeProgreso(subida.progreso, t)}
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
