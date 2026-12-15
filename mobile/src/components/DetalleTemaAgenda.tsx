import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";

import { urlDeArchivo } from "@/api/archivos";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { cambiarEstadoTema, eliminarTema } from "@/agenda/api";
import { avisarCambioDeAgenda, type TemaElegido } from "@/agenda/estado";
import { formatearFecha } from "@/fechas/formato";
import { useAbrirImagen } from "@/components/VisorDeImagen";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El tema completo: su texto sin recortar, la fecha, «Ver foto» y, abajo, los botones apilados: «Archivar» (o «Volver a por
//       tratar» si ya está archivado) y «Eliminar» (rojo, a ancho completo y separado).
// ¿Para qué? Es la pantalla de detalle de la sección 5 del prototipo. En la web los botones están en la fila de la lista; en el teléfono
//           se abre una pantalla aparte y los de abajo van apilados para no tocar «Eliminar» sin querer.
// ¿Impacto? Archivar NO pide confirmación (se recupera con «Deshacer» o desde «Archivadas»); eliminar SÍ, y dice que se borra para
//           siempre. Al terminar bien se avisa a la lista (con el tema archivado, para ofrecer «Deshacer») y se vuelve a ella; si
//           falla, se queda aquí con el motivo y los botones disponibles.
export function DetalleTemaAgenda({ elegido }: { elegido: TemaElegido }) {
  const { tema, idConjunto } = elegido;
  const theme = useTheme();
  const abrirImagen = useAbrirImagen();
  const { t } = useTranslation();
  const router = useRouter();
  const [trabajando, setTrabajando] = useState<"estado" | "eliminar" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const archivado = tema.estado === "ARCHIVADA";
  const hayFoto = urlDeArchivo(tema.url_evidencia) !== null;
  const fecha =
    archivado && tema.archivado_en
      ? t("agenda.archivedOn", { fecha: formatearFecha(tema.archivado_en) })
      : t("agenda.createdOn", { fecha: formatearFecha(tema.created_at) });

  // ¿Qué? Archivar y restaurar son el mismo `PATCH` con el estado nuevo.
  async function cambiarEstado() {
    setTrabajando("estado");
    setError(null);
    try {
      await cambiarEstadoTema(idConjunto, tema.id, archivado ? "PENDIENTE" : "ARCHIVADA");
      if (archivado) {
        avisarCambioDeAgenda(t("agenda.restoredToast"), { vista: "pendientes" });
      } else {
        avisarCambioDeAgenda(t("agenda.archivedToast"), { archivado: tema });
      }
      router.back();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t("agenda.actionError"), t));
      setTrabajando(null);
    }
  }

  function confirmarEliminar() {
    Alert.alert(t("agenda.deleteTitle"), t("agenda.deleteWarning"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("agenda.deleteConfirm"), style: "destructive", onPress: () => void eliminar() },
    ]);
  }

  async function eliminar() {
    setTrabajando("eliminar");
    setError(null);
    try {
      await eliminarTema(idConjunto, tema.id);
      avisarCambioDeAgenda(t("agenda.deletedToast"));
      router.back();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t("agenda.actionError"), t));
      setTrabajando(null);
    }
  }

  const ocupado = trabajando !== null;

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Text style={[styles.menor, { color: theme.textMuted }]}>{elegido.nombreConjunto}</Text>
      <Text style={[styles.menor, { color: theme.textMuted }]}>{fecha}</Text>

      <Text selectable style={[styles.texto, { color: theme.text }]}>
        {tema.texto}
      </Text>

      {hayFoto ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void abrirImagen(tema.url_evidencia)}
          style={[styles.foto, { borderColor: theme.borderControl }]}
        >
          <SymbolView name={{ ios: "photo", android: "image" }} size={18} tintColor={theme.link} />
          <Text style={{ color: theme.link, fontWeight: "600" }}>{t("agenda.viewPhoto")}</Text>
        </Pressable>
      ) : null}

      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}

      <View style={styles.acciones}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: ocupado, busy: trabajando === "estado" }}
          disabled={ocupado}
          onPress={() => void cambiarEstado()}
          style={[styles.principal, { backgroundColor: theme.accent, opacity: ocupado ? 0.5 : 1 }]}
        >
          {trabajando === "estado" ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Text style={{ color: theme.onAccent, fontSize: 16, fontWeight: "600" }}>
              {t(archivado ? "agenda.restore" : "agenda.archive")}
            </Text>
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: ocupado, busy: trabajando === "eliminar" }}
          disabled={ocupado}
          onPress={confirmarEliminar}
          style={[styles.eliminar, { borderColor: theme.error, opacity: ocupado ? 0.5 : 1 }]}
        >
          {trabajando === "eliminar" ? (
            <ActivityIndicator color={theme.error} />
          ) : (
            <Text style={{ color: theme.error, fontSize: 16, fontWeight: "600" }}>
              {t("agenda.delete")}
            </Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  menor: { fontSize: 12 },
  texto: { fontSize: 16, lineHeight: 24 },
  foto: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  acciones: { gap: 8, marginTop: 12 },
  principal: { minHeight: 48, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  eliminar: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
});
