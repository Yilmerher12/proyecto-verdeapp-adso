import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";

import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useTheme } from "@/hooks/use-theme";
import {
  BUSQUEDA_MAX_LENGTH,
  FILTROS_DE_ESTADO,
  conteoDeEstado,
  type FiltroEstadoPunto,
  type ResumenPuntos,
} from "@/puntos/reglas";

const ESPERA_BUSQUEDA_MS = 350;
const TODAS = "";

// ¿Qué? Los filtros de la lista de puntos de acopio: buscador por nombre o dirección, pastillas Todos, Activos y De baja (cada una con su
//       número) y el filtro de localidad con solo las localidades que tienen puntos.
// ¿Para qué? Son los filtros de `AdminPuntosAcopioPage.tsx` de la web. Con directorios grandes, filtrar primero es lo que más ayuda
//           (sección 8 del prototipo).
// ¿Impacto? El buscador espera 350 ms después de la última letra antes de avisar a la pantalla, para no pedir al servidor en cada tecla.
//           Cada pastilla mide al menos 44 px y la elegida lleva `selected`, no solo color. Cambiar cualquier filtro reinicia la lista.
export function FiltrosPuntos({
  estado,
  idLocalidad,
  busqueda,
  resumen,
  alCambiarEstado,
  alCambiarLocalidad,
  alCambiarBusqueda,
}: {
  estado: FiltroEstadoPunto;
  idLocalidad: number | null;
  busqueda: string;
  resumen: ResumenPuntos | null;
  alCambiarEstado: (estado: FiltroEstadoPunto) => void;
  alCambiarLocalidad: (id: number | null) => void;
  alCambiarBusqueda: (texto: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [escrita, setEscrita] = useState(busqueda);

  // ¿Qué? Espera a que se deje de escribir antes de avisar el texto nuevo a la pantalla.
  useEffect(() => {
    const id = setTimeout(() => {
      if (escrita.trim() !== busqueda) alCambiarBusqueda(escrita.trim());
    }, ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(id);
  }, [escrita, busqueda, alCambiarBusqueda]);

  const opciones = [
    { id: TODAS, nombre: t("puntosAdmin.todasLocalidades") },
    ...(resumen?.localidades ?? []).map((l) => ({
      id: String(l.id_localidad),
      nombre: l.nombre_localidad,
    })),
  ];

  return (
    <View style={styles.contenedor}>
      <TextInput
        accessibilityLabel={t("puntosAdmin.buscar")}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={BUSQUEDA_MAX_LENGTH}
        onChangeText={setEscrita}
        placeholder={t("puntosAdmin.buscar")}
        placeholderTextColor={theme.textMuted}
        returnKeyType="search"
        value={escrita}
        style={[
          styles.buscador,
          { backgroundColor: theme.field, borderColor: theme.borderControl, color: theme.text },
        ]}
      />
      <View accessibilityLabel={t("puntosAdmin.estado")} style={styles.fila}>
        {FILTROS_DE_ESTADO.map((id) => {
          const activa = id === estado;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected: activa }}
              onPress={() => alCambiarEstado(id)}
              style={[
                styles.pastilla,
                {
                  backgroundColor: activa ? theme.accent : theme.field,
                  borderColor: activa ? theme.accent : theme.borderControl,
                },
              ]}
            >
              <Text style={{ color: activa ? theme.onAccent : theme.text, fontWeight: "600" }}>
                {`${t(`puntosAdmin.estados.${id}`)} ${conteoDeEstado(resumen, id)}`}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <SelectorConjunto
        sinBuscador
        activo={idLocalidad ? String(idLocalidad) : TODAS}
        conjuntos={opciones}
        etiqueta={t("puntosAdmin.localidad")}
        onCambiar={(id) => alCambiarLocalidad(id === TODAS ? null : Number(id))}
        textos={{
          elegir: t("puntosAdmin.selector.elegir"),
          buscar: t("puntosAdmin.selector.buscar"),
          sinResultados: t("puntosAdmin.selector.sinResultados"),
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 8, paddingHorizontal: 16, paddingTop: 8 },
  buscador: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, minHeight: 44 },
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
