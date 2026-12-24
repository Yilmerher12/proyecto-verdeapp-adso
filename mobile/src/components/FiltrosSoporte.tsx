import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";

import { SelectorConjunto } from "@/components/SelectorConjunto";
import {
  FILTROS_DE_ESTADO,
  FILTROS_DE_PRIORIDAD,
  type FiltroEstado,
  type FiltroPrioridad,
} from "@/solicitudes/reglas";

// ¿Qué? Los dos filtros de «Soporte técnico»: estado y prioridad, lado a lado; cada uno abre su lista en una hoja (issue #924).
// ¿Para qué? Ocupan una sola línea y dejan la pantalla para las consultas.
// ¿Impacto? Sin etiqueta encima: por eso las opciones de prioridad dicen «Prioridad …». El de prioridad es más ancho
//           porque su texto es más largo.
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
      <View style={styles.estado}>
        <SelectorConjunto
          activo={estado}
          conjuntos={FILTROS_DE_ESTADO.map((id) => ({
            id,
            nombre: t(`solicitudes.filtros.estados.${id}`),
          }))}
          etiqueta={t("solicitudes.filtros.estado")}
          onCambiar={(id) => alCambiarEstado(id as FiltroEstado)}
          sinBuscador
          textos={{ elegir: t("solicitudes.filtros.estado"), buscar: "", sinResultados: "" }}
        />
      </View>
      <View style={styles.prioridad}>
        <SelectorConjunto
          activo={prioridad}
          conjuntos={FILTROS_DE_PRIORIDAD.map((id) => ({
            id,
            nombre:
              id === "TODAS"
                ? t("solicitudes.filtros.todasLasPrioridades")
                : t(`solicitudes.prioridad.${id}`),
          }))}
          etiqueta={t("solicitudes.filtros.prioridad")}
          onCambiar={(id) => alCambiarPrioridad(id as FiltroPrioridad)}
          sinBuscador
          textos={{ elegir: t("solicitudes.filtros.prioridad"), buscar: "", sinResultados: "" }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  estado: { flex: 1 },
  prioridad: { flex: 1.3 },
});
