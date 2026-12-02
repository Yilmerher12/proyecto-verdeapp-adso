import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { urlDeArchivo } from "@/api/archivos";
import { useSesion } from "@/auth/SesionProvider";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pantalla inicial provisional: saluda al usuario, muestra su foto de perfil (si tiene), dice su rol
//       y deja cerrar la sesión.
// ¿Para qué? Comprobar que el login, el cierre de sesión y la carga de archivos de /uploads funcionan
//           antes de construir las pantallas reales de cada rol.
// ¿Impacto? Se reemplaza por las pantallas de Residente y Reciclador. Los otros dos roles ven el aviso
//           de que todavía no tienen pantallas. El botón cierra la sesión sin pedir confirmación (la web
//           sí la pide); al cerrarla, la navegación (_layout.tsx) lleva sola al login.
const TEXTO_DEL_ROL: Record<number, string> = {
  1: "roles.adminSistema",
  2: "roles.residente",
  3: "roles.reciclador",
  4: "roles.adminConjunto",
};

const ROLES_CON_PANTALLAS = [2, 3];

export default function Index() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { perfil, cerrarSesion } = useSesion();
  // ¿Qué? Dirección completa de la foto, o null si no tiene foto o la ruta no es segura (ver urlDeArchivo).
  const urlFoto = urlDeArchivo(perfil?.foto_perfil_url);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {urlFoto && (
        <Image
          accessibilityLabel={t("inicio.fotoPerfil")}
          source={{ uri: urlFoto }}
          style={[styles.foto, { backgroundColor: theme.inset }]}
        />
      )}
      <Text style={[styles.titulo, { color: theme.text }]}>
        {t("inicio.bienvenida", { nombre: perfil?.first_name })}
      </Text>
      {perfil && <Text style={{ color: theme.textMuted }}>{t(TEXTO_DEL_ROL[perfil.role_id])}</Text>}
      {perfil && !ROLES_CON_PANTALLAS.includes(perfil.role_id) && (
        <Text style={[styles.aviso, { color: theme.textMuted }]}>{t("inicio.sinPantallas")}</Text>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={cerrarSesion}
        style={[styles.boton, { backgroundColor: theme.inset, borderColor: theme.borderControl }]}
      >
        <Text style={[styles.textoBoton, { color: theme.text }]}>{t("appShell.cerrarSesion")}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 8,
  },
  foto: { width: 96, height: 96, borderRadius: 48, marginBottom: 8 },
  titulo: { fontSize: 20, fontWeight: "600", textAlign: "center" },
  aviso: { marginTop: 8, textAlign: "center" },
  boton: {
    marginTop: 24,
    minHeight: 48,
    minWidth: 160,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
