import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Building2, ChevronRight, Plus, UserPlus } from "lucide-react-native";

import { Boton } from "@/components/Boton";
import { Fila } from "@/components/Fila";
import { HojaInferior } from "@/components/HojaInferior";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El botón «Invitar o asignar» de la pestaña Administradores: abre una hoja desde abajo con las dos acciones, cada una con
//       ícono y explicación corta.
// ¿Para qué? Dos botones pequeños lado a lado parecían etiquetas, y dos filas fijas no hacían juego con el resto. Un botón ancho es
//           lo que ya usan Comunicados y Agenda (issue #890, prueba en teléfono).
// ¿Impacto? Al elegir una opción la hoja se cierra y se abre su formulario.
export function AccionesAdministrador() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const [abierta, setAbierta] = useState(false);
  const acciones = [
    {
      Icono: UserPlus,
      titulo: t("adminSistema.invitarBoton"),
      detalle: t("adminSistema.invitarDetalle"),
      ruta: "/admin-sistema/invitar-administrador" as const,
    },
    {
      Icono: Building2,
      titulo: t("adminSistema.asignarBoton"),
      detalle: t("adminSistema.asignarDetalle"),
      ruta: "/admin-sistema/asignar-conjunto" as const,
    },
  ];

  return (
    <View style={styles.boton}>
      <Boton
        alPresionar={() => setAbierta(true)}
        etiqueta={t("adminSistema.invitarOAsignar")}
        icono={Plus}
      />
      <HojaInferior alCerrar={() => setAbierta(false)} estiloHoja={styles.hoja} visible={abierta}>
        <Text accessibilityRole="header" style={[styles.encabezado, { color: theme.text }]}>
          {t("adminSistema.queHacer")}
        </Text>
        {acciones.map(({ Icono, titulo, detalle, ruta }, i) => (
          <Fila key={titulo} primera={i === 0}>
            <Pressable
              accessibilityHint={detalle}
              accessibilityLabel={titulo}
              accessibilityRole="button"
              onPress={() => {
                setAbierta(false);
                router.push(ruta);
              }}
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
      </HojaInferior>
    </View>
  );
}

const styles = StyleSheet.create({
  boton: { paddingHorizontal: Espacios.l },
  hoja: { paddingHorizontal: Espacios.l, paddingBottom: 32 },
  encabezado: { fontSize: 18, fontWeight: "700", marginBottom: Espacios.s },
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
