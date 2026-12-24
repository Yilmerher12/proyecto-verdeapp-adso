import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Cuántos pasos de ayuda tiene cada motivo. Los que no están aquí los revisa una persona.
// ¿Para qué? Es el `AyudaMotivo` de la web: antes de enviar, la persona prueba una solución sencilla y puede evitar la
//           consulta. Los textos están adaptados al celular (por ejemplo, «desliza hacia abajo» en vez de «tecla F5»).
// ¿Impacto? Si agregas un motivo con pasos, súmalo aquí y crea `soporte.ayuda.<motivo>.paso1…` en es.json y en.json.
const PASOS_POR_MOTIVO: Record<string, number> = {
  login: 3,
  notificaciones: 3,
  cuenta: 2,
  falla: 3,
  recicladorAuditoria: 3,
};

export const tienePasos = (motivo: string) => motivo in PASOS_POR_MOTIVO;

// ¿Qué? El cuerpo del segundo paso de «Escribir»: los pasos del motivo, numerados y unidos por una línea para que se
//       lean en orden, o el aviso de que lo revisa una persona cuando no hay pasos (incluido «Otros»).
// ¿Impacto? Solo informa: la pregunta y los botones van fijos al pie de la hoja.
export function AyudaMotivo({ motivo }: { motivo: string }) {
  const theme = useTheme();
  const { t } = useTranslation();

  if (!tienePasos(motivo)) {
    return (
      <View style={styles.persona}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t("soporte.ayuda.personaTitulo")}
        </Text>
        <Text style={[styles.texto, { color: theme.textMuted }]}>{t("soporte.ayuda.persona")}</Text>
      </View>
    );
  }

  const cantidad = PASOS_POR_MOTIVO[motivo];
  return (
    <View>
      <Text style={[styles.intro, { color: theme.textMuted }]}>{t("soporte.ayuda.titulo")}</Text>
      {Array.from({ length: cantidad }, (_, i) => {
        const paso = t(`soporte.ayuda.${motivo}.paso${i + 1}`);
        return (
          <View key={paso} accessible accessibilityLabel={`${i + 1}. ${paso}`} style={styles.paso}>
            <View style={styles.guia}>
              <View style={[styles.numero, { backgroundColor: theme.accent }]}>
                <Text style={[styles.cifra, { color: theme.onAccent }]}>{i + 1}</Text>
              </View>
              {i < cantidad - 1 ? (
                <View style={[styles.linea, { backgroundColor: theme.border }]} />
              ) : null}
            </View>
            <Text style={[styles.textoPaso, { color: theme.text }]}>{paso}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  persona: { gap: 6 },
  titulo: { fontSize: 16, fontWeight: "700" },
  texto: { fontSize: 15, lineHeight: 22 },
  intro: { fontSize: 13, marginBottom: 12 },
  paso: { flexDirection: "row", gap: 12 },
  guia: { alignItems: "center", width: 28 },
  numero: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  cifra: { fontSize: 13, fontWeight: "700" },
  linea: { flex: 1, width: 2, marginVertical: 2 },
  textoPaso: { flex: 1, fontSize: 15, lineHeight: 22, paddingTop: 3, paddingBottom: 16 },
});
