import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, { FadeIn, SlideInDown } from "react-native-reanimated";
import { useTranslation } from "react-i18next";

import { Curvas, Tiempos } from "@/constants/animaciones";
import { Radios } from "@/constants/theme";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La hoja que sube desde abajo, con el fondo que se oscurece suave. Es el marco común: quien la usa pone dentro su contenido.
// ¿Para qué? Antes cada hoja (descargar agenda, elegir conjunto, buscar conjuntos) armaba su propio `Modal` con el movimiento del
//           sistema, distinto en Android y en iPhone. Ahora las tres usan esta (issue #860) y la de «Tomar foto / Elegir de la galería»
//           de #862 también.
// ¿Impacto? Se cierra con un toque en el fondo y con el botón de atrás de Android (`onRequestClose`), igual que antes. Sube en 280 ms
//           y, con «Reducir movimiento» activo, aparece de golpe. Al cerrarse desaparece sin movimiento. El contenido solo existe mientras
//           está abierta: cada apertura empieza limpia. `estiloHoja` ajusta el espacio interno de cada uso.
export function HojaInferior({
  visible,
  alCerrar,
  children,
  alturaMaxima = "85%",
  estiloHoja,
  fondoAccesible = true,
}: {
  visible: boolean;
  alCerrar: () => void;
  children: ReactNode;
  alturaMaxima?: DimensionValue;
  estiloHoja?: StyleProp<ViewStyle>;
  // `false` cuando la hoja ya trae su propio botón «Cerrar»: así el lector de pantalla no lee dos.
  fondoAccesible?: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const sinMovimiento = useReducirMovimiento();

  return (
    <Modal animationType="none" onRequestClose={alCerrar} transparent visible={visible}>
      <KeyboardAvoidingView behavior="padding" style={styles.contenedor}>
        <Animated.View
          entering={sinMovimiento ? undefined : FadeIn.duration(Tiempos.hoja)}
          pointerEvents="none"
          testID="hoja-fondo"
          style={[StyleSheet.absoluteFill, styles.fondo]}
        />
        <Pressable
          accessibilityElementsHidden={!fondoAccesible}
          accessibilityLabel={t("common.close")}
          accessibilityRole="button"
          importantForAccessibility={fondoAccesible ? "auto" : "no-hide-descendants"}
          onPress={alCerrar}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View
          testID="hoja-panel"
          entering={
            sinMovimiento ? undefined : SlideInDown.duration(Tiempos.hoja).easing(Curvas.salida)
          }
          style={[
            styles.hoja,
            { backgroundColor: theme.panel, maxHeight: alturaMaxima },
            estiloHoja,
          ]}
        >
          <View style={[styles.asa, { backgroundColor: theme.border }]} />
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, justifyContent: "flex-end" },
  fondo: { backgroundColor: "rgba(0,0,0,0.45)" },
  hoja: { borderTopLeftRadius: Radios.tarjeta, borderTopRightRadius: Radios.tarjeta },
  asa: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, marginVertical: 10 },
});
