import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { Stack } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Curvas, Tiempos } from "@/constants/animaciones";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El contenido que va debajo de las pestañas: al cambiar de pestaña (`clave`) se desvanece en 150 ms en vez de cambiar de golpe.
// ¿Para qué? Que pasar de «Activos» a «Vencidos», o de «Recicladores» a «Puntos», no se sienta como un corte seco (issue #860).
// ¿Impacto? `clave` es el id de la pestaña activa: al cambiar, el contenido se vuelve a montar y se desvanece. Con «Reducir movimiento»
//           aparece de golpe. Las pestañas dentro de una lista que se recarga al cambiar (agenda, comunicados, solicitudes, Desempeño)
//           no la usan: ahí las filas ya aparecen con su propia animación.
export function ContenidoDePestana({
  clave,
  children,
  llenar = true,
}: {
  clave: string;
  children: ReactNode;
  // `true` cuando el contenido es una lista que debe ocupar el resto de la pantalla; `false` si va dentro de otra cosa que ya se desplaza.
  llenar?: boolean;
}) {
  const sinMovimiento = useReducirMovimiento();
  return (
    <Animated.View
      key={clave}
      entering={sinMovimiento ? undefined : FadeIn.duration(Tiempos.desvanecido)}
      style={llenar ? styles.llenar : undefined}
      testID="contenido-de-pestana"
    >
      {children}
    </Animated.View>
  );
}

const ANCHO_LINEA = 44;

export type Pestana<T extends string> = { id: T; texto: string };

// ¿Qué? Una fila de pestañas de texto para cambiar entre dos o tres vistas de la misma pantalla (por ejemplo
//       «Escribir» y «Mis novedades»).
// ¿Para qué? Es el `Pestanas` de la web. Las pestañas de abajo de la app (la barra de cada rol) son otra cosa: esas
//           cambian de pantalla; estas cambian lo que se ve dentro de una.
// ¿Impacto? La elegida se marca con el color de acento y una línea corta que se desliza al cambiar (con «Reducir movimiento»
//           salta sin animación), además de `accessibilityState.selected`:
//           el color no es la única señal. Cada pestaña mide al menos 44 px de alto.
export function Pestanas<T extends string>({
  pestanas,
  activa,
  alElegir,
  bajoElTitulo = false,
}: {
  pestanas: Pestana<T>[];
  activa: T;
  alElegir: (id: T) => void;
  // `true` cuando la fila va pegada a la barra del título: toma su mismo fondo y le quita la línea al título,
  // para que se vean como un solo bloque separado del contenido (issue #907).
  bajoElTitulo?: boolean;
}) {
  const theme = useTheme();
  const sinMovimiento = useReducirMovimiento();
  // ¿Qué? Cada pestaña mide según su texto y se reparten el espacio que sobra: la línea va donde quedó la elegida.
  // ¿Para qué? Con anchos iguales, «Administradores 2» se partía en dos líneas.
  const [medidas, setMedidas] = useState<Partial<Record<T, { x: number; width: number }>>>({});
  const elegidaMedida = medidas[activa];
  const destino = elegidaMedida ? elegidaMedida.x + (elegidaMedida.width - ANCHO_LINEA) / 2 : 0;
  const medida = elegidaMedida !== undefined;
  const posicion = useSharedValue(0);
  const estiloLinea = useAnimatedStyle(() => ({ transform: [{ translateX: posicion.get() }] }));
  const colocada = useRef(false);

  useEffect(() => {
    if (!medida) return;
    // La primera vez (y sin movimiento) se pone en su sitio de una; después se desliza.
    posicion.set(
      colocada.current && !sinMovimiento
        ? withTiming(destino, { duration: Tiempos.desvanecido, easing: Curvas.salida })
        : destino,
    );
    colocada.current = true;
  }, [medida, destino, posicion, sinMovimiento]);

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.fila,
        { borderBottomColor: theme.border },
        bajoElTitulo && { backgroundColor: theme.card },
      ]}
    >
      {bajoElTitulo ? <Stack.Screen options={{ headerShadowVisible: false }} /> : null}
      {pestanas.map(({ id, texto }) => {
        const elegida = id === activa;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: elegida }}
            onPress={() => alElegir(id)}
            onLayout={(evento) => {
              const { x, width } = evento.nativeEvent.layout;
              setMedidas((antes) => ({ ...antes, [id]: { x, width } }));
            }}
            style={styles.pestana}
          >
            <Text
              style={{
                color: elegida ? theme.link : theme.textMuted,
                fontWeight: elegida ? "700" : "500",
              }}
            >
              {texto}
            </Text>
          </Pressable>
        );
      })}
      {medida ? (
        <Animated.View style={[styles.linea, { backgroundColor: theme.accent }, estiloLinea]} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  llenar: { flex: 1 },
  fila: { flexDirection: "row", borderBottomWidth: 1 },
  pestana: {
    flexGrow: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  linea: {
    position: "absolute",
    left: 0,
    bottom: 0,
    width: ANCHO_LINEA,
    height: 3,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
});
