import { useRef } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useTranslation } from "react-i18next";
import Svg, { Rect, Text as SvgText } from "react-native-svg";

import { useTheme } from "@/hooks/use-theme";
import {
  CAMPOS_POR_NIVEL,
  rangoSemana,
  totalSemana,
  type SemanaDesempeno,
} from "@/desempeno/calculos";
import { NIVELES } from "@/desempeno/niveles";

// ¿Qué? Gráfica de barras apiladas del desempeño semanal: una barra por semana, con la cantidad de auditorías Bueno,
//       Regular y Malo escrita dentro de cada tramo, y debajo el rótulo de la semana.
// ¿Para qué? Es `GraficaDesempenoSemanal` de la web (hecha con recharts), dibujada con react-native-svg porque solo hay
//           un tipo de gráfica y no vale una librería de gráficas completa (investigación #768). La usan el Residente y,
//           después, el Administrador de Conjunto.
// ¿Impacto? Accesibilidad: las barras son un dibujo y los lectores de pantalla no las leen, así que lo que se enfoca es el
//           rótulo de cada semana (un botón con su descripción completa y `selected`). El color nunca es la única señal:
//           cada tramo lleva su número y la leyenda trae ícono y nombre. Sin animación. Se desliza hacia un lado y abre en
//           la semana en curso (la última). Cada columna mide 72 px, así que en 375 px caben unas cinco y no se cortan los
//           rótulos.
const ANCHO_SEMANA = 72;
const ANCHO_BARRA = 40;
const ALTO_BARRAS = 200;
// ¿Qué? Alto mínimo de un tramo para que quepa su número (el tamaño de letra del número es 12).
const ALTO_MINIMO_PARA_NUMERO = 18;

export function GraficaDesempenoSemanal({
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
  const desplazable = useRef<ScrollViewInstance>(null);
  const ultimoLunes = semanas[semanas.length - 1]?.lunes;
  const maximo = Math.max(1, ...semanas.map(totalSemana));
  const alturaPorAuditoria = (ALTO_BARRAS - 8) / maximo;

  return (
    <ScrollView
      ref={desplazable}
      horizontal
      onContentSizeChange={() => desplazable.current?.scrollToEnd({ animated: false })}
      showsHorizontalScrollIndicator
    >
      {semanas.map((semana) => {
        const { desde, hasta } = rangoSemana(semana.lunes, i18n.language);
        const enCurso = semana.lunes === ultimoLunes;
        const activa = semana.lunes === seleccionada;
        const descripcion = t(
          enCurso
            ? "desempeno.grafica.descripcionBarraEnCurso"
            : "desempeno.grafica.descripcionBarra",
          { desde, hasta, bueno: semana.bueno, regular: semana.regular, malo: semana.malo },
        );
        let base = ALTO_BARRAS;

        return (
          <View key={semana.lunes} style={styles.columna}>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.barras}
            >
              <Svg width={ANCHO_SEMANA} height={ALTO_BARRAS}>
                <Rect
                  x={4}
                  y={ALTO_BARRAS - 1}
                  width={ANCHO_SEMANA - 8}
                  height={1}
                  fill={theme.border}
                />
                {CAMPOS_POR_NIVEL.map(({ nivel, campo }) => {
                  const cantidad = semana[campo];
                  if (cantidad === 0) return null;
                  const alto = cantidad * alturaPorAuditoria;
                  base -= alto;
                  const y = base;
                  const { relleno } = NIVELES[nivel];
                  return (
                    <Rect
                      key={nivel}
                      x={(ANCHO_SEMANA - ANCHO_BARRA) / 2}
                      y={y}
                      width={ANCHO_BARRA}
                      height={alto}
                      fill={theme[relleno]}
                      onPress={() => alSeleccionar(semana.lunes)}
                      stroke={theme.card}
                      strokeWidth={1}
                    />
                  );
                })}
                {(() => {
                  // ¿Qué? Los números van aparte, encima de todos los tramos, para que ningún tramo tape a otro.
                  let arriba = ALTO_BARRAS;
                  return CAMPOS_POR_NIVEL.map(({ nivel, campo }) => {
                    const cantidad = semana[campo];
                    if (cantidad === 0) return null;
                    const alto = cantidad * alturaPorAuditoria;
                    arriba -= alto;
                    if (alto < ALTO_MINIMO_PARA_NUMERO) return null;
                    return (
                      <SvgText
                        key={nivel}
                        x={ANCHO_SEMANA / 2}
                        y={arriba + alto / 2 + 4}
                        fill={theme[NIVELES[nivel].numero]}
                        fontSize={12}
                        fontWeight="bold"
                        textAnchor="middle"
                        onPress={() => alSeleccionar(semana.lunes)}
                      >
                        {String(cantidad)}
                      </SvgText>
                    );
                  });
                })()}
              </Svg>
            </View>

            <Pressable
              accessibilityLabel={descripcion}
              accessibilityRole="button"
              accessibilityState={{ selected: activa }}
              onPress={() => alSeleccionar(semana.lunes)}
              style={styles.rotulo}
            >
              <View
                style={[styles.raya, { backgroundColor: activa ? theme.accent : "transparent" }]}
              />
              <Text
                style={[
                  styles.textoRotulo,
                  { color: theme.text, fontWeight: activa ? "700" : "500" },
                ]}
              >
                {desde}
              </Text>
              <Text
                style={[
                  styles.textoRotulo,
                  { color: theme.text, fontWeight: activa ? "700" : "500" },
                ]}
              >
                {t("desempeno.grafica.hastaLinea", { hasta })}
              </Text>
              {enCurso && (
                <Text style={[styles.textoRotulo, { color: theme.link, fontWeight: "600" }]}>
                  {t("desempeno.grafica.enCurso")}
                </Text>
              )}
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  columna: { width: ANCHO_SEMANA },
  barras: { height: ALTO_BARRAS },
  rotulo: { minHeight: 64, alignItems: "center", paddingTop: 4, paddingHorizontal: 2 },
  raya: { width: 40, height: 3, borderRadius: 2, marginBottom: 4 },
  textoRotulo: { fontSize: 11, textAlign: "center" },
});
