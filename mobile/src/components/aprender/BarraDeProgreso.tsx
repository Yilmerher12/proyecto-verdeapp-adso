import { StyleSheet, View } from "react-native";

import { Radios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export function BarraDeProgreso({ vistos, total }: { vistos: number; total: number }) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: vistos }}
      style={[styles.fondo, { backgroundColor: theme.border }]}
    >
      <View
        style={{
          height: "100%",
          width: `${total ? Math.round((vistos / total) * 100) : 0}%`,
          backgroundColor: theme.accent,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fondo: { height: 8, borderRadius: Radios.pildora, overflow: "hidden" },
});
