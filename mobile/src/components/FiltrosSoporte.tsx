import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import {
  FILTROS_DE_ESTADO,
  FILTROS_DE_PRIORIDAD,
  type FiltroEstado,
  type FiltroPrioridad,
} from "@/solicitudes/reglas";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Las pastillas con las que el Administrador del Sistema filtra las consultas de soporte: una fila de estado (Pendientes,
//       Nuevas, En revisión, Resueltas) y otra de prioridad (Todas, Alta, Media, Baja).
// ¿Para qué? Son los filtros de `SoporteTecnico.tsx` de la web. Con muchas consultas, el administrador necesita ver primero lo urgente.
// ¿Impacto? Cada pastilla mide al menos 44 px. La elegida se marca con el color de acento y `accessibilityState.selected`; el texto
//           siempre dice cuál es, así que el color no es la única señal. Cambiar un filtro reinicia la lista.
export function FiltrosSoporte({
  estado,
  prioridad,
  alCambiarEstado,
  alCambiarPrioridad,
}: {
  estado: FiltroEstado;
  prioridad: FiltroPrioridad;
  alCambiarEstado: (estado: FiltroEstado) => void;
  alCambiarPrioridad: (prioridad: FiltroPrioridad) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.contenedor}>
      <Grupo
        etiqueta={t("solicitudes.filtros.estado")}
        elegido={estado}
        opciones={FILTROS_DE_ESTADO.map((id) => ({
          id,
          texto: t(`solicitudes.filtros.estados.${id}`),
        }))}
        alElegir={alCambiarEstado}
      />
      <Grupo
        etiqueta={t("solicitudes.filtros.prioridad")}
        elegido={prioridad}
        opciones={FILTROS_DE_PRIORIDAD.map((id) => ({
          id,
          texto: t(`solicitudes.filtros.prioridades.${id}`),
        }))}
        alElegir={alCambiarPrioridad}
      />
    </View>
  );
}

function Grupo<T extends string>({
  etiqueta,
  elegido,
  opciones,
  alElegir,
}: {
  etiqueta: string;
  elegido: T;
  opciones: { id: T; texto: string }[];
  alElegir: (id: T) => void;
}) {
  const theme = useTheme();
  return (
    <View accessibilityLabel={etiqueta} style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: theme.textMuted }]}>{etiqueta}</Text>
      <View style={styles.fila}>
        {opciones.map(({ id, texto }) => {
          const activa = id === elegido;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected: activa }}
              onPress={() => alElegir(id)}
              style={[
                styles.pastilla,
                {
                  backgroundColor: activa ? theme.accent : theme.field,
                  borderColor: activa ? theme.accent : theme.borderControl,
                },
              ]}
            >
              <Text style={{ color: activa ? theme.onAccent : theme.text, fontWeight: "600" }}>
                {texto}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  grupo: { gap: 4 },
  etiqueta: { fontSize: 12, fontWeight: "700" },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pastilla: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
