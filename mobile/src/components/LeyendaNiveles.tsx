import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";
import { CAMPOS_POR_NIVEL } from "@/desempeno/calculos";
import { IconoNivel } from "@/components/IconoNivel";

// ¿Qué? Leyenda de la gráfica: una carita del color del nivel y el nombre de cada nivel (Bueno, Regular, Malo).
// ¿Para qué? Es `LeyendaNiveles` de la web. El color solo no basta: junto a él van el ícono y el nombre.
// ¿Impacto? Se lee como un grupo con su nombre («Niveles de desempeño»).
export function LeyendaNiveles() {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View accessibilityLabel={t("desempeno.grafica.leyenda")} accessible style={styles.fila}>
      {CAMPOS_POR_NIVEL.map(({ nivel }) => (
        <View key={nivel} style={styles.item}>
          <IconoNivel nivel={nivel} tamano={20} />
          <Text style={{ color: theme.text }}>{t(`desempeno.niveles.${nivel}`)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16, rowGap: 8 },
  item: { flexDirection: "row", alignItems: "center", gap: 6 },
});
