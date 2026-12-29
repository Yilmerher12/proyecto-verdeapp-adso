// ¿Qué? El anillo con la nota, el título según los aciertos y el confeti al aprobar.
// ¿Para qué? Los mismos cuatro niveles y textos de la web.
// ¿Impacto? Con «Reducir movimiento» el anillo sale completo y no hay confeti.
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { useTranslation } from "react-i18next";

import type { Resultado } from "@/aprender/api";
import { Anillo, Curvas, Retrasos, Tiempos } from "@/constants/animaciones";
import { Espacios } from "@/constants/theme";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import { useTheme } from "@/hooks/use-theme";

const CirculoAnimado = Animated.createAnimatedComponent(Circle);
const RADIO = 62;
const VUELTA = 2 * Math.PI * RADIO;

function Papelito({ i, color }: { i: number; color: string }) {
  const caida = useSharedValue(0);
  const estilo = useAnimatedStyle(() => ({
    opacity: 1 - caida.get(),
    transform: [{ translateY: caida.get() * 260 }, { rotate: `${caida.get() * 360}deg` }],
  }));
  useEffect(() => {
    caida.set(withDelay((i % 6) * 90, withTiming(1, { duration: Tiempos.hoja * 5 })));
  }, [caida, i]);
  return (
    <Animated.View
      style={[styles.papelito, { left: `${(i * 41) % 100}%`, backgroundColor: color }, estilo]}
    />
  );
}

export function ResultadoDelQuiz({ resultado }: { resultado: Resultado }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const quieto = useReducirMovimiento();
  const { aciertos, total, aprobado, temas_fallados } = resultado;
  const faltaron = total - aciertos;
  const nivel = aprobado
    ? "aprobado"
    : faltaron === 1
      ? "casi"
      : aciertos >= total / 2
        ? "mitad"
        : "inicio";
  const color = {
    inicio: theme.error,
    mitad: theme.warning,
    casi: theme.link,
    aprobado: theme.accent,
  }[nivel];

  const lleno = useSharedValue(quieto ? 1 : 0);
  const anillo = useAnimatedProps(() => ({
    strokeDashoffset: VUELTA * (1 - (aciertos / total) * lleno.get()),
  }));
  useEffect(() => {
    lleno.set(
      quieto
        ? 1
        : withDelay(
            Anillo.espera,
            withTiming(1, { duration: Anillo.llenado, easing: Curvas.salida }),
          ),
    );
  }, [lleno, quieto]);

  // El número sube de 0 a la nota mientras el anillo se llena.
  const [contado, setContado] = useState(0);
  useEffect(() => {
    if (quieto || contado >= aciertos) return;
    const paso = setTimeout(
      () => setContado((n) => n + 1),
      (Anillo.llenado / aciertos) * (contado ? 1 : 0.5),
    );
    return () => clearTimeout(paso);
  }, [aciertos, contado, quieto]);
  const entrada = (orden: number) =>
    quieto ? undefined : FadeInDown.delay(Anillo.llenado + orden * Retrasos.tarjeta);

  return (
    <View style={styles.todo}>
      {aprobado && !quieto && (
        <View accessibilityElementsHidden pointerEvents="none" style={StyleSheet.absoluteFill}>
          {Array.from({ length: 24 }, (_, i) => (
            <Papelito
              color={[theme.accent, theme.nivelRegular, theme.nivelBueno, theme.morado][i % 4]}
              i={i}
              key={i}
            />
          ))}
        </View>
      )}
      <View>
        <Svg height={150} width={150}>
          <Circle cx={75} cy={75} fill="none" r={RADIO} stroke={theme.border} strokeWidth={12} />
          <CirculoAnimado
            animatedProps={anillo}
            cx={75}
            cy={75}
            fill="none"
            origin="75, 75"
            r={RADIO}
            rotation={-90}
            stroke={color}
            strokeDasharray={VUELTA}
            strokeLinecap="round"
            strokeWidth={aciertos ? 12 : 0}
          />
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.centrado]}>
          <Text style={[styles.nota, { color: theme.text }]}>
            {quieto ? aciertos : contado}/{total}
          </Text>
        </View>
      </View>
      <Animated.View entering={entrada(0)} style={styles.textos}>
        <Text accessibilityRole="header" style={[styles.titulo, { color }]}>
          {t(`quiz.title.${nivel}`)}
        </Text>
        <Text style={[styles.texto, { color: theme.text }]}>
          {aprobado
            ? t("quiz.passedHint")
            : aciertos === 0
              ? t("quiz.zeroHint")
              : t("quiz.missedHint", { count: faltaron })}
        </Text>
        {temas_fallados.length > 0 && (
          <Text style={[styles.texto, { color: theme.textMuted }]}>
            {t("quiz.failedParts", { partes: temas_fallados.join(" · ") })}
          </Text>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  todo: { alignItems: "center", gap: Espacios.xl },
  centrado: { alignItems: "center", justifyContent: "center" },
  textos: { alignItems: "center", gap: Espacios.m },
  nota: { fontSize: 32, fontWeight: "800" },
  titulo: { fontSize: 24, fontWeight: "800" },
  texto: { textAlign: "center" },
  papelito: { position: "absolute", top: 0, width: 8, height: 12, borderRadius: 2 },
});
