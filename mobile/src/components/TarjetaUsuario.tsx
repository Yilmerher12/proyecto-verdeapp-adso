import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { ResumenDeUsuario } from "@/admin-sistema/reglas";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La tarjeta de un usuario en la lista del Administrador del Sistema: su nombre, el detalle (conjunto, asociación o conjuntos) y si
//       está activo o inactivo.
// ¿Para qué? Es una fila de las tablas de `AdminDashboard.tsx` de la web. Toda la tarjeta abre la ficha del usuario.
// ¿Impacto? El estado va con ícono y con palabra («Activo» o «Inactivo»), no solo con color. Mide más de 44 px.
export function TarjetaUsuario({
  usuario,
  alAbrir,
}: {
  usuario: ResumenDeUsuario;
  alAbrir?: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const estado = t(`adminSistema.estado.${usuario.habilitado ? "activo" : "inactivo"}`);

  return (
    <Pressable
      accessibilityLabel={`${usuario.nombre}, ${usuario.detalle ? `${usuario.detalle}, ` : ""}${estado}`}
      accessibilityRole={alAbrir ? "button" : undefined}
      disabled={!alAbrir}
      onPress={alAbrir}
      style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}
    >
      <View style={styles.texto}>
        <Text numberOfLines={1} style={{ color: theme.text, fontWeight: "600" }}>
          {usuario.nombre}
        </Text>
        {usuario.detalle ? (
          <Text numberOfLines={2} style={[styles.menor, { color: theme.textMuted }]}>
            {usuario.detalle}
          </Text>
        ) : null}
        <Text numberOfLines={1} style={[styles.menor, { color: theme.textMuted }]}>
          {usuario.correo}
        </Text>
      </View>
      <View style={styles.estado}>
        <SymbolView
          name={
            usuario.habilitado
              ? { ios: "checkmark.circle", android: "check_circle" }
              : { ios: "minus.circle", android: "do_not_disturb_on" }
          }
          size={16}
          tintColor={usuario.habilitado ? theme.link : theme.textMuted}
        />
        <Text style={[styles.menor, { color: usuario.habilitado ? theme.link : theme.textMuted }]}>
          {estado}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 64,
    marginHorizontal: 16,
    marginVertical: 4,
  },
  texto: { flex: 1, gap: 2 },
  menor: { fontSize: 12 },
  estado: { flexDirection: "row", alignItems: "center", gap: 4 },
});
