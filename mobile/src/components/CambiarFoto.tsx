import { Camera } from "lucide-react-native";
import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import {
  mensajeDeSubida,
  subirMultipart,
  textoDeProgreso,
  type ArchivoParaSubir,
} from "@/api/subida";
import { useSesion } from "@/auth/SesionProvider";
import { Avatar } from "@/components/Avatar";
import { HojaDeFoto } from "@/components/HojaDeFoto";
import { Espacios } from "@/constants/theme";
import { useSubida } from "@/hooks/use-subida";
import { useTheme } from "@/hooks/use-theme";
import { elegirImagen } from "@/imagenes/selector";

const TAMANO_FOTO = 96;

// ¿Qué? La foto de perfil, que se toca para cambiarla: lleva un ícono de cámara gris en la esquina y, al tocarla, sube una hoja inferior
//       con «Tomar foto» y «Elegir de la galería». La foto se recorta en un cuadrado, se envía con su progreso y, si sale bien,
//       recarga el perfil.
// ¿Para qué? Es el cambio de foto de ProfilePage en la web. Antes era un botón suelto «Cambiar foto de perfil» que abría una lista del
//           sistema; ahora la foto misma es el botón (rediseño #847, sección 8.2, issue #880). La foto nueva aparece en el perfil, en
//           «Cuenta» y en el encabezado sin cerrar sesión.
// ¿Impacto? La foto se lee como «Cambiar foto de perfil» para los lectores de pantalla (el dibujo en sí está oculto). La cámara pide
//           permiso la primera vez; si la persona lo niega, se le explica cómo darlo. La galería no pide permiso para elegir una foto.
//           Si el envío falla, se muestra el motivo y «Reintentar» envía la misma foto sin elegirla de nuevo. No existe «Quitar foto».
export function CambiarFoto() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { perfil, recargarPerfil } = useSesion();
  const subida = useSubida<unknown>();
  const [aviso, setAviso] = useState<string | null>(null);
  const [eligiendo, setEligiendo] = useState(false);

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

  const mensajeDeError = subida.estado === "error" ? mensajeDeSubida(subida.error, t) : aviso;

  return (
    <View style={styles.contenedor}>
      <Pressable
        accessibilityLabel={t("profile.photo.change")}
        accessibilityRole="button"
        accessibilityState={{ disabled: subida.subiendo }}
        disabled={subida.subiendo}
        onPress={() => setEligiendo(true)}
        style={{ opacity: subida.subiendo ? 0.5 : 1 }}
      >
        <Avatar perfil={perfil} tamano={TAMANO_FOTO} />
        <View style={[styles.camara, { backgroundColor: theme.inset, borderColor: theme.card }]}>
          {subida.subiendo ? (
            <ActivityIndicator color={theme.text} size="small" />
          ) : (
            <Camera size={16} color={theme.text} />
          )}
        </View>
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

      <HojaDeFoto
        alCerrar={() => setEligiendo(false)}
        alElegir={(origen) => void elegir(origen)}
        titulo={t("profile.photo.change")}
        visible={eligiendo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { alignItems: "center", gap: Espacios.xs },
  camara: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  error: { textAlign: "center" },
  reintentar: { minHeight: 44, justifyContent: "center" },
});
