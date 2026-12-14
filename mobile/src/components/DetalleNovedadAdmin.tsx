import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { abrirArchivo, abrirVideo } from "@/api/abrir-archivo";
import { urlDeArchivo } from "@/api/archivos";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { ConfirmarSolicitud } from "@/components/ConfirmarSolicitud";
import { formatearDiaMes, formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";
import { enlaceDeVideo } from "@/api/youtube";
import { archivarNovedad, avisarCambioDeNovedades } from "@/novedades/admin";
import { diasParaExpirar, type NovedadAdmin } from "@/novedades/reglas";

// ¿Qué? La novedad completa, en su propia pantalla: a qué rol y a qué conjuntos llega, el texto sin recortar, «Ver adjunto» y
//       «Ver video», las fechas y las acciones «Editar novedad» y «Archivar novedad» (esta siempre pide confirmación).
// ¿Para qué? Es la tarjeta de `AdminNovedadesPage.tsx` de la web, con sus botones en una pantalla aparte (sección 6 del prototipo).
//           Archivar saca la novedad de lo que ven todos los roles y NO se puede deshacer: la ventana lo dice antes de confirmar.
// ¿Impacto? Una novedad ya archivada no ofrece acciones. Si archivar sale bien, se avisa a la lista (`avisarCambioDeNovedades`) y se
//           vuelve a ella. Si el servidor rechaza, el motivo sale dentro de la ventana y esta no se cierra.
export function DetalleNovedadAdmin({ novedad: n }: { novedad: NovedadAdmin }) {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const [archivando, setArchivando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dias = diasParaExpirar(n);
  const alcance = t(`novedades.alcances.${n.alcance}`, { defaultValue: n.alcance });
  const hayAdjunto = urlDeArchivo(n.url_adjunto) !== null;
  const hayVideo = enlaceDeVideo(n.url_video) !== null;

  async function archivar() {
    setEnviando(true);
    setError(null);
    try {
      await archivarNovedad(n.id_novedad);
      avisarCambioDeNovedades(t("novedades.admin.archivadaAviso"));
      router.back();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t("novedades.admin.archivarError"), t));
      setEnviando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <View style={styles.fila}>
        <View style={[styles.chip, { backgroundColor: theme.inset }]}>
          <Text style={[styles.menor, { color: theme.text, fontWeight: "600" }]}>{alcance}</Text>
        </View>
        {dias !== null ? (
          <View style={[styles.chip, styles.conIcono, { backgroundColor: theme.warningSoft }]}>
            <SymbolView
              name={{ ios: "clock", android: "schedule" }}
              size={12}
              tintColor={theme.onWarningSoft}
            />
            <Text style={[styles.menor, { color: theme.onWarningSoft, fontWeight: "600" }]}>
              {t("novedades.admin.expiraPronto", { count: dias })}
            </Text>
          </View>
        ) : null}
        {n.archivada ? (
          <View style={[styles.chip, styles.conIcono, { backgroundColor: theme.inset }]}>
            <SymbolView
              name={{ ios: "archivebox", android: "archive" }}
              size={12}
              tintColor={theme.textMuted}
            />
            <Text style={[styles.menor, { color: theme.textMuted, fontWeight: "600" }]}>
              {t("novedades.admin.archivada")}
            </Text>
          </View>
        ) : null}
        {n.editado ? (
          <Text style={[styles.menor, { color: theme.textMuted, fontStyle: "italic" }]}>
            {t("comunicados.editedBadge")}
          </Text>
        ) : null}
      </View>

      <View style={[styles.bloque, { backgroundColor: theme.inset }]}>
        <Text style={{ color: theme.textMuted, fontSize: 12, fontWeight: "700" }}>
          {t("novedades.admin.conjuntos")}
        </Text>
        <Text style={{ color: theme.text }}>
          {n.conjuntos.length === 0
            ? t("novedades.admin.destino.todos")
            : n.conjuntos.map((c) => c.nombre_conjunto).join(" · ")}
        </Text>
      </View>

      <Text selectable style={[styles.texto, { color: theme.text }]}>
        {n.texto}
      </Text>

      {hayAdjunto ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void abrirArchivo(n.url_adjunto)}
          style={[styles.enlace, { borderColor: theme.borderControl }]}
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
      {hayVideo ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void abrirVideo(n.url_video)}
          style={[styles.enlace, { borderColor: theme.borderControl }]}
        >
          <SymbolView
            name={{ ios: "play.rectangle", android: "play_circle" }}
            size={18}
            tintColor={theme.link}
          />
          <Text style={{ color: theme.link, fontWeight: "600" }}>{t("avisos.verVideo")}</Text>
        </Pressable>
      ) : null}

      <Text style={[styles.menor, { color: theme.textMuted }]}>
        {t("novedades.admin.creadoEl", { fecha: formatearFecha(n.created_at) })}
        {" · "}
        {t("novedades.admin.expiraEl", { fecha: formatearDiaMes(n.fecha_expiracion.slice(0, 10)) })}
      </Text>

      {n.archivada ? (
        <Text style={{ color: theme.textMuted }}>{t("novedades.admin.estaArchivada")}</Text>
      ) : (
        <View style={styles.acciones}>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: "/admin-sistema/editar-novedad",
                params: { id: n.id_novedad },
              })
            }
            style={[styles.boton, { backgroundColor: theme.accent, borderColor: theme.accent }]}
          >
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
              {t("novedades.admin.editar")}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError(null);
              setArchivando(true);
            }}
            style={[styles.boton, { backgroundColor: theme.errorSoft, borderColor: theme.error }]}
          >
            <Text style={[styles.textoBoton, { color: theme.error }]}>
              {t("novedades.admin.archivar")}
            </Text>
          </Pressable>
        </View>
      )}

      <ConfirmarSolicitud
        alCancelar={() => setArchivando(false)}
        alConfirmar={() => void archivar()}
        enviando={enviando}
        error={error}
        mensaje={t("novedades.admin.archivarCuerpo")}
        peligro
        textoConfirmar={t("novedades.admin.archivarSi")}
        titulo={t("novedades.admin.archivarTitulo")}
        visible={archivando}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  conIcono: { flexDirection: "row", alignItems: "center", gap: 4 },
  menor: { fontSize: 12 },
  bloque: { borderRadius: 12, padding: 12, gap: 4 },
  texto: { fontSize: 16, lineHeight: 24 },
  enlace: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  acciones: { gap: 10, marginTop: 4 },
  boton: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
