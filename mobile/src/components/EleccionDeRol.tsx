import { ChevronRight, House, Info, Recycle, type LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { Fila } from "@/components/Fila";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { Rol } from "@/validacion/registro";

const ROLES: { rol: Rol; icono: LucideIcon; texto: string }[] = [
  { rol: "residente", icono: House, texto: "auth.register.roleResident" },
  { rol: "reciclador", icono: Recycle, texto: "auth.register.roleRecycler" },
];

// ¿Qué? La elección del rol del registro: dos filas de 72 px con ícono, el nombre del rol y una flecha, y debajo el aviso para
//       quien administra un conjunto.
// ¿Para qué? Antes eran dos tarjetas con solo el nombre y nada decía que un administrador no se registra aquí (rediseño #847,
//           sección 6.1, issue #878). Solo el Residente y el Reciclador se registran solos; los administradores entran por invitación.
// ¿Impacto? `alElegir` recibe el rol tocado; la pantalla lo guarda en la dirección (`/registro?rol=...`).
export function EleccionDeRol({ alElegir }: { alElegir: (rol: Rol) => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.contenedor}>
      <Text style={[styles.subtitulo, { color: theme.textMuted }]}>
        {t("auth.register.chooseRoleSubtitle")}
      </Text>
      <Tarjeta estilo={styles.tarjeta}>
        {ROLES.map(({ rol, icono: Icono, texto }, i) => (
          <Fila key={rol} primera={i === 0} estilo={styles.fila}>
            <Pressable
              accessibilityLabel={t(texto)}
              accessibilityRole="button"
              onPress={() => alElegir(rol)}
              style={styles.contenido}
            >
              <Icono size={28} color={theme.accent} />
              <Text style={[styles.nombre, { color: theme.text }]}>{t(texto)}</Text>
              <ChevronRight size={24} color={theme.textMuted} />
            </Pressable>
          </Fila>
        ))}
      </Tarjeta>
      <Tarjeta estilo={styles.aviso}>
        <Info size={20} color={theme.textMuted} />
        <Text style={[styles.textoAviso, { color: theme.textMuted }]}>
          {t("auth.register.adminAviso")}
        </Text>
      </Tarjeta>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, justifyContent: "center", gap: Espacios.l },
  subtitulo: { fontSize: 15, textAlign: "center" },
  tarjeta: { paddingVertical: 0 },
  fila: { paddingVertical: 0 },
  contenido: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: Espacios.l },
  nombre: { flex: 1, fontSize: 18, fontWeight: "600" },
  aviso: { flexDirection: "row", alignItems: "flex-start", gap: Espacios.s },
  textoAviso: { flex: 1, fontSize: 14, lineHeight: 20 },
});
