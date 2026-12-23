import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El campo «Conjunto» de los formularios «Invitar administrador» y «Asignar conjunto»: la etiqueta arriba, el botón que abre
//       el buscador y una frase de ayuda debajo.
// ¿Para qué? Que se vea igual en los dos (issue #890). Sin localidad sale apagado con «Elige primero una localidad».
// ¿Impacto? Apagado no responde al toque y se anuncia como desactivado.
export function CampoConjunto({
  etiqueta,
  texto,
  sinLocalidad,
  alAbrir,
}: {
  etiqueta: string;
  texto: string;
  sinLocalidad: boolean;
  alAbrir: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: theme.text }]}>{etiqueta}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: sinLocalidad }}
        disabled={sinLocalidad}
        onPress={alAbrir}
        style={[
          styles.campo,
          { backgroundColor: theme.field, borderColor: theme.borderControl },
          sinLocalidad && styles.apagado,
        ]}
      >
        <Text style={{ color: theme.text, fontSize: 16 }}>{texto}</Text>
      </Pressable>
      <Text style={[styles.ayuda, { color: theme.textMuted }]}>
        {t(`adminSistema.campoConjunto.${sinLocalidad ? "primeroLocalidad" : "ayuda"}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 8 },
  etiqueta: { fontSize: 14, fontWeight: "600" },
  campo: {
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  apagado: { opacity: 0.5 },
  ayuda: { fontSize: 13 },
});
