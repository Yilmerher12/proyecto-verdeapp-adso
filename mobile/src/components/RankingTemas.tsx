import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { EstadoVacio } from "@/components/EstadosComunes";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import {
  CAMPOS_POR_NIVEL,
  rankingTemas,
  regularOMalo,
  totalTema,
  type TemaDesempeno,
} from "@/desempeno/calculos";
import { NIVELES } from "@/desempeno/niveles";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Ranking de temas de la pestaña «Por tema»: arriba el que más auditorías Regular o Malo tiene; cada uno con su frase,
//       una barra de colores en proporción y cuántas salieron de cada nivel.
// ¿Para qué? Decir qué hay que reforzar en el conjunto (issue #933).
// ¿Impacto? Cada tema se lee entero. Las cifras van escritas con el nombre del nivel: el color no es la única señal.
export function RankingTemas({ temas }: { temas: TemaDesempeno[] }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const ordenados = rankingTemas(temas);

  return (
    <View style={styles.bloque}>
      <Text style={[styles.pista, { color: theme.textMuted }]}>{t("desempeno.temas.pista")}</Text>
      {ordenados.length === 0 ? (
        <EstadoVacio titulo={t("desempeno.temas.sinTemas")} mensaje={t("desempeno.temas.vacio")} />
      ) : (
        ordenados.map((tema) => {
          const malas = regularOMalo(tema);
          return (
            <View
              key={tema.tema}
              accessible
              accessibilityLabel={descripcion(t, tema)}
              style={[styles.tema, { borderTopColor: theme.border }]}
            >
              <Text style={[styles.nombre, { color: theme.text }]}>{tema.tema}</Text>
              <Text style={{ color: theme.textMuted }}>
                {malas > 0
                  ? t("desempeno.temas.regularOMalo", { cantidad: malas, total: totalTema(tema) })
                  : t("desempeno.temas.sinRegularNiMalo", { total: totalTema(tema) })}
              </Text>
              <View style={styles.barra}>
                {CAMPOS_POR_NIVEL.map(({ nivel, campo }) => (
                  <View
                    key={nivel}
                    style={{ flex: tema[campo], backgroundColor: theme[NIVELES[nivel].relleno] }}
                  />
                ))}
              </View>
              <Text style={[styles.pista, { color: theme.textMuted }]}>
                {CAMPOS_POR_NIVEL.map(
                  ({ nivel, campo }) => `${t(`desempeno.niveles.${nivel}`)} ${tema[campo]}`,
                ).join(" · ")}
              </Text>
            </View>
          );
        })
      )}
    </View>
  );
}

function descripcion(
  t: (clave: string, opciones?: Record<string, unknown>) => string,
  tema: TemaDesempeno,
) {
  return t("desempeno.temas.descripcionTema", {
    tema: tema.tema,
    cantidad: regularOMalo(tema),
    total: totalTema(tema),
    bueno: tema.bueno,
    regular: tema.regular,
    malo: tema.malo,
  });
}

const styles = StyleSheet.create({
  bloque: { gap: Espacios.s },
  pista: { fontSize: 12 },
  tema: { gap: Espacios.xs, borderTopWidth: Medidas.lineaFina, paddingTop: Espacios.s },
  nombre: { fontWeight: "700" },
  barra: { flexDirection: "row", height: 8, borderRadius: Radios.pildora, overflow: "hidden" },
});
