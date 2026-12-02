import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pantalla inicial provisional del proyecto.
// ¿Para qué? Comprobar que la app abre en el teléfono antes de construir las pantallas reales.
// ¿Impacto? Se reemplaza por la pantalla de login en la tarjeta del esqueleto de la app.
//           Ya usa el tema (los colores cambian solos con el modo del teléfono) y las traducciones
//           (el subtítulo cambia solo con el idioma del teléfono).
export default function Index() {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={{ color: theme.text }}>VerdeApp</Text>
      <Text style={[styles.subtitle, { color: theme.textMuted }]}>{t("auth.login.subtitle")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  subtitle: {
    marginTop: 8,
    textAlign: "center",
  },
});
