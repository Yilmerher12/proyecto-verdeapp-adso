import { ScrollView, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { useSesion } from "@/auth/SesionProvider";
import { Pantalla } from "@/components/Pantalla";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Inicio del Residente: un saludo de una línea y, debajo, las tarjetas «Reportar SHUT lleno» y «Mi conjunto».
// ¿Para qué? Es el panel del Residente de la web adaptado al celular (prototipo-pantallas-residente-movil.md, sección 3).
//           La lista de notificaciones que la web trae aquí vive en la campana del encabezado.
// ¿Impacto? Las tarjetas se suman en los siguientes pasos del issue #788. La pantalla es un ScrollView para que, con letra
//           grande o en un teléfono pequeño, nada quede fuera de alcance.
export default function InicioResidente() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { perfil } = useSesion();

  return (
    <Pantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        style={{ backgroundColor: theme.background }}
      >
        <Text accessibilityRole="header" style={[styles.saludo, { color: theme.text }]}>
          {t("inicioResidente.saludo", { nombre: perfil?.first_name ?? "" })}
        </Text>
      </ScrollView>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 14 },
  saludo: { fontSize: 22, fontWeight: "700" },
});
