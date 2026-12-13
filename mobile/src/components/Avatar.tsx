import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { urlDeArchivo } from "@/api/archivos";
import type { Perfil } from "@/auth/SesionProvider";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La foto de la persona en un círculo, o sus iniciales si no tiene foto o la ruta no es segura.
// ¿Para qué? La usan «Cuenta» y el perfil; así la regla de seguridad de `urlDeArchivo` y el dibujo de las
//           iniciales viven en un solo lugar.
// ¿Impacto? Es decorativa: el nombre ya va escrito al lado, por eso se oculta a los lectores de pantalla.
export function Avatar({
  perfil,
  tamano,
}: {
  perfil: Pick<Perfil, "first_name" | "last_name" | "foto_perfil_url"> | null;
  tamano: number;
}) {
  const theme = useTheme();
  const urlFoto = urlDeArchivo(perfil?.foto_perfil_url);
  const iniciales = `${perfil?.first_name?.[0] ?? ""}${perfil?.last_name?.[0] ?? ""}`.toUpperCase();
  const circulo = { width: tamano, height: tamano, borderRadius: tamano / 2 };

  return urlFoto ? (
    <Image
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      source={{ uri: urlFoto }}
      style={[circulo, { backgroundColor: theme.inset }]}
    />
  ) : (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[circulo, styles.iniciales, { backgroundColor: theme.accent }]}
    >
      <Text style={{ color: theme.onAccent, fontSize: tamano / 3, fontWeight: "600" }}>
        {iniciales}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  iniciales: { alignItems: "center", justifyContent: "center" },
});
