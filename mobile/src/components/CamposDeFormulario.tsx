import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Las piezas que comparten los formularios en tarjetas (comunicados y novedades): un dato que no se puede cambiar y un campo que
//       se elige de una lista que sube desde abajo.
// ¿Para qué? Que los dos formularios se vean igual y un cambio se haga una sola vez.
// ¿Impacto? La etiqueta va arriba del valor. La lista no dibuja nada con una sola opción (regla de `SelectorConjunto`).
export function Dato({ nombre, valor }: { nombre: string; valor: string }) {
  const theme = useTheme();
  return (
    <View style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: theme.text }]}>{nombre}</Text>
      <Text style={{ color: theme.text }}>{valor}</Text>
    </View>
  );
}

export function Lista({
  etiqueta,
  elegir,
  opciones,
  activo,
  onCambiar,
}: {
  etiqueta: string;
  // Título de la hoja; sin él se usan los textos de «conjunto», que traen buscador.
  elegir?: string;
  opciones: { id: string; nombre: string }[];
  activo: string;
  onCambiar: (id: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: theme.text }]}>{etiqueta}</Text>
      <SelectorConjunto
        activo={activo}
        conjuntos={opciones}
        etiqueta={etiqueta}
        onCambiar={onCambiar}
        sinBuscador={!!elegir}
        textos={
          elegir
            ? {
                elegir,
                buscar: t("selectorConjunto.buscar"),
                sinResultados: t("selectorConjunto.sinResultados"),
              }
            : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 6 },
  etiqueta: { fontSize: 14, fontWeight: "700" },
});
