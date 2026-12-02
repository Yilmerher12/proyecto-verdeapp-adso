import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pantalla inicial provisional del proyecto.
// ¿Para qué? Comprobar que la app abre en el teléfono antes de construir las pantallas reales.
// ¿Impacto? Se reemplaza por la pantalla de login en la tarjeta del esqueleto de la app.
//           Ya usa el tema: los colores cambian solos al cambiar el modo del teléfono.
export default function Index() {
  const theme = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={{ color: theme.text }}>VerdeApp</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
