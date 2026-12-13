import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { Pantalla } from "@/components/Pantalla";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pantalla de relleno de los botones de la barra que todavía no tienen su contenido.
// ¿Para qué? La barra de cada rol ya tiene todos sus botones; cada pantalla real la reemplaza cuando se construya
//           (issues de cada rol).
// ¿Impacto? Cada archivo de ruta hace `export { default } from` este componente; al construir la pantalla real
//           se cambia solo ese archivo.
export default function PantallaEnConstruccion() {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Pantalla>
      <View style={styles.container}>
        <Text style={{ color: theme.textMuted }}>{t("navegacion.enConstruccion")}</Text>
      </View>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
});
