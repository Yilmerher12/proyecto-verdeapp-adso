import { StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";
import { CAMPOS_POR_NIVEL } from "@/desempeno/calculos";
import { NIVELES } from "@/desempeno/niveles";

// ¿Qué? Leyenda de la gráfica: un cuadrito de color, un ícono y el nombre de cada nivel (Bueno, Regular, Malo).
// ¿Para qué? Es `LeyendaNiveles` de la web. El color solo no basta: junto a él van el ícono y el nombre.
// ¿Impacto? Se lee como un grupo con su nombre («Niveles de desempeño»).
export function LeyendaNiveles() {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View accessibilityLabel={t("desempeno.grafica.leyenda")} accessible style={styles.fila}>
      {CAMPOS_POR_NIVEL.map(({ nivel }) => (
        <View key={nivel} style={styles.item}>
          <View style={[styles.muestra, { backgroundColor: theme[NIVELES[nivel].relleno] }]} />
          <SymbolView name={NIVELES[nivel].icono} size={18} tintColor={theme.text} />
          <Text style={{ color: theme.text }}>{t(`desempeno.niveles.${nivel}`)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16, rowGap: 8 },
  item: { flexDirection: "row", alignItems: "center", gap: 6 },
  muestra: { width: 12, height: 12, borderRadius: 3 },
});
