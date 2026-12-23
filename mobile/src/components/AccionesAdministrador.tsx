import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Building2, ChevronRight, UserPlus } from "lucide-react-native";

import { Fila } from "@/components/Fila";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Las dos acciones de la pestaña Administradores («Invitar administrador» y «Asignar conjuntos») como filas con ícono,
//       explicación corta y flecha.
// ¿Para qué? Dos botones pequeños lado a lado parecían etiquetas y no decían para qué servía cada uno (issue #890, prueba en teléfono).
// ¿Impacto? Toda la fila se toca. Se lee con su nombre y la explicación como pista.
export function AccionesAdministrador() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const acciones = [
    {
      Icono: UserPlus,
      titulo: t("adminSistema.invitarBoton"),
      detalle: t("adminSistema.invitarDetalle"),
      abrir: () => router.push("/admin-sistema/invitar-administrador"),
    },
    {
      Icono: Building2,
      titulo: t("adminSistema.asignarBoton"),
      detalle: t("adminSistema.asignarDetalle"),
      abrir: () => router.push("/admin-sistema/asignar-conjunto"),
    },
  ];

  return (
    <Tarjeta estilo={styles.tarjeta}>
      {acciones.map(({ Icono, titulo, detalle, abrir }, i) => (
        <Fila key={titulo} primera={i === 0}>
          <Pressable
            accessibilityHint={detalle}
            accessibilityLabel={titulo}
            accessibilityRole="button"
            onPress={abrir}
            style={styles.fila}
          >
            <View style={[styles.icono, { backgroundColor: theme.inset }]}>
              <Icono size={18} color={theme.link} />
            </View>
            <View style={styles.textos}>
              <Text style={[styles.titulo, { color: theme.text }]}>{titulo}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>{detalle}</Text>
            </View>
            <ChevronRight size={18} color={theme.textMuted} />
          </Pressable>
        </Fila>
      ))}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { marginHorizontal: Espacios.l, paddingVertical: 0, gap: 0 },
  fila: { flexDirection: "row", alignItems: "center", gap: Espacios.m, minHeight: 44 },
  icono: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  textos: { flex: 1 },
  titulo: { fontSize: 15, fontWeight: "600" },
});
