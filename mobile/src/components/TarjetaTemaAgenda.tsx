import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { ItemAgenda } from "@/agenda/reglas";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La tarjeta de un tema de la agenda: las primeras líneas del texto y «Creado 28/11/2026» (o «Archivado ...» si ya se resolvió).
// ¿Para qué? Es una fila de la lista de `AdminConjuntoAgendaPage.tsx` de la web. Toda la tarjeta abre el tema completo.
// ¿Impacto? Un tema archivado dice «Archivado» con la palabra, no solo con un color. Mide más de 44 px.
export function TarjetaTemaAgenda({ tema, alAbrir }: { tema: ItemAgenda; alAbrir?: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const archivado = tema.estado === "ARCHIVADA" && !!tema.archivado_en;
  const fecha = archivado
    ? t("agenda.archivedOn", { fecha: formatearFecha(tema.archivado_en as string) })
    : t("agenda.createdOn", { fecha: formatearFecha(tema.created_at) });

  return (
    <Pressable
      accessibilityLabel={`${tema.texto}, ${fecha}`}
      accessibilityRole={alAbrir ? "button" : undefined}
      disabled={!alAbrir}
      onPress={alAbrir}
      style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}
    >
      <Text numberOfLines={3} style={{ color: theme.text }}>
        {tema.texto}
      </Text>
      <View style={styles.pie}>
        <Text style={[styles.menor, { color: theme.textMuted }]}>{fecha}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8, minHeight: 64 },
  pie: { flexDirection: "row", alignItems: "center", gap: 8 },
  menor: { fontSize: 12 },
});
