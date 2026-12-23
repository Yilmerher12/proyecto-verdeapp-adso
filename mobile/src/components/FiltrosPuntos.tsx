import { useEffect, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";

import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useTheme } from "@/hooks/use-theme";
import { BUSQUEDA_MAX_LENGTH, type ResumenPuntos } from "@/puntos/reglas";

const ESPERA_BUSQUEDA_MS = 350;
const TODAS = "";

// ¿Qué? Los filtros de la lista de puntos de acopio: buscador por nombre o dirección y el filtro de localidad con solo las localidades que tienen puntos.
// ¿Para qué? Son los filtros de `AdminPuntosAcopioPage.tsx` de la web. Con directorios grandes, filtrar primero es lo que más ayuda
//           (sección 8 del prototipo).
// ¿Impacto? El buscador espera 350 ms después de la última letra antes de avisar a la pantalla, para no pedir al servidor en cada tecla.
//           El estado (Activos, De baja, Todos) no va aquí: son las pestañas de la pantalla (issue #898). Cambiar cualquier filtro reinicia la lista.
export function FiltrosPuntos({
  idLocalidad,
  busqueda,
  resumen,
  alCambiarLocalidad,
  alCambiarBusqueda,
}: {
  idLocalidad: number | null;
  busqueda: string;
  resumen: ResumenPuntos | null;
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
});
