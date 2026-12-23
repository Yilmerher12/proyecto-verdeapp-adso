import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { Boton } from "@/components/Boton";
import { EstadoVacio } from "@/components/EstadosComunes";
import { LeyendaNiveles } from "@/components/LeyendaNiveles";
import {
  CAMPOS_POR_NIVEL,
  rankingTemas,
  regularOMalo,
  totalTema,
  type TemaDesempeno,
} from "@/desempeno/calculos";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Ranking de temas de la pestaña «Por tema»: arriba el que más auditorías Regular o Malo tiene, con sus cifras por
//       nivel. «Ver como tabla» lo cambia por una tabla con las mismas cifras.
// ¿Para qué? Es `RankingTemas` de la web: decir qué hay que reforzar en el conjunto.
// ¿Impacto? Cada tema se lee entero («Plástico: Regular o Malo 3 de 7. Bueno 4, Regular 2, Malo 1»). Con pocos datos es
//           una pista, no una conclusión: el texto de ayuda lo dice.
export function RankingTemas({ temas }: { temas: TemaDesempeno[] }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [comoTabla, setComoTabla] = useState(false);
  const ordenados = rankingTemas(temas);

  return (
    <View style={styles.bloque}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t("desempeno.temas.titulo")}
      </Text>
      <Text style={[styles.pista, { color: theme.textMuted }]}>{t("desempeno.temas.pista")}</Text>

      {ordenados.length === 0 ? (
        <EstadoVacio titulo={t("desempeno.temas.sinTemas")} mensaje={t("desempeno.temas.vacio")} />
      ) : (
        <>
          <Boton
            alPresionar={() => setComoTabla((v) => !v)}
            etiqueta={
              comoTabla ? t("desempeno.temas.verComoLista") : t("desempeno.temas.verComoTabla")
            }
            variante="secundario"
          />

          {comoTabla ? null : (
            <>
              <Text style={[styles.pista, { color: theme.textMuted }]}>
                {t("desempeno.temas.leyendaNumeros")}
              </Text>
              <LeyendaNiveles />
            </>
          )}

          {comoTabla ? (
            <View accessibilityLabel={t("desempeno.temas.tablaCaption")}>
              <View style={[styles.fila, { borderBottomColor: theme.border }]}>
                <Text style={[styles.tema, styles.encabezado, { color: theme.textMuted }]}>
                  {t("desempeno.temas.columnaTema")}
                </Text>
                {CAMPOS_POR_NIVEL.map(({ nivel }) => (
                  <Text
                    key={nivel}
                    style={[styles.numero, styles.encabezado, { color: theme.textMuted }]}
                  >
                    {t(`desempeno.niveles.${nivel}`)}
                  </Text>
                ))}
              </View>
              {ordenados.map((tema) => (
                <View
                  key={tema.tema}
                  accessible
                  accessibilityLabel={descripcion(t, tema)}
                  style={[styles.fila, { borderBottomColor: theme.border }]}
                >
                  <Text style={[styles.tema, { color: theme.text }]}>{tema.tema}</Text>
                  {CAMPOS_POR_NIVEL.map(({ nivel, campo }) => (
                    <Text key={nivel} style={[styles.numero, { color: theme.text }]}>
                      {tema[campo]}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          ) : (
            ordenados.map((tema) => {
              const malas = regularOMalo(tema);
              return (
                <View
                  key={tema.tema}
                  accessible
                  accessibilityLabel={descripcion(t, tema)}
                  style={[styles.fila, { borderBottomColor: theme.border }]}
                >
                  <View style={styles.tema}>
                    <Text style={{ color: theme.text }}>{tema.tema}</Text>
                    <Text style={[styles.pista, { color: theme.textMuted, fontWeight: "600" }]}>
                      {malas > 0
                        ? t("desempeno.temas.regularOMalo", {
                            cantidad: malas,
                            total: totalTema(tema),
                          })
                        : t("desempeno.temas.sinRegularNiMalo", { total: totalTema(tema) })}
                    </Text>
                  </View>
                  <Text style={{ color: theme.text, fontWeight: "600" }}>
                    {CAMPOS_POR_NIVEL.map(({ campo }) => tema[campo]).join(" · ")}
                  </Text>
                </View>
              );
            })
          )}
        </>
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
  bloque: { gap: 8 },
  titulo: { fontSize: 17, fontWeight: "700" },
  pista: { fontSize: 12 },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 52,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  tema: { flex: 1 },
  numero: { width: 54, textAlign: "right" },
  encabezado: { fontSize: 12, fontWeight: "700" },
});
