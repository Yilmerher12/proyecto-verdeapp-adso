import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La tarjeta compacta «Auditoría semanal pendiente» con el botón «Auditar ahora».
// ¿Para qué? Avisa al Reciclador que el conjunto que está atendiendo necesita su auditoría de la semana (prototipo, sección 3) y lo
//           lleva a la pantalla de Auditorías. Solo se dibuja cuando hay algo pendiente.
// ¿Impacto? Es ámbar con ícono y texto, así el color no es lo único que avisa. El botón mide 48 px. La tarjeta no hace la auditoría:
//           solo abre la pantalla (`alAbrir`).
export function TarjetaAuditoriaPendiente({
  nombreConjunto,
  alAbrir,
}: {
  nombreConjunto: string;
  alAbrir: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View
      style={[styles.tarjeta, { backgroundColor: theme.warningSoft, borderColor: theme.warning }]}
    >
      <View style={styles.titulo}>
        <SymbolView
          name={{ ios: "checklist", android: "checklist" }}
          size={20}
          tintColor={theme.onWarningSoft}
        />
        <Text
          accessibilityRole="header"
          style={[styles.textoTitulo, { color: theme.onWarningSoft }]}
        >
          {t("inicioReciclador.auditoriaPendienteTitulo")}
        </Text>
      </View>
      <Text style={{ color: theme.onWarningSoft }}>
        {t("inicioReciclador.auditoriaPendienteSubtitulo", { conjunto: nombreConjunto })}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={alAbrir}
        style={[styles.boton, { backgroundColor: theme.warning }]}
      >
        <Text style={[styles.textoBoton, { color: theme.onWarning }]}>
          {t("inicioReciclador.auditarAhora")}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  titulo: { flexDirection: "row", alignItems: "center", gap: 8 },
  textoTitulo: { fontSize: 16, fontWeight: "700", flexShrink: 1 },
  boton: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "700" },
});
