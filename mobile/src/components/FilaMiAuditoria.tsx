import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react-native";

import { IconoNivel } from "@/components/IconoNivel";
import { Espacios } from "@/constants/theme";
import { formatearFecha } from "@/fechas/formato";
import type { AuditoriaConjunto } from "@/hooks/use-auditorias-semana";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Una fila de «Mis auditorías»: carita, tema y conjunto; a la derecha el nivel escrito y la fecha.
// ¿Para qué? El Reciclador reconoce el resultado de un vistazo (issue #931). No es `FilaAuditoria`: esa la usa Desempeño.
// ¿Impacto? Toda la fila es un botón que abre el detalle y se lee como una sola frase.
export function FilaMiAuditoria({
  auditoria,
  alAbrir,
}: {
  auditoria: AuditoriaConjunto;
  alAbrir: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const nivel = auditoria.nivel_desempeno;
  const nombre = t(`desempeno.niveles.${nivel}`);
  const fecha = formatearFecha(auditoria.created_at);
  return (
    <Pressable
      accessibilityLabel={`${auditoria.tema_educativo}, ${auditoria.nombre_conjunto} · ${fecha}, ${nombre}`}
      accessibilityRole="button"
      onPress={alAbrir}
      style={styles.fila}
    >
      <IconoNivel nivel={nivel} tamano={32} />
      <View style={styles.texto}>
        <Text style={[styles.fuerte, { color: theme.text }]}>{auditoria.tema_educativo}</Text>
        <Text style={[styles.suave, { color: theme.textMuted }]}>{auditoria.nombre_conjunto}</Text>
      </View>
      <View style={styles.derecha}>
        <Text style={[styles.fuerte, { color: theme.text }]}>{nombre}</Text>
        <Text style={[styles.suave, { color: theme.textMuted }]}>{fecha}</Text>
      </View>
      <ChevronRight size={16} color={theme.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    minHeight: 56,
    padding: Espacios.m,
  },
  texto: { flex: 1 },
  derecha: { alignItems: "flex-end" },
  fuerte: { fontWeight: "600" },
  suave: { fontSize: 12 },
});
