import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useTranslation } from "react-i18next";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Rect, Text as SvgText } from "react-native-svg";

import { IconoNivel } from "@/components/IconoNivel";
import { Curvas, Retrasos, Tiempos } from "@/constants/animaciones";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import { useTheme } from "@/hooks/use-theme";
import {
  CAMPOS_POR_NIVEL,
  rangoSemana,
  totalSemana,
  type SemanaDesempeno,
} from "@/desempeno/calculos";
import { NIVELES } from "@/desempeno/niveles";

// ¿Qué? Gráfica de barras apiladas del desempeño semanal (una barra por semana, con el número dentro de cada tramo) y,
//       debajo, la franja con las cifras de la semana elegida.
// ¿Para qué? Es la gráfica del Residente y del Administrador de Conjunto, dibujada con react-native-svg (investigación #768).
//           La franja dice qué es cada color, por eso no hay leyenda ni tabla (issue #933).
// ¿Impacto? Cada columna mide al menos 56 px: si no caben, se desliza hacia un lado (sin barra a la
//           vista) y abre en la semana en curso; si sobran, se reparten el ancho. Las barras son un dibujo y los lectores
//           de pantalla no las leen: lo que se enfoca es el rótulo de cada semana (un botón con su descripción completa y
//           `selected`). El color nunca es la única señal: cada tramo lleva su número y la franja su carita. Las barras crecen
//           desde abajo, una tras otra (issue #860; con «Reducir movimiento» salen ya crecidas).
// ¿Qué? Ancho que se usa hasta que la pantalla diga cuánto hay de verdad.
const ANCHO_INICIAL = 320;
const ANCHO_BARRA_MAXIMO = 40;
// ¿Qué? Con menos, las barras quedan amontonadas y la fecha no cabe en una línea.
const COLUMNA_MINIMA = 56;
const ALTO_BARRAS = 150;
// ¿Qué? Alto mínimo de un tramo para que quepa su número (el tamaño de letra del número es 12).
const ALTO_MINIMO_PARA_NUMERO = 18;

// ¿Qué? El dibujo de la barra de una semana, que crece desde abajo al aparecer; la de la semana siguiente empieza un poco después.
// ¿Para qué? Que las barras «se levanten» una tras otra en vez de aparecer de golpe (600 ms cada una).
// ¿Impacto? Es solo el marco: el dibujo y lo que lee el lector de pantalla no cambian. Con «Reducir movimiento» nace crecida.
function BarraQueCrece({ indice, children }: { indice: number; children: ReactNode }) {
  const sinMovimiento = useReducirMovimiento();
  const crecimiento = useSharedValue(sinMovimiento ? 1 : 0);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scaleY: crecimiento.get() }] }));

  useEffect(() => {
    crecimiento.set(
      sinMovimiento
        ? 1
        : withDelay(
            indice * Retrasos.barra,
            withTiming(1, { duration: Tiempos.barra, easing: Curvas.salida }),
          ),
    );
  }, [crecimiento, indice, sinMovimiento]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.barras, estilo]}
      testID="barra-semana"
    >
      {children}
    </Animated.View>
  );
}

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
  const [ancho, setAncho] = useState(ANCHO_INICIAL);
  const desplazable = useRef<ScrollViewInstance>(null);
  const ultimoLunes = semanas[semanas.length - 1]?.lunes;
  const maximo = Math.max(1, ...semanas.map(totalSemana));
  const alturaPorAuditoria = (ALTO_BARRAS - 8) / maximo;
  const columna = Math.max(COLUMNA_MINIMA, ancho / Math.max(1, semanas.length));
  const anchoBarra = Math.min(ANCHO_BARRA_MAXIMO, columna - 4);
  const elegida = semanas.find((s) => s.lunes === seleccionada);

  return (
    <View style={styles.todo}>
      <ScrollView
        ref={desplazable}
        horizontal
        onContentSizeChange={() => desplazable.current?.scrollToEnd({ animated: false })}
        onLayout={(evento) => setAncho(evento.nativeEvent.layout.width)}
        showsHorizontalScrollIndicator={false}
      >
        {semanas.map((semana, indice) => {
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
            <View key={semana.lunes} style={{ width: columna }}>
              <BarraQueCrece indice={indice}>
                <Svg width={columna} height={ALTO_BARRAS}>
                  <Rect
                    x={1}
                    y={ALTO_BARRAS - 1}
                    width={columna - 2}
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
                        x={(columna - anchoBarra) / 2}
                        y={y}
                        width={anchoBarra}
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
                          x={columna / 2}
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
              </BarraQueCrece>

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
                  numberOfLines={1}
                  style={[
                    styles.textoRotulo,
                    { color: theme.text, fontWeight: activa ? "700" : "500" },
                  ]}
                >
                  {desde.replace(" de ", " ")}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
      {elegida ? <FranjaDeSemana semana={elegida} /> : null}
    </View>
  );
}

// ¿Qué? Las cifras de la semana elegida: «Del 14 dic al 20 dic» y, por nivel, su carita y cuántas salieron.
function FranjaDeSemana({ semana }: { semana: SemanaDesempeno }) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const titulo = t("auditorias.semanaRango", rangoSemana(semana.lunes, i18n.language));
  const cifras = CAMPOS_POR_NIVEL.map(
    ({ nivel, campo }) => `${t(`desempeno.niveles.${nivel}`)} ${semana[campo]}`,
  );
  return (
    <View
      accessible
      accessibilityLabel={`${titulo}: ${cifras.join(", ")}`}
      accessibilityLiveRegion="polite"
      style={[styles.franja, { backgroundColor: theme.inset }]}
      testID="franja-semana"
    >
      <Text style={[styles.tituloFranja, { color: theme.text }]}>{titulo}</Text>
      {CAMPOS_POR_NIVEL.map(({ nivel, campo }) => (
        <View key={nivel} style={styles.cifra}>
          <IconoNivel nivel={nivel} tamano={18} />
          <Text style={{ color: theme.text, fontWeight: "600" }}>{semana[campo]}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  todo: { gap: 8 },
  franja: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, padding: 10 },
  tituloFranja: { flex: 1, fontWeight: "700" },
  cifra: { flexDirection: "row", alignItems: "center", gap: 4 },
  barras: { height: ALTO_BARRAS, transformOrigin: "bottom" },
  rotulo: { minHeight: 48, alignItems: "center", paddingTop: 4 },
  raya: { width: 20, height: 3, borderRadius: 2, marginBottom: 4 },
  textoRotulo: { fontSize: 11, textAlign: "center" },
});
