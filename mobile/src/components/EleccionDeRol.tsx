import { Building2, ChevronRight, House, Recycle, type LucideIcon } from "lucide-react-native";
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

// ¿Qué? La elección del rol del registro: tres filas de 72 px con ícono, el nombre y una flecha. La tercera es para quien administra
//       un conjunto.
// ¿Para qué? Antes eran dos tarjetas con solo el nombre y nada decía que un administrador no se registra aquí (rediseño #847,
//           sección 6.1, issue #878). Solo el Residente y el Reciclador se registran solos; los administradores entran por invitación, así que su fila
//           no abre un formulario sino la explicación de cómo pedir la cuenta (como en la web).
// ¿Impacto? `alElegir` recibe el rol tocado; la pantalla lo guarda en la dirección (`/registro?rol=...`). `alPedirCuenta` abre
//           `/cuenta-administrador`.
export function EleccionDeRol({
  alElegir,
  alPedirCuenta,
}: {
  alElegir: (rol: Rol) => void;
  alPedirCuenta: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.contenedor}>
      <Tarjeta estilo={[styles.tarjeta, { borderColor: theme.border }]}>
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
        <Fila estilo={styles.fila}>
          <Pressable
            accessibilityLabel={`${t("auth.register.roleAdminConjunto")} ${t("auth.register.roleAdminConjuntoDesc")}`}
            accessibilityRole="button"
            onPress={alPedirCuenta}
            style={[styles.contenido, styles.conDetalle]}
          >
            <Building2 size={28} color={theme.accent} />
            <View style={styles.textos}>
              <Text style={[styles.nombre, styles.sinCrecer, { color: theme.text }]}>
                {t("auth.register.roleAdminConjunto")}
              </Text>
              <Text style={[styles.detalle, { color: theme.textMuted }]}>
                {t("auth.register.roleAdminConjuntoDesc")}
              </Text>
            </View>
            <ChevronRight size={24} color={theme.textMuted} />
          </Pressable>
        </Fila>
      </Tarjeta>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flexGrow: 1, gap: Espacios.l },
  tarjeta: { paddingVertical: 0, borderWidth: 1 },
  fila: { paddingVertical: 0 },
  contenido: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: Espacios.l },
  nombre: { flex: 1, fontSize: 18, fontWeight: "600" },
  conDetalle: { paddingVertical: Espacios.m },
  textos: { flex: 1, gap: Espacios.xs },
  sinCrecer: { flex: 0 },
  detalle: { fontSize: 14, lineHeight: 20 },
});
