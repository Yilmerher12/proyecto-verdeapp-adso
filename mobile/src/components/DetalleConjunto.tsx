import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { ConjuntoAdministrado } from "@/admin-conjunto/cobertura";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El detalle de un conjunto que administra la persona: su nombre y dirección, y debajo las pestañas «Resumen», «Avisos» y
//       «Recicladores».
// ¿Para qué? Se muestra directo en el Inicio cuando administra un solo conjunto, y en su propia pantalla cuando elige uno de la
//           lista (sección 3.1 del prototipo del Administrador de Conjunto).
// ¿Impacto? Es el esqueleto: las pestañas se llenan en los siguientes pasos del issue #795 y en el #796. No trae su propio
//           ScrollView ni margen: la pantalla que lo muestra ya los tiene (el Inicio y `conjunto.tsx`).
export function DetalleConjunto({ conjunto }: { conjunto: ConjuntoAdministrado }) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.contenido}>
      <Text accessibilityRole="header" style={[styles.nombre, { color: theme.text }]}>
        {conjunto.nombre_conjunto}
      </Text>
      <Text style={{ color: theme.textMuted }}>
        {conjunto.direccion} — {conjunto.nombre_localidad}
      </Text>
      <Text style={{ color: theme.textMuted }}>{t("navegacion.enConstruccion")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: 8 },
  nombre: { fontSize: 22, fontWeight: "700" },
});
