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
import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { avisarCambioDeComunicados, type ComunicadoAdmin } from "@/comunicados/admin";
import { estaVencido } from "@/comunicados/reglas";
import { EtiquetaTipo } from "@/components/EtiquetaTipo";
import { formatearDiaMes, formatearFecha } from "@/fechas/formato";
import { useAbrirImagen } from "@/components/VisorDeImagen";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El comunicado completo del administrador: tipo, destinatarios, conjunto, fechas, el texto sin recortar, «Ver adjunto» y, abajo,
//       el botón «Eliminar» (rojo, a ancho completo y separado).
// ¿Para qué? Es la pantalla de detalle de la sección 4 del prototipo. En la web el texto y los botones están en la fila de la lista; en
//           el teléfono se abre una pantalla aparte, y los botones de abajo van apilados para no tocar «Eliminar» sin querer.
// ¿Impacto? Eliminar siempre pide confirmación y dice quién dejará de verlo según los destinatarios. Al eliminar bien se avisa a la
//           lista («Comunicado eliminado.») y se vuelve a ella; si falla, se queda aquí con el motivo.
export function DetalleComunicadoAdmin({ comunicado: c }: { comunicado: ComunicadoAdmin }) {
  const theme = useTheme();
  const abrirImagen = useAbrirImagen();
  const { t } = useTranslation();
  const router = useRouter();
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const vencido = estaVencido(c.fecha_expiracion);
  const hayAdjunto = urlDeArchivo(c.url_adjunto) !== null;
  const k = "comunicados.admin";

  function confirmarEliminar() {
    Alert.alert(
      t(`${k}.deleteConfirm.title`),
      `${t(`${k}.deleteConfirm.dejaranDeVerlo.${c.destinatarios}`)} ${t(`${k}.deleteConfirm.warning`)}`,
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t(`${k}.deleteConfirm.confirm`),
          style: "destructive",
          onPress: () => void eliminar(),
        },
      ],
    );
  }

  async function eliminar() {
    setEliminando(true);
    setError(null);
    try {
      await api.delete(`/api/v1/comunicados/${c.id_comunicado}`);
      avisarCambioDeComunicados(t(`${k}.eliminado`));
      router.back();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.deleteError`), t));
      setEliminando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <View style={styles.fila}>
        <EtiquetaTipo tipo={c.tipo} />
        <View style={[styles.chip, { backgroundColor: theme.inset }]}>
          <Text style={[styles.menor, { color: theme.text, fontWeight: "600" }]}>
            {t(`comunicados.destinatarios.${c.destinatarios}`)}
          </Text>
        </View>
        <View style={[styles.chip, { backgroundColor: theme.inset }]}>
          <Text style={[styles.menor, { color: theme.text }]}>{c.nombre_conjunto}</Text>
        </View>
        {c.editado ? (
          <Text style={[styles.menor, { color: theme.textMuted, fontStyle: "italic" }]}>
            {t("comunicados.editedBadge")}
          </Text>
        ) : null}
      </View>

      <View style={styles.fechas}>
        <Text style={[styles.menor, { color: theme.textMuted }]}>
          {t(`${k}.creadoEl`, { fecha: formatearFecha(c.created_at) })}
        </Text>
        {c.tipo === "CONVOCATORIA" && c.fecha_evento ? (
          <Text style={[styles.menor, { color: theme.textMuted }]}>
            {t(`${k}.eventoEl`, { fecha: formatearDiaMes(c.fecha_evento) })}
          </Text>
        ) : null}
        <Text style={[styles.menor, { color: vencido ? theme.error : theme.textMuted }]}>
          {t(vencido ? `${k}.vencioEl` : `${k}.expiraEl`, {
            fecha: formatearDiaMes(c.fecha_expiracion.slice(0, 10)),
          })}
        </Text>
      </View>

      <Text selectable style={[styles.texto, { color: theme.text }]}>
        {c.texto}
      </Text>

      {hayAdjunto ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void abrirImagen(c.url_adjunto)}
          style={[styles.adjunto, { borderColor: theme.borderControl }]}
        >
          <SymbolView
            name={{ ios: "paperclip", android: "attach_file" }}
            size={18}
            tintColor={theme.link}
          />
          <Text style={{ color: theme.link, fontWeight: "600" }}>
            {t("comunicados.viewAttachment")}
          </Text>
        </Pressable>
      ) : null}

      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        disabled={eliminando}
        onPress={() =>
          router.push({
            pathname: "/admin-conjunto/editar-comunicado",
            params: { id: c.id_comunicado },
          })
        }
        style={[styles.editar, { backgroundColor: theme.accent, opacity: eliminando ? 0.5 : 1 }]}
      >
        <Text style={{ color: theme.onAccent, fontSize: 16, fontWeight: "600" }}>
          {t(`${k}.editar`)}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: eliminando, busy: eliminando }}
        disabled={eliminando}
        onPress={confirmarEliminar}
        style={[styles.eliminar, { borderColor: theme.error, opacity: eliminando ? 0.5 : 1 }]}
      >
        {eliminando ? (
          <ActivityIndicator color={theme.error} />
        ) : (
          <Text style={{ color: theme.error, fontSize: 16, fontWeight: "600" }}>
            {t(`${k}.eliminar`)}
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  menor: { fontSize: 12 },
  fechas: { gap: 2 },
  texto: { fontSize: 16, lineHeight: 24 },
  adjunto: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  editar: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  eliminar: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
});
