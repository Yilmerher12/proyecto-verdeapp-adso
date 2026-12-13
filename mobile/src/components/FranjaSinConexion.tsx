import { SymbolView } from "expo-symbols";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useSinConexion } from "@/api/conexion";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Franja roja «Sin conexión con el servidor» que se ve mientras las peticiones no reciben respuesta.
// ¿Para qué? Avisar sin esconder lo que ya se cargó: la franja empuja el contenido hacia abajo, no lo tapa, y
//           se quita sola cuando una petición vuelve a funcionar (api/conexion.ts).
// ¿Impacto? Va dentro de Pantalla, justo debajo del encabezado. Tiene un ícono además del color, y
//           accessibilityLiveRegion para que el lector de pantalla la anuncie cuando aparece.
export function FranjaSinConexion() {
  const theme = useTheme();
  const { t } = useTranslation();
  const sinConexion = useSinConexion();

  if (!sinConexion) return null;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.franja, { backgroundColor: theme.error }]}
    >
      <SymbolView
        name={{ ios: "wifi.slash", android: "wifi_off" }}
        tintColor={theme.onAccent}
        size={18}
      />
      <Text style={[styles.texto, { color: theme.onAccent }]}>{t("estados.sinConexion")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  franja: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  texto: { flex: 1, fontSize: 14, fontWeight: "600" },
});
