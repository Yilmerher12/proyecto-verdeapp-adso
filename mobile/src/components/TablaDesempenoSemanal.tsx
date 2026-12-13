import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";
import {
  CAMPOS_POR_NIVEL,
  rangoSemana,
  totalSemana,
  type SemanaDesempeno,
} from "@/desempeno/calculos";

// ¿Qué? «Ver como tabla»: los mismos datos de la gráfica en una tabla, una fila por semana con Bueno, Regular, Malo y
//       Total. El rótulo de cada semana es un botón que la selecciona.
// ¿Para qué? Es `TablaDesempenoSemanal` de la web: una alternativa que no depende de ver un dibujo ni de distinguir colores.
// ¿Impacto? Cada fila se lee entera («Semana del 7 dic al 13 dic: Bueno 3, Regular 1, Malo 0, Total 4»). Los números van
//           alineados a la derecha con ancho fijo.
export function TablaDesempenoSemanal({
  semanas,
  seleccionada,
  alSeleccionar,
}: {
  semanas: SemanaDesempeno[];
  seleccionada: string | null;
  alSeleccionar: (lunes: string) => void;
}) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const ultimoLunes = semanas[semanas.length - 1]?.lunes;

  return (
    <View accessibilityLabel={t("desempeno.grafica.tablaCaption")}>
      <View style={[styles.fila, { borderBottomColor: theme.border }]}>
        <Text style={[styles.semana, styles.encabezado, { color: theme.textMuted }]}>
          {t("desempeno.grafica.tablaSemana")}
        </Text>
        {CAMPOS_POR_NIVEL.map(({ nivel }) => (
          <Text key={nivel} style={[styles.numero, styles.encabezado, { color: theme.textMuted }]}>
            {t(`desempeno.niveles.${nivel}`)}
          </Text>
        ))}
        <Text style={[styles.numero, styles.encabezado, { color: theme.textMuted }]}>
          {t("desempeno.grafica.tablaTotal")}
        </Text>
      </View>
      {semanas.map((semana) => {
        const { desde, hasta } = rangoSemana(semana.lunes, i18n.language);
        const activa = semana.lunes === seleccionada;
        const total = totalSemana(semana);
        return (
          <View key={semana.lunes} style={[styles.fila, { borderBottomColor: theme.border }]}>
            <Pressable
              accessibilityLabel={t("desempeno.grafica.descripcionFila", {
                desde,
                hasta,
                bueno: semana.bueno,
                regular: semana.regular,
                malo: semana.malo,
                total,
              })}
              accessibilityRole="button"
              accessibilityState={{ selected: activa }}
              onPress={() => alSeleccionar(semana.lunes)}
              style={styles.semana}
            >
              <Text
                style={{
                  color: theme.link,
                  fontWeight: activa ? "700" : "500",
                  textDecorationLine: "underline",
                }}
              >
                {t("desempeno.grafica.rango", { desde, hasta })}
                {semana.lunes === ultimoLunes ? ` (${t("desempeno.grafica.enCurso")})` : ""}
              </Text>
            </Pressable>
            {CAMPOS_POR_NIVEL.map(({ nivel, campo }) => (
              <Text key={nivel} style={[styles.numero, { color: theme.text }]}>
                {semana[campo]}
              </Text>
            ))}
            <Text style={[styles.numero, { color: theme.text, fontWeight: "700" }]}>{total}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", alignItems: "center", borderBottomWidth: 1, minHeight: 44 },
  semana: { flex: 1, minHeight: 44, justifyContent: "center", paddingRight: 8 },
  numero: { width: 54, textAlign: "right" },
  encabezado: { fontSize: 12, fontWeight: "700" },
});
