import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El pie de una lista con scroll infinito: el círculo de «cargando más», el aviso con «Reintentar» si falló cargar más, y
//       al final el contador «Mostrando N de T».
// ¿Para qué? Lo usan `ListaPaginada` y el panel de Desempeño (issue #843), que arma su propia lista para que la parte de arriba no
//           se reconstruya al cambiar de pestaña. Así los dos muestran exactamente el mismo pie.
// ¿Impacto? Es solo dibujo: quien lo usa le pasa el estado que sale de `usePaginado`.
export function PieDeLista({
  cargandoMas,
  errorMas,
  hayMas,
  mostrando,
  alReintentar,
}: {
  cargandoMas: boolean;
  errorMas: boolean;
  hayMas: boolean;
  mostrando: string;
  alReintentar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.pie}>
      {cargandoMas && <ActivityIndicator color={theme.accent} />}
      {errorMas && (
        <>
          <Text style={{ color: theme.textMuted }}>{t("lista.noSePudoCargarMas")}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={alReintentar}
            style={[styles.reintentar, { borderColor: theme.borderControl }]}
          >
            <Text style={{ color: theme.text }}>{t("estados.reintentar")}</Text>
          </Pressable>
        </>
      )}
      {!hayMas && !cargandoMas && !errorMas && (
        <Text style={{ color: theme.textMuted }}>{mostrando}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pie: { alignItems: "center", gap: 8, padding: 16 },
  reintentar: {
    minHeight: 44,
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
  },
});
