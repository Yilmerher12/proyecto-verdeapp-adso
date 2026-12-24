import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react-native";

import { IconoNivel } from "@/components/IconoNivel";
import { Espacios } from "@/constants/theme";
import { formatearFecha } from "@/fechas/formato";
import type { AuditoriaConjunto } from "@/hooks/use-auditorias-semana";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La fila de una auditoría: carita, tema y (si se pide) conjunto; a la derecha el nivel escrito y la fecha.
// ¿Para qué? La usan el historial del Reciclador y las listas de Desempeño (issues #931 y #933).
// ¿Impacto? Toda la fila es un botón que abre el detalle y se lee como una sola frase. `mostrarConjunto` en false quita el
//           conjunto y el margen lateral: en Desempeño ya va dentro de la tarjeta de ese conjunto.
export function FilaMiAuditoria({
  auditoria,
  mostrarConjunto = true,
  alAbrir,
}: {
  auditoria: AuditoriaConjunto;
  mostrarConjunto?: boolean;
  alAbrir: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const nivel = auditoria.nivel_desempeno;
  const nombre = t(`desempeno.niveles.${nivel}`);
  const fecha = formatearFecha(auditoria.created_at);
  const detalle = mostrarConjunto ? `${auditoria.nombre_conjunto} · ${fecha}` : fecha;
  return (
    <Pressable
      accessibilityLabel={`${auditoria.tema_educativo}, ${detalle}, ${nombre}`}
      accessibilityRole="button"
      onPress={alAbrir}
      style={[styles.fila, !mostrarConjunto && styles.sinMargen]}
    >
      <IconoNivel nivel={nivel} tamano={32} />
      <View style={styles.texto}>
        <Text style={[styles.fuerte, { color: theme.text }]}>{auditoria.tema_educativo}</Text>
        {mostrarConjunto ? (
          <Text style={[styles.suave, { color: theme.textMuted }]}>
            {auditoria.nombre_conjunto}
          </Text>
        ) : null}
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
  sinMargen: { paddingHorizontal: 0 },
  texto: { flex: 1 },
  derecha: { alignItems: "flex-end" },
  fuerte: { fontWeight: "600" },
  suave: { fontSize: 12 },
});
