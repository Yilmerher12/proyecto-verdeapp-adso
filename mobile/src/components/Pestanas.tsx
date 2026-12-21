import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { Tiempos } from "@/constants/animaciones";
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

export type Pestana<T extends string> = { id: T; texto: string };

// ¿Qué? Una fila de pestañas de texto para cambiar entre dos o tres vistas de la misma pantalla (por ejemplo
//       «Escribir» y «Mis novedades»).
// ¿Para qué? Es el `Pestanas` de la web. Las pestañas de abajo de la app (la barra de cada rol) son otra cosa: esas
//           cambian de pantalla; estas cambian lo que se ve dentro de una.
// ¿Impacto? La elegida se marca con el color de acento y una línea debajo, además de `accessibilityState.selected`:
//           el color no es la única señal. Cada pestaña mide al menos 44 px de alto.
export function Pestanas<T extends string>({
  pestanas,
  activa,
  alElegir,
}: {
  pestanas: Pestana<T>[];
  activa: T;
  alElegir: (id: T) => void;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.fila, { backgroundColor: theme.background, borderBottomColor: theme.border }]}
    >
      {pestanas.map(({ id, texto }) => {
        const elegida = id === activa;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: elegida }}
            onPress={() => alElegir(id)}
            style={[styles.pestana, { borderBottomColor: elegida ? theme.accent : "transparent" }]}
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
    </View>
  );
}

const styles = StyleSheet.create({
  llenar: { flex: 1 },
  fila: { flexDirection: "row", borderBottomWidth: 1 },
  pestana: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 3,
    paddingHorizontal: 8,
  },
});
