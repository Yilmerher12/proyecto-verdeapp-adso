import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { urlDeArchivo } from "@/api/archivos";
import type { Comunicado } from "@/comunicados/organizar";
import { EtiquetaTipo } from "@/components/EtiquetaTipo";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { formatearFecha } from "@/fechas/formato";
import { useComunicados } from "@/hooks/use-comunicados";
import { useAbrirImagen } from "@/components/VisorDeImagen";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El comunicado completo, en su propia pantalla: tipo, conjunto, fecha, «Editado», el texto sin recortar y «Ver adjunto».
// ¿Para qué? En la web el texto se expande dentro de la tarjeta; en el teléfono se abre una pantalla aparte (prototipo del
//           Residente, sección 5.1). Se busca por `id` entre los comunicados activos, así también sirve si llegara por un aviso.
// ¿Impacto? Si el comunicado ya no está (venció o lo quitaron) dice que no está disponible. «Ver adjunto» solo aparece si la
//           ruta es segura (`urlDeArchivo`) y mide 44 px. El texto se puede seleccionar para copiarlo.
export function DetalleComunicado({ id }: { id: string }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { cargando, comunicados, error, recargar } = useComunicados();

  if (cargando) return <EsqueletoLista filas={3} />;
  if (error) return <EstadoDeError error={error} alReintentar={recargar} />;

  const comunicado = comunicados.find((c) => c.id_comunicado === id);
  if (!comunicado) {
    return (
      <EstadoVacio
        titulo={t("comunicados.detalle.noDisponibleTitulo")}
        mensaje={t("comunicados.detalle.noDisponibleMensaje")}
      />
    );
  }
  return <Contenido comunicado={comunicado} color={theme} />;
}

function Contenido({
  comunicado,
  color,
}: {
  comunicado: Comunicado;
  color: ReturnType<typeof useTheme>;
}) {
  const { t } = useTranslation();
  const abrirImagen = useAbrirImagen();
  const hayAdjunto = urlDeArchivo(comunicado.url_adjunto) !== null;
  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <View style={styles.fila}>
        <EtiquetaTipo tipo={comunicado.tipo} />
        <View style={[styles.conjunto, { backgroundColor: color.inset }]}>
          <Text style={[styles.conjuntoTexto, { color: color.text }]}>
            {comunicado.nombre_conjunto}
          </Text>
        </View>
        {comunicado.editado ? (
          <Text style={[styles.menor, { color: color.textMuted, fontStyle: "italic" }]}>
            {t("comunicados.editedBadge")}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.menor, { color: color.textMuted }]}>
        {formatearFecha(comunicado.created_at)}
      </Text>
      <Text selectable style={[styles.texto, { color: color.text }]}>
        {comunicado.texto}
      </Text>
      {hayAdjunto ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void abrirImagen(comunicado.url_adjunto)}
          style={[styles.adjunto, { borderColor: color.borderControl }]}
        >
          <SymbolView
            name={{ ios: "paperclip", android: "attach_file" }}
            size={18}
            tintColor={color.link}
          />
          <Text style={{ color: color.link, fontWeight: "600" }}>
            {t("comunicados.viewAttachment")}
          </Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  conjunto: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  conjuntoTexto: { fontSize: 12, fontWeight: "600" },
  menor: { fontSize: 12 },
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
});
