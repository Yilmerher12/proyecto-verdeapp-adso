import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { porcentajeRegistrado, type ConjuntoAdministrado } from "@/admin-conjunto/cobertura";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La tarjeta de un conjunto en la lista del Inicio: nombre, dirección y localidad, el porcentaje de apartamentos
//       registrados y cuántos avisos nuevos tiene. Toda la tarjeta es un botón que abre el detalle.
// ¿Para qué? Es `TarjetaConjunto.tsx` de la web en versión de lista (sección 3 del prototipo del Administrador de Conjunto): el
//           detalle no se abre dentro de la tarjeta sino en su propia pantalla.
// ¿Impacto? Los avisos nuevos van con ícono y texto, no solo con color. Sin total de apartamentos definido no se muestra el
//           porcentaje. La tarjeta se lee entera y mide más de 44 px.
export function TarjetaConjuntoAdmin({
  conjunto,
  sinLeer,
  alAbrir,
}: {
  conjunto: ConjuntoAdministrado;
  sinLeer: number;
  alAbrir: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const porcentaje = porcentajeRegistrado(conjunto);
  const textoPorcentaje =
    porcentaje === null ? null : t("inicioAdminConjunto.registrado", { pct: porcentaje });
  const textoAvisos =
    sinLeer > 0 ? t("inicioAdminConjunto.avisosNuevos", { count: sinLeer }) : null;
  const direccion = `${conjunto.direccion} — ${conjunto.nombre_localidad}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[conjunto.nombre_conjunto, direccion, textoPorcentaje, textoAvisos]
        .filter(Boolean)
        .join(", ")}
      onPress={alAbrir}
      style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}
    >
      <View style={styles.texto}>
        <Text style={[styles.nombre, { color: theme.text }]}>{conjunto.nombre_conjunto}</Text>
        <Text style={{ color: theme.textMuted }}>{direccion}</Text>
        <View style={styles.pastillas}>
          {textoPorcentaje ? (
            <Text style={[styles.pastilla, { color: theme.text, backgroundColor: theme.inset }]}>
              {textoPorcentaje}
            </Text>
          ) : null}
          {textoAvisos ? (
            <View style={[styles.pastilla, styles.avisos, { backgroundColor: theme.warningSoft }]}>
              <SymbolView
                name={{ ios: "bell.fill", android: "notifications" }}
                size={12}
                tintColor={theme.onWarningSoft}
              />
              <Text style={{ color: theme.onWarningSoft, fontSize: 12, fontWeight: "700" }}>
                {textoAvisos}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <SymbolView
        name={{ ios: "chevron.right", android: "chevron_right" }}
        size={16}
        tintColor={theme.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    minHeight: 72,
  },
  texto: { flex: 1, gap: 4 },
  nombre: { fontSize: 16, fontWeight: "700" },
  pastillas: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  pastilla: {
    fontSize: 12,
    fontWeight: "600",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  avisos: { flexDirection: "row", alignItems: "center", gap: 4 },
});
