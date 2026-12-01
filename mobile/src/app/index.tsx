import { StyleSheet, Text, View } from "react-native";

// ¿Qué? Pantalla inicial provisional del proyecto.
// ¿Para qué? Comprobar que la app abre en el teléfono antes de construir las pantallas reales.
// ¿Impacto? Se reemplaza por la pantalla de login en la tarjeta del esqueleto de la app.
export default function Index() {
  return (
    <View style={styles.container}>
      <Text>VerdeApp</Text>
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
