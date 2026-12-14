import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";
import type { PuntoAdmin } from "@/puntos/reglas";

// ¿Qué? La tarjeta de un punto de acopio en la lista del Administrador del Sistema: nombre, dirección, localidad y estado (Activo o De
//       baja, con ícono y palabra).
// ¿Para qué? Es una fila de la tabla de `AdminPuntosAcopioPage.tsx` de la web, convertida en tarjeta (sección 8 del prototipo). Si
//           recibe `alAbrir`, toda la tarjeta es un botón que abre el detalle.
// ¿Impacto? El estado nunca depende solo del color: lleva ícono y palabra. Un punto de baja se ve atenuado y con borde apagado. Toda la
//           tarjeta se lee como un solo elemento.
export function TarjetaPuntoAdmin({
  punto: p,
  alAbrir,
}: {
  punto: PuntoAdmin;
  alAbrir?: (punto: PuntoAdmin) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const estado = t(p.activo ? "puntosAdmin.activo" : "puntosAdmin.deBaja");

  return (
    <Pressable
      accessibilityLabel={[p.nombre, p.direccion, p.nombre_localidad, estado].join(", ")}
      accessibilityRole={alAbrir ? "button" : undefined}
      disabled={!alAbrir}
      onPress={alAbrir ? () => alAbrir(p) : undefined}
      style={[
        styles.tarjeta,
        { backgroundColor: theme.card, borderColor: p.activo ? theme.borderControl : theme.border },
        !p.activo && styles.deBaja,
      ]}
    >
      <View style={styles.fila}>
        <Text style={[styles.nombre, { color: theme.text }]}>{p.nombre}</Text>
        <View style={[styles.chip, styles.conIcono, { backgroundColor: theme.inset }]}>
          <SymbolView
            name={
              p.activo
                ? { ios: "checkmark.circle", android: "check_circle" }
                : { ios: "archivebox", android: "archive" }
            }
            size={12}
            tintColor={p.activo ? theme.link : theme.textMuted}
          />
          <Text
            style={[
              styles.menor,
              { color: p.activo ? theme.text : theme.textMuted, fontWeight: "600" },
            ]}
          >
            {estado}
          </Text>
        </View>
      </View>
      <Text style={{ color: theme.text }}>{p.direccion}</Text>
      <Text style={[styles.menor, { color: theme.textMuted }]}>{p.nombre_localidad}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 6,
    minHeight: 64,
    marginHorizontal: 16,
    marginTop: 10,
  },
  deBaja: { opacity: 0.7 },
  fila: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  nombre: { flex: 1, fontSize: 16, fontWeight: "700" },
  chip: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  conIcono: { flexDirection: "row", alignItems: "center", gap: 4 },
  menor: { fontSize: 12 },
});
