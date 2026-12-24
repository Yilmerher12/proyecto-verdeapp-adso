import { useEffect, useState } from "react";
import { StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";

import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useTheme } from "@/hooks/use-theme";
import { BUSQUEDA_MAX_LENGTH, FILTROS_DE_ALCANCE, type FiltroAlcance } from "@/novedades/reglas";

const ESPERA_BUSQUEDA_MS = 350;

// ¿Qué? Los filtros de la lista de novedades del Administrador del Sistema: buscador por el texto, el campo «Dirigidas a» (Todas,
//       Residentes, Recicladores, Administradores de Conjunto) y el interruptor «Ver archivadas».
// ¿Para qué? Son los filtros de `AdminNovedadesPage.tsx` de la web. Con el tiempo hay muchas novedades y el administrador necesita
//           encontrar una concreta, o revisar las archivadas.
// ¿Impacto? El buscador espera 350 ms después de la última letra antes de avisar a la pantalla, para no pedir al servidor en cada
//           tecla. El rol se elige en una hoja que sube desde abajo (issue #916), con la opción elegida marcada con ✓, no solo con color. Cambiar
//           cualquier filtro reinicia la lista.
export function FiltrosNovedades({
  alcance,
  verArchivadas,
  busqueda,
  alCambiarAlcance,
  alCambiarArchivadas,
  alCambiarBusqueda,
}: {
  alcance: FiltroAlcance;
  verArchivadas: boolean;
  busqueda: string;
  alCambiarAlcance: (alcance: FiltroAlcance) => void;
  alCambiarArchivadas: (ver: boolean) => void;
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

  return (
    <View style={styles.contenedor}>
      <TextInput
        accessibilityLabel={t("novedades.admin.buscar")}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={BUSQUEDA_MAX_LENGTH}
        onChangeText={setEscrita}
        placeholder={t("novedades.admin.buscar")}
        placeholderTextColor={theme.textMuted}
        returnKeyType="search"
        value={escrita}
        style={[
          styles.buscador,
          { backgroundColor: theme.field, borderColor: theme.borderControl, color: theme.text },
        ]}
      />
      <SelectorConjunto
        activo={alcance}
        conjuntos={FILTROS_DE_ALCANCE.map((id) => ({
          id,
          nombre: id === "TODAS" ? t("novedades.admin.todas") : t(`novedades.alcances.${id}`),
        }))}
        etiqueta={t("novedades.admin.filtroRol")}
        onCambiar={(id) => alCambiarAlcance(id as FiltroAlcance)}
        sinBuscador
        textos={{ elegir: t("novedades.admin.filtroRol"), buscar: "", sinResultados: "" }}
      />
      <View style={styles.interruptor}>
        <Text style={{ color: theme.text, fontWeight: "600" }}>
          {t("novedades.admin.verArchivadas")}
        </Text>
        <Switch
          accessibilityLabel={t("novedades.admin.verArchivadas")}
          onValueChange={alCambiarArchivadas}
          value={verArchivadas}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 8, paddingHorizontal: 16, paddingTop: 8 },
  buscador: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, minHeight: 44 },
  interruptor: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
  },
});
