import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { urlDeArchivo } from "@/api/archivos";
import { useSesion } from "@/auth/SesionProvider";
import { useNoLeidas } from "@/hooks/use-no-leidas";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Lo que va a la derecha del encabezado en todas las pantallas con barra: la campana de notificaciones
//       (con el número de sin leer) y la foto de la persona (o sus iniciales), que abre «Cuenta».
// ¿Para qué? Es el acceso común de los cuatro roles a sus notificaciones y a su cuenta. Sin tuerca aparte: dos
//           botones al mismo sitio confunden (docs/gestion-proyecto/prototipos/prototipo-navegacion-base-movil.md, sección 4).
// ¿Impacto? Cada botón mide 44 px, el área táctil mínima. El número sube hasta «99+». Las rutas /notificaciones y
//           /cuenta están en src/app/(comun)/.
const LIMITE_DEL_NUMERO = 99;

export function EncabezadoAcciones() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { perfil } = useSesion();
  const noLeidas = useNoLeidas();
  // ¿Qué? Dirección completa de la foto, o null si no tiene foto o la ruta no es segura (ver urlDeArchivo).
  const urlFoto = urlDeArchivo(perfil?.foto_perfil_url);
  const iniciales = `${perfil?.first_name?.[0] ?? ""}${perfil?.last_name?.[0] ?? ""}`.toUpperCase();

  return (
    <View style={styles.fila}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          noLeidas > 0
            ? t("encabezado.notificacionesSinLeer", { count: noLeidas })
            : t("encabezado.notificaciones")
        }
        onPress={() => router.push("/notificaciones")}
        style={styles.boton}
      >
        <SymbolView
          name={{ ios: "bell", android: "notifications" }}
          tintColor={theme.text}
          size={24}
        />
        {noLeidas > 0 && (
          <View style={[styles.insignia, { backgroundColor: theme.error }]}>
            <Text style={[styles.textoInsignia, { color: theme.onAccent }]}>
              {noLeidas > LIMITE_DEL_NUMERO ? `${LIMITE_DEL_NUMERO}+` : noLeidas}
            </Text>
          </View>
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("encabezado.cuenta")}
        onPress={() => router.push("/cuenta")}
        style={styles.boton}
      >
        {urlFoto ? (
          <Image
            source={{ uri: urlFoto }}
            style={[styles.foto, { backgroundColor: theme.inset }]}
          />
        ) : (
          <View style={[styles.foto, styles.iniciales, { backgroundColor: theme.accent }]}>
            <Text style={[styles.textoIniciales, { color: theme.onAccent }]}>{iniciales}</Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", alignItems: "center", marginRight: 4 },
  boton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  foto: { width: 32, height: 32, borderRadius: 16 },
  iniciales: { alignItems: "center", justifyContent: "center" },
  textoIniciales: { fontSize: 13, fontWeight: "600" },
  insignia: {
    position: "absolute",
    top: 4,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  textoInsignia: { fontSize: 11, fontWeight: "700" },
});
