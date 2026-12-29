// ¿Qué? «¿Qué falló?» de la auditoría (issue #962): una fila que abre una hoja con las lecciones del tema.
// ¿Para qué? Con 8 lecciones, la lista a la vista alargaría demasiado el formulario.
// ¿Impacto? Es opcional: sin ninguna marcada, los residentes repasan todo el tema.
import { Check } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Boton } from "@/components/Boton";
import { HojaInferior } from "@/components/HojaInferior";
import { Espacios, Medidas } from "@/constants/theme";
import type { Leccion } from "@/hooks/use-temas-auditoria";
import { useTheme } from "@/hooks/use-theme";

export function LeccionesMarcadas({
  lecciones,
  marcadas,
  alCambiar,
  deshabilitado,
}: {
  lecciones: Leccion[];
  marcadas: string[];
  alCambiar: (ids: string[]) => void;
  deshabilitado: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [abierta, setAbierta] = useState(false);
  const resumen = marcadas.length
    ? t("auditorias.form.queFallo.marked", { count: marcadas.length })
    : t("auditorias.form.queFallo.whole");

  return (
    <>
      {/* Misma forma que los otros campos del formulario: etiqueta arriba y caja con borde. */}
      <View style={styles.campo}>
        <Text style={[styles.etiqueta, { color: theme.text }]}>
          {t("auditorias.form.queFallo.title")}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t("auditorias.form.queFallo.title")}: ${resumen}`}
          disabled={deshabilitado}
          onPress={() => setAbierta(true)}
          style={[styles.fila, { backgroundColor: theme.field, borderColor: theme.borderControl }]}
        >
          <Text style={[styles.valor, { color: theme.text }]}>{resumen}</Text>
          <Text accessible={false} style={{ color: theme.textMuted }}>
            ▾
          </Text>
        </Pressable>
      </View>
      <HojaInferior visible={abierta} alCerrar={() => setAbierta(false)} estiloHoja={styles.hoja}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t("auditorias.form.queFallo.title")}
        </Text>
        <Text style={{ color: theme.textMuted }}>{t("auditorias.form.queFallo.hint")}</Text>
        <ScrollView style={styles.lista}>
          {lecciones.map((leccion) => {
            const marcada = marcadas.includes(leccion.id);
            return (
              <Pressable
                key={leccion.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: marcada }}
                onPress={() =>
                  alCambiar(
                    marcada
                      ? marcadas.filter((id) => id !== leccion.id)
                      : [...marcadas, leccion.id],
                  )
                }
                style={styles.opcion}
              >
                <View
                  style={[
                    styles.casilla,
                    { borderColor: theme.accent },
                    marcada && { backgroundColor: theme.accent },
                  ]}
                >
                  {marcada && <Check color={theme.card} size={16} />}
                </View>
                <Text style={[styles.centro, { color: theme.text }]}>{leccion.titulo}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <Boton
          alPresionar={() => setAbierta(false)}
          etiqueta={t("auditorias.form.queFallo.done")}
        />
      </HojaInferior>
    </>
  );
}

const styles = StyleSheet.create({
  // Mismas medidas que la caja de `SelectorConjunto`.
  campo: { gap: Espacios.s, paddingHorizontal: Espacios.l, paddingTop: Espacios.l },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: Medidas.alturaTactil,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
  },
  valor: { flex: 1, fontSize: 16, fontWeight: "600" },
  centro: { flex: 1 },
  titulo: { fontSize: 16, fontWeight: "700" },
  // La hoja no trae márgenes propios. La lista se encoge para que «Listo» quede siempre a la vista.
  hoja: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl, gap: Espacios.s },
  lista: { flexGrow: 0, flexShrink: 1 },
  opcion: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    minHeight: Medidas.alturaTactil,
  },
  casilla: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
});
