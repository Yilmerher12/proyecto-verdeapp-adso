import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { Comunicado } from "@/comunicados/organizar";
import { EtiquetaTipo } from "@/components/EtiquetaTipo";
import { barraDeTipoComunicado } from "@/components/tonos-de-chip";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La tarjeta de un comunicado en el feed: etiqueta del tipo, conjunto, «Editado», fecha y el texto recortado a tres
//       líneas. Toda la tarjeta es un botón que abre el comunicado completo.
// ¿Para qué? Es `TarjetaComunicado` de la web. El Reciclador puede estar en varios conjuntos, por eso cada tarjeta dice a cuál
//           pertenece.
// ¿Impacto? Un urgente fijado va con fondo y borde rojos; además lleva la palabra «Urgente» y su ícono, así que el color no es
//           la única señal. La tarjeta se lee entera y mide más de 44 px.
export function TarjetaComunicado({
  comunicado,
  fijado,
  alAbrir,
}: {
  comunicado: Comunicado;
  fijado: boolean;
  alAbrir: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const urgente = comunicado.tipo === "URGENTE";
  const fecha = formatearFecha(comunicado.created_at);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        t(`comunicados.tipos.${comunicado.tipo}`),
        comunicado.nombre_conjunto,
        fecha,
        comunicado.editado ? t("comunicados.editedBadge") : null,
        comunicado.texto,
      ]
        .filter(Boolean)
        .join(", ")}
      onPress={alAbrir}
      style={[
        styles.tarjeta,
        {
          backgroundColor: fijado ? theme.errorSoft : theme.card,
          borderColor: urgente ? theme.error : theme.border,
        },
      ]}
    >
      <View
        style={[styles.barra, { backgroundColor: barraDeTipoComunicado(comunicado.tipo, theme) }]}
      />
      <View style={styles.contenido}>
        <View style={styles.fila}>
          <EtiquetaTipo tipo={comunicado.tipo} />
          <View style={[styles.conjunto, { backgroundColor: theme.inset }]}>
            <Text style={[styles.menor, { color: theme.text, fontWeight: "600" }]}>
              {comunicado.nombre_conjunto}
            </Text>
          </View>
          {comunicado.editado ? (
            <Text style={[styles.menor, { color: theme.textMuted, fontStyle: "italic" }]}>
              {t("comunicados.editedBadge")}
            </Text>
          ) : null}
          <Text style={[styles.menor, styles.fecha, { color: theme.textMuted }]}>{fecha}</Text>
        </View>
        <Text numberOfLines={3} style={{ color: theme.text }}>
          {comunicado.texto}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: "row",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 64,
  },
  barra: { width: 3, borderRadius: 2 },
  contenido: { flex: 1, gap: 8 },
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  conjunto: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  menor: { fontSize: 12 },
  fecha: { marginLeft: "auto" },
});
