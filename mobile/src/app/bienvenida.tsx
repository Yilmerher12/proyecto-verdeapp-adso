import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { abrirDocumentoLegal } from "@/api/documentos-legales";
import { Boton } from "@/components/Boton";
import { LogoVerdeApp } from "@/components/LogoVerdeApp";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pantalla de bienvenida: la primera que ve quien no tiene sesión. Logo, nombre, frase, dos botones y los enlaces legales.
// ¿Para qué? Registrarse es una de las dos entradas principales (Residente y Reciclador se registran solos), igual que la portada
//           de la web con «Unirse» y «Ya tengo cuenta». Rediseño #847, sección 4, issue #876.
// ¿Impacto? Solo se ve sin sesión (guarda en _layout.tsx). «Unirme» abre /registro y «Ya tengo una cuenta» abre /login. Los
//           términos y la privacidad se abren en el navegador del teléfono con abrirDocumentoLegal. Quien ya tiene la sesión
//           guardada no pasa por aquí.
export default function Bienvenida() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <View style={[styles.pantalla, { backgroundColor: theme.inset }]}>
      <View style={styles.marca}>
        <LogoVerdeApp alto={96} />
        <Text style={[styles.nombre, { color: theme.text }]}>VerdeApp</Text>
        <Text style={[styles.frase, { color: theme.textMuted }]}>{t("auth.bienvenida.frase")}</Text>
      </View>

      <View style={styles.botones}>
        <Boton
          alPresionar={() => router.push("/registro")}
          etiqueta={t("auth.bienvenida.unirme")}
        />
        <Boton
          alPresionar={() => router.push("/login")}
          etiqueta={t("auth.bienvenida.yaTengoCuenta")}
          variante="secundario"
        />
      </View>

      <View style={styles.legales}>
        <Pressable
          accessibilityRole="link"
          onPress={() => void abrirDocumentoLegal("terminos-de-uso")}
          style={styles.enlace}
        >
          <Text style={[styles.textoEnlace, { color: theme.link }]}>
            {t("auth.bienvenida.terminos")}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => void abrirDocumentoLegal("privacidad")}
          style={styles.enlace}
        >
          <Text style={[styles.textoEnlace, { color: theme.link }]}>
            {t("auth.bienvenida.privacidad")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, padding: Espacios.xl, gap: Espacios.xl },
  marca: { flex: 1, alignItems: "center", justifyContent: "center", gap: Espacios.m },
  nombre: { fontSize: 32, fontWeight: "700" },
  frase: { fontSize: 16, textAlign: "center" },
  botones: { gap: Espacios.s },
  legales: { flexDirection: "row", justifyContent: "center", gap: Espacios.xl },
  enlace: { minHeight: 44, justifyContent: "center" },
  textoEnlace: { textDecorationLine: "underline" },
});
