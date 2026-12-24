import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { ItemAgenda } from "@/agenda/reglas";
import { formatearFecha } from "@/fechas/formato";
import { Tarjeta } from "@/components/Tarjeta";
import { useTheme } from "@/hooks/use-theme";
import { Image as ImageIcon } from "lucide-react-native";

// ¿Qué? La tarjeta de un tema de la agenda: las primeras líneas del texto, «Creado 28/11/2026» (o «Archivado ...» si ya se resolvió) y
//       «Con foto» si tiene foto de soporte.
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
    <Tarjeta
      accesibilidad={[tema.texto, fecha, tema.url_evidencia ? t("agenda.hasPhoto") : null]
        .filter(Boolean)
        .join(", ")}
      deshabilitado={!alAbrir}
      alPresionar={alAbrir}
      estilo={styles.tarjeta}
    >
      <Text numberOfLines={3} style={{ color: theme.text }}>
        {tema.texto}
      </Text>
      <View style={styles.pie}>
        <Text style={[styles.menor, { color: theme.textMuted }]}>{fecha}</Text>
        {tema.url_evidencia ? (
          <View style={styles.foto}>
            <ImageIcon size={14} color={theme.textMuted} />
            <Text style={[styles.menor, { color: theme.textMuted }]}>{t("agenda.hasPhoto")}</Text>
          </View>
        ) : null}
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 12, gap: 8, minHeight: 64, marginHorizontal: 16, marginTop: 8 },
  pie: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  foto: { flexDirection: "row", alignItems: "center", gap: 4 },
  menor: { fontSize: 12 },
});
